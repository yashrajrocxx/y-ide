import json
import httpx
import asyncio
import re
import os
from typing import List, Dict, Any, Optional
from app.config import settings
from app.file_manager import file_manager
from app.docker_manager import docker_manager
from app.ws_manager import ws_manager

class JarvisAgent:
    def __init__(self):
        self.default_llama_url = settings.LLAMA_SERVER_URL.rstrip('/')
        self.deepseek_url = settings.DEEPSEEK_API_URL.rstrip('/')

    async def check_local_model_health(self, url: Optional[str] = None) -> bool:
        """Quick check if local llama.cpp is listening on the configured port."""
        target_url = (url or self.default_llama_url).rstrip('/')
        endpoints = [f"{target_url}/models", f"{target_url}/health", f"{target_url}/v1/models"]
        async with httpx.AsyncClient(timeout=httpx.Timeout(1.0, connect=0.8)) as client:
            for ep in endpoints:
                try:
                    res = await client.get(ep)
                    if res.status_code in [200, 404]:  # If port responds, server is up
                        return True
                except Exception:
                    continue
        return False

    async def fetch_deepseek_models(self, api_key: str) -> List[Dict[str, Any]]:
        """Pings DeepSeek API dynamically to fetch the actual available models for this key."""
        clean_key = (api_key or "").strip()
        if not clean_key:
            return []

        endpoints = [
            f"{self.deepseek_url}/models",
            "https://api.deepseek.com/models",
            "https://api.deepseek.com/v1/models"
        ]

        headers = {
            "Authorization": f"Bearer {clean_key}",
            "Accept": "application/json"
        }

        async with httpx.AsyncClient(timeout=httpx.Timeout(8.0, connect=4.0)) as client:
            for ep in endpoints:
                try:
                    res = await client.get(ep, headers=headers)
                    if res.status_code == 200:
                        data = res.json()
                        raw_models = data.get("data", [])
                        models = []
                        for m in raw_models:
                            mid = m.get("id")
                            if mid:
                                # Friendly naming
                                friendly = "DeepSeek V3" if mid == "deepseek-chat" else ("DeepSeek R1" if mid == "deepseek-reasoner" else mid)
                                is_reasoning = "reasoner" in mid or "r1" in mid
                                models.append({
                                    "id": mid,
                                    "name": friendly,
                                    "provider": "deepseek",
                                    "online": True,
                                    "badge": "DeepSeek API",
                                    "description": "Chain-of-thought reasoning" if is_reasoning else "Fast code generation & chat"
                                })
                        if models:
                            return models
                except Exception:
                    continue
        return []

    async def run_chat_loop(
        self, 
        username: str, 
        user_prompt: str, 
        history: List[Dict[str, Any]] = None, 
        active_file: Optional[str] = None,
        selected_code: Optional[str] = None,
        code_context: Optional[Any] = None,
        project_folder: Optional[str] = None,
        model: Optional[str] = "local",
        provider: Optional[str] = None,
        api_key: Optional[str] = None
    ) -> Dict[str, Any]:
        if history is None:
            history = []

        clean_project = (project_folder or "").strip("/\\")

        # 1. Gather project & workspace context
        if clean_project:
            tree = file_manager.list_tree(username, subpath=clean_project)
            if not tree:
                # fallback to full workspace if subpath listing returned empty
                tree = file_manager.list_tree(username)
        else:
            tree = file_manager.list_tree(username)

        file_list_str = "\n".join([f"- {f['path']} ({f['type']})" for f in tree[:60]]) if tree else "(project is empty)"
        
        # 2. Detect target file
        prompt_lower = user_prompt.lower()
        target_file = active_file

        file_mention_match = re.search(r'\b([a-zA-Z0-9_\-/\\]+\.[a-zA-Z0-9]+)\b', user_prompt)
        if file_mention_match:
            mentioned_name = file_mention_match.group(1).lower().replace("\\", "/")
            matched_item = next(
                (f for f in tree if f['name'].lower() == os.path.basename(mentioned_name) or f['path'].lower().endswith(mentioned_name)), 
                None
            )
            if matched_item:
                target_file = matched_item['path']
            else:
                if clean_project and not mentioned_name.startswith(clean_project):
                    target_file = f"{clean_project}/{mentioned_name}"
                else:
                    target_file = file_mention_match.group(1)

        # Normalize target_file to include project_folder if missing and relevant
        if target_file and clean_project:
            clean_tf = target_file.strip("/\\").replace("\\", "/")
            if not clean_tf.startswith(clean_project):
                # Verify if file lives under project_folder
                scoped_candidate = f"{clean_project}/{clean_tf}"
                try:
                    file_manager.read_file(username, scoped_candidate)
                    target_file = scoped_candidate
                except Exception:
                    pass

        active_content = ""
        active_lang = "plaintext"
        if target_file:
            try:
                active_content = file_manager.read_file(username, target_file)
                ext = target_file.split(".")[-1].lower()
                active_lang = ext if ext else "plaintext"
            except Exception:
                active_content = ""

        selection_context_str = ""
        if selected_code:
            lines_str = ""
            if code_context:
                if isinstance(code_context, dict) and "startLine" in code_context and "endLine" in code_context:
                    lines_str = f" (Lines {code_context['startLine']} to {code_context['endLine']})"
                elif isinstance(code_context, str):
                    lines_str = f" ({code_context})"
            selection_context_str = (
                f"\n--- USER SELECTED CODE IN `{target_file or active_file}`{lines_str} ---\n"
                f"```{active_lang}\n{selected_code}\n```\n"
            )

        # 3. Formulate Antigravity-Grade System Prompt
        system_prompt = (
            f"You are Y-AI, a world-class AI pair programmer, architect, and software engineer inside Y-IDE for '{username}'.\n"
            "Y-IDE is an AI-first IDE designed for building complete, production-grade applications with full workspace context.\n\n"
            f"ACTIVE PROJECT: '{clean_project or 'Workspace Root'}'\n"
            f"PROJECT FILES & STRUCTURE:\n{file_list_str}\n\n"
            + (f"CURRENT TARGET / OPEN FILE: `{target_file}`\nCURRENT FILE CONTENT:\n```{active_lang}\n{active_content}\n```\n\n" if target_file else "")
            + selection_context_str
            + "CORE CAPABILITIES & EXECUTION RULES:\n\n"
            "1. DIRECT CODE GENERATION:\n"
            "   - When asked to write, implement, create, or modify code, ALWAYS provide the complete, functional, ready-to-run implementation.\n"
            "   - Never omit code, leave placeholders, or write comments like '# rest of code here'.\n\n"
            "2. MULTI-FILE APPLICATION & PROJECT SCAFFOLDING:\n"
            "   - When asked to create multiple files (e.g. 'add, sub and multi' or full-stack apps), you MUST generate complete, working code for EVERY requested file.\n"
            "   - For EACH file to create or update, use this exact syntax:\n"
            f"     ```file-create:{clean_project + '/filename.ext' if clean_project else 'filename.ext'}\n"
            "     <COMPLETE PRODUCTION CODE HERE>\n"
            "     ```\n"
            "   - For EACH directory to create, use:\n"
            f"     ```dir-create:{clean_project + '/subfolder' if clean_project else 'subfolder'}\n"
            "     ```\n"
            "   - You can and SHOULD output MULTIPLE file-create and dir-create blocks in a single response to build complete multi-file apps!\n\n"
            "3. PATH SCOPING:\n"
            f"   - All file paths must be properly scoped under the active project '{clean_project}' when active.\n\n"
            "4. NO FLUFF:\n"
            "   - Provide 1 brief introductory sentence describing what was built or changed.\n"
            "   - Do not include conversational pleasantries, emojis, or disclaimers."
        )

        messages = [{"role": "system", "content": system_prompt}]
        for msg in (history or [])[-8:]:
            if isinstance(msg, dict) and "role" in msg and "content" in msg:
                role = msg["role"]
                if role not in ["user", "assistant", "system"]:
                    role = "user"
                content = str(msg.get("content", "")).strip()
                if not content or content.startswith("Error:") or content.startswith("⚠️"):
                    continue
                messages.append({"role": role, "content": content})
        messages.append({"role": "user", "content": user_prompt})

        # Determine model & provider
        chosen_model = (model or "local").lower().strip()
        is_deepseek = (provider == "deepseek") or ("deepseek" in chosen_model)

        await ws_manager.notify_agent_log(
            username, 
            "Y-AI Reasoning", 
            f"Model: {chosen_model} | Project: {clean_project or 'root'}", 
            status="running"
        )

        # 4. Route Execution
        if is_deepseek:
            effective_key = api_key or settings.DEEPSEEK_API_KEY
            if not effective_key:
                err_msg = (
                    "⚠️ DeepSeek API key not found.\n\n"
                    "Please enter your DeepSeek API key in **Settings (⚙️)** or in the model selector at the top of the AI Chat window to use DeepSeek V3 / R1."
                )
                await ws_manager.notify_agent_log(username, "Y-AI Key Error", "DeepSeek API key missing", status="error")
                return {
                    "status": "error",
                    "message": err_msg,
                    "response": err_msg,
                    "proposed_diff": None,
                    "all_proposals": [],
                    "task_sheet": [],
                    "messages": messages
                }

            deepseek_model = chosen_model if chosen_model and chosen_model != "local" else "deepseek-chat"
            return await self._call_deepseek_api(
                username, messages, deepseek_model, effective_key, target_file, prompt_lower, user_prompt, clean_project
            )

        else:
            # Local llama.cpp execution
            return await self._call_local_llama(
                username, messages, target_file, prompt_lower, user_prompt, clean_project
            )

    def extract_reasoning(self, content: str, explicit_reasoning: Optional[str] = None) -> tuple[str, Optional[str]]:
        """
        Extracts internal reasoning from both explicit reasoning_content fields
        and inline tags such as <think>...</think>, <thought>...</thought>, or <reasoning>...</reasoning>.
        Returns (clean_content, combined_reasoning_string).
        """
        reasoning_list = []
        if explicit_reasoning and str(explicit_reasoning).strip():
            reasoning_list.append(str(explicit_reasoning).strip())

        cleaned = content or ""
        tags = ["think", "thought", "reasoning"]

        # 1. Closed tags: <think>...</think>
        for tag in tags:
            pattern = rf'<{tag}>([\s\S]*?)</{tag}>'
            for match in re.finditer(pattern, cleaned, flags=re.IGNORECASE):
                t = match.group(1).strip()
                if t:
                    reasoning_list.append(t)
            cleaned = re.sub(pattern, '', cleaned, flags=re.IGNORECASE).strip()

        # 2. Unclosed tag (in case model output was truncated at max tokens while thinking)
        for tag in tags:
            unclosed_pat = rf'<{tag}>([\s\S]*)$'
            m = re.search(unclosed_pat, cleaned, flags=re.IGNORECASE)
            if m:
                t = m.group(1).strip()
                if t:
                    reasoning_list.append(t)
                cleaned = re.sub(unclosed_pat, '', cleaned, flags=re.IGNORECASE).strip()

        final_reasoning = "\n\n".join(reasoning_list) if reasoning_list else None
        return cleaned, final_reasoning

    async def _call_deepseek_api(
        self, 
        username: str, 
        messages: List[Dict[str, str]], 
        model_name: str, 
        api_key: str, 
        target_file: Optional[str], 
        prompt_lower: str,
        user_prompt: str,
        clean_project: Optional[str] = None
    ) -> Dict[str, Any]:
        url = f"{self.deepseek_url}/chat/completions"
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json"
        }
        payload = {
            "model": model_name,
            "messages": messages,
            "max_tokens": 4096
        }
        if "reasoner" not in model_name and "r1" not in model_name:
            payload["temperature"] = 0.2

        timeout = httpx.Timeout(90.0, connect=10.0)
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                res = await client.post(url, headers=headers, json=payload)
                if res.status_code != 200:
                    error_detail = res.text
                    try:
                        err_json = res.json()
                        error_detail = err_json.get("error", {}).get("message", error_detail)
                    except Exception:
                        pass
                    return {
                        "status": "error",
                        "message": f"⚠️ DeepSeek API Error ({res.status_code}): {error_detail}",
                        "response": f"⚠️ DeepSeek API Error ({res.status_code}): {error_detail}",
                        "proposed_diff": None,
                        "all_proposals": [],
                        "task_sheet": [],
                        "messages": messages
                    }

                data = res.json()
                msg = data["choices"][0]["message"]
                raw_content = msg.get("content", "")
                explicit_reasoning = msg.get("reasoning_content") or msg.get("reasoning") or msg.get("thought")

                cleaned_content, reasoning = self.extract_reasoning(raw_content, explicit_reasoning)
                if reasoning:
                    await ws_manager.notify_agent_log(
                        username, 
                        "DeepSeek Reasoning", 
                        reasoning[:200] + "...", 
                        status="running"
                    )

                return await self._process_model_response(
                    username=username, 
                    content=cleaned_content, 
                    target_file=target_file, 
                    prompt_lower=prompt_lower, 
                    user_prompt=user_prompt,
                    messages=messages, 
                    reasoning=reasoning, 
                    model_used=model_name,
                    clean_project=clean_project
                )

        except Exception as e:
            err = f"⚠️ Failed to connect to DeepSeek API: {str(e)}"
            await ws_manager.notify_agent_log(username, "DeepSeek Error", str(e), status="error")
            return {
                "status": "error",
                "message": err,
                "response": err,
                "proposed_diff": None,
                "all_proposals": [],
                "task_sheet": [],
                "messages": messages
            }

    async def _call_local_llama(
        self, 
        username: str, 
        messages: List[Dict[str, str]], 
        target_file: Optional[str], 
        prompt_lower: str,
        user_prompt: str,
        clean_project: Optional[str] = None
    ) -> Dict[str, Any]:
        urls_to_try = [
            f"{self.default_llama_url}/chat/completions",
            "http://127.0.0.1:8001/v1/chat/completions",
            "http://localhost:8001/v1/chat/completions"
        ]
        timeout = httpx.Timeout(60.0, connect=3.0)

        for url in urls_to_try:
            try:
                async with httpx.AsyncClient(timeout=timeout) as client:
                    payload = {
                        "messages": messages,
                        "temperature": 0.2,
                        "max_tokens": 3072
                    }
                    res = await client.post(url, json=payload)
                    if res.status_code == 200:
                        data = res.json()
                        choice_msg = data["choices"][0]["message"]
                        raw_content = choice_msg.get("content", "")
                        explicit_reasoning = choice_msg.get("reasoning_content") or choice_msg.get("reasoning") or choice_msg.get("thought")
                        cleaned_content, reasoning = self.extract_reasoning(raw_content, explicit_reasoning)
                        if reasoning:
                            await ws_manager.notify_agent_log(
                                username, 
                                "Local Model Reasoning", 
                                reasoning[:200] + "...", 
                                status="running"
                            )
                        return await self._process_model_response(
                            username=username, 
                            content=cleaned_content, 
                            target_file=target_file, 
                            prompt_lower=prompt_lower, 
                            user_prompt=user_prompt,
                            messages=messages, 
                            reasoning=reasoning, 
                            model_used="local",
                            clean_project=clean_project
                        )
            except Exception:
                continue

        # Local model unreachable
        err_msg = (
            "⚠️ Local llama.cpp is not responding on port 8001.\n\n"
            "To use local AI, start `llama-server` on port 8001:\n"
            "```bash\nllama-server -m /path/to/model.gguf --port 8001\n```\n\n"
            "Or switch to **DeepSeek V3 / R1** using the model selector at the top-right of this chat."
        )
        await ws_manager.notify_agent_log(username, "Local Llama Offline", "Server on port 8001 unreachable", status="error")
        return {
            "status": "error",
            "message": err_msg,
            "response": err_msg,
            "proposed_diff": None,
            "all_proposals": [],
            "task_sheet": [],
            "messages": messages
        }

    def _extract_all_proposals(
        self,
        username: str,
        content: str,
        user_prompt: str,
        target_file: Optional[str],
        clean_project: Optional[str] = None
    ) -> tuple[List[Dict[str, Any]], str]:
        all_proposals = []
        seen_paths = set()
        cleaned_content = content

        def normalize_path(path_str: str) -> str:
            p = path_str.strip().strip("`'\"").replace("\\", "/")
            if clean_project and not p.startswith(clean_project):
                return f"{clean_project}/{p}"
            return p

        # 1. Directory creation
        dir_matches = list(re.finditer(r'```(?:dir-create|directory-create|folder-create|create-dir|mkdir):([^\n`]+)', cleaned_content))
        for dm in dir_matches:
            target_dir = normalize_path(dm.group(1))
            if target_dir not in seen_paths:
                seen_paths.add(target_dir)
                all_proposals.append({
                    "id": f"task-dir-{len(all_proposals)}",
                    "type": "directory",
                    "dirpath": target_dir,
                    "filepath": target_dir,
                    "explanation": f"Create directory '{target_dir}'"
                })
        cleaned_content = re.sub(r'```(?:dir-create|directory-create|folder-create|create-dir|mkdir):[^\n`]+[\s\S]*?```', '', cleaned_content).strip()

        # 2. Explicit file blocks
        explicit_matches = list(re.finditer(r'```(?:file-update|file-create|diff-proposal|update|create-file):([^\n`]+)\n([\s\S]*?)```', cleaned_content))
        for fm in explicit_matches:
            extracted_file = normalize_path(fm.group(1))
            code = fm.group(2)
            if extracted_file not in seen_paths:
                seen_paths.add(extracted_file)
                try:
                    orig = file_manager.read_file(username, extracted_file)
                    is_new = False
                except Exception:
                    orig = ""
                    is_new = True
                all_proposals.append({
                    "id": f"task-file-{len(all_proposals)}",
                    "type": "file",
                    "filepath": extracted_file,
                    "original": orig,
                    "proposed": code,
                    "is_new": is_new,
                    "explanation": f"Y-AI {'create' if is_new else 'update'} for {os.path.basename(extracted_file)}"
                })
        cleaned_content = re.sub(r'```(?:file-update|file-create|diff-proposal|update|create-file):[^\n`]+\n[\s\S]*?```', '', cleaned_content).strip()

        # 3. Header / label patterns before code block (e.g. ### add.py, **sub.py**, File: multi.py)
        header_pat = re.compile(
            r'(?:###?\s*|##\s*|\*\*\s*|File:\s*|Filename:\s*|\d+\.\s*)`?([a-zA-Z0-9_\-./\\]+\.[a-zA-Z0-9]+)`?\*{0,2}[:\s]*\n+```(?:[a-zA-Z0-9_\.\-]+)?\n([\s\S]*?)```',
            re.IGNORECASE
        )
        for hm in header_pat.finditer(cleaned_content):
            fn = normalize_path(hm.group(1))
            code = hm.group(2)
            if fn not in seen_paths:
                seen_paths.add(fn)
                try:
                    orig = file_manager.read_file(username, fn)
                    is_new = False
                except Exception:
                    orig = ""
                    is_new = True
                all_proposals.append({
                    "id": f"task-file-{len(all_proposals)}",
                    "type": "file",
                    "filepath": fn,
                    "original": orig,
                    "proposed": code,
                    "is_new": is_new,
                    "explanation": f"Y-AI {'create' if is_new else 'update'} for {os.path.basename(fn)}"
                })

        # 4. Code blocks with filename inside language tag: ```python:calc.py
        lang_tag_pat = re.compile(r'```[a-zA-Z0-9_\-]+[:/]([a-zA-Z0-9_\-./\\]+\.[a-zA-Z0-9]+)\n([\s\S]*?)```')
        for lm in lang_tag_pat.finditer(cleaned_content):
            fn = normalize_path(lm.group(1))
            code = lm.group(2)
            if fn not in seen_paths:
                seen_paths.add(fn)
                try:
                    orig = file_manager.read_file(username, fn)
                    is_new = False
                except Exception:
                    orig = ""
                    is_new = True
                all_proposals.append({
                    "id": f"task-file-{len(all_proposals)}",
                    "type": "file",
                    "filepath": fn,
                    "original": orig,
                    "proposed": code,
                    "is_new": is_new,
                    "explanation": f"Y-AI {'create' if is_new else 'update'} for {os.path.basename(fn)}"
                })

        # 5. Fallback for untagged sequential code blocks matching prompt
        if not any(p["type"] == "file" for p in all_proposals):
            code_blocks = re.findall(r'```([a-zA-Z0-9_\.\-]+)?\n([\s\S]*?)```', cleaned_content)
            if code_blocks:
                prompt_files = re.findall(r'\b([a-zA-Z0-9_\-]+\.[a-zA-Z0-9]+)\b', user_prompt)
                
                # Check for stem mentions like "add, sub and multi and python"
                if not prompt_files and ("python" in user_prompt.lower() or "py" in user_prompt.lower()):
                    stems = re.findall(r'\b(add|sub|subtract|multi|multiply|calc|calculator|main|app|server|client|test|utils|helper|index)\b', user_prompt.lower())
                    if stems:
                        unique_stems = []
                        for s in stems:
                            if s not in unique_stems:
                                unique_stems.append(s)
                        prompt_files = [f"{s}.py" for s in unique_stems]

                if prompt_files and len(prompt_files) >= len(code_blocks):
                    for idx, cb in enumerate(code_blocks):
                        fn = normalize_path(prompt_files[idx])
                        if fn not in seen_paths:
                            seen_paths.add(fn)
                            code = cb[1]
                            try:
                                orig = file_manager.read_file(username, fn)
                                is_new = False
                            except Exception:
                                orig = ""
                                is_new = True
                            all_proposals.append({
                                "id": f"task-file-{len(all_proposals)}",
                                "type": "file",
                                "filepath": fn,
                                "original": orig,
                                "proposed": code,
                                "is_new": is_new,
                                "explanation": f"Y-AI {'create' if is_new else 'update'} for {os.path.basename(fn)}"
                            })
                elif target_file:
                    edit_keywords = ["write", "code in it", "implement", "add", "create", "put", "fill", "update", "generate"]
                    if any(k in user_prompt.lower() for k in edit_keywords):
                        fn = normalize_path(target_file)
                        if fn not in seen_paths:
                            seen_paths.add(fn)
                            code = code_blocks[0][1]
                            try:
                                orig = file_manager.read_file(username, fn)
                                is_new = False
                            except Exception:
                                orig = ""
                                is_new = True
                            all_proposals.append({
                                "id": f"task-file-{len(all_proposals)}",
                                "type": "file",
                                "filepath": fn,
                                "original": orig,
                                "proposed": code,
                                "is_new": is_new,
                                "explanation": f"Y-AI {'create' if is_new else 'update'} for {os.path.basename(fn)}"
                            })

        return all_proposals, cleaned_content

    async def _process_model_response(
        self, 
        username: str, 
        content: str, 
        target_file: Optional[str], 
        prompt_lower: str, 
        messages: List[Dict[str, str]],
        reasoning: Optional[str] = None,
        model_used: str = "local",
        user_prompt: str = "",
        clean_project: Optional[str] = None
    ) -> Dict[str, Any]:
        # Ensure any residual <think> tags are stripped and joined to reasoning
        content, residual_reasoning = self.extract_reasoning(content, reasoning)
        if residual_reasoning:
            reasoning = residual_reasoning

        all_proposals, cleaned_content = self._extract_all_proposals(
            username=username,
            content=content,
            user_prompt=user_prompt,
            target_file=target_file,
            clean_project=clean_project
        )

        task_sheet = []
        for idx, p in enumerate(all_proposals):
            task_sheet.append({
                "id": p.get("id") or f"task-{idx}",
                "type": p.get("type"),
                "filepath": p.get("filepath"),
                "dirpath": p.get("dirpath"),
                "original": p.get("original", ""),
                "proposed": p.get("proposed", ""),
                "code": p.get("proposed", ""),
                "is_new": p.get("is_new", False),
                "explanation": p.get("explanation", ""),
                "status": "pending"
            })

        proposed_diff = all_proposals[0] if all_proposals else None

        display_text = cleaned_content.strip()
        if not display_text:
            if len(all_proposals) > 1:
                display_text = f"I've generated a task sheet with {len(all_proposals)} actions. Click **Apply All** to create and write all files directly into your project."
            elif proposed_diff:
                display_text = f"I've generated the code changes for `{proposed_diff.get('filepath')}`. Review and accept the diff to apply."
            else:
                display_text = "Task completed successfully."

        await ws_manager.notify_agent_log(
            username, 
            "Y-AI Complete", 
            f"Generated {len(all_proposals)} action(s)." if all_proposals else "Response generated.", 
            status="done"
        )

        return {
            "status": "success",
            "message": display_text,
            "response": display_text,
            "reasoning": reasoning,
            "model_used": model_used,
            "proposed_diff": proposed_diff,
            "all_proposals": all_proposals,
            "task_sheet": task_sheet,
            "messages": messages + [{"role": "assistant", "content": display_text, "reasoning": reasoning, "model_used": model_used}]
        }

jarvis_agent = JarvisAgent()

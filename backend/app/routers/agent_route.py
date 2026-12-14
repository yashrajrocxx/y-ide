import os
import json
import httpx
from fastapi import APIRouter, HTTPException, Query, Header
from pydantic import BaseModel
from typing import List, Dict, Any, Optional, Union
from app.config import settings
from app.agent import jarvis_agent
from app.file_manager import file_manager
from app.ws_manager import ws_manager

router = APIRouter(prefix="/agent", tags=["Jarvis AI Agent"])

class TaskItem(BaseModel):
    id: Optional[str] = None
    type: str  # "file" or "directory"
    filepath: Optional[str] = None
    dirpath: Optional[str] = None
    code: Optional[str] = None
    proposed: Optional[str] = None
    original: Optional[str] = None
    explanation: Optional[str] = None
    is_new: Optional[bool] = False

class ApplyTaskSheetRequest(BaseModel):
    username: str
    tasks: List[TaskItem]
    project_folder: Optional[str] = None

class ChatRequest(BaseModel):
    username: str
    prompt: str
    history: Optional[List[Dict[str, Any]]] = []
    active_file: Optional[str] = None
    project_folder: Optional[str] = None
    selected_code: Optional[str] = None
    code_context: Optional[Union[Dict[str, Any], str]] = None
    model: Optional[str] = "local"
    provider: Optional[str] = None
    api_key: Optional[str] = None

class SaveChatHistoryRequest(BaseModel):
    folder: Optional[str] = ""
    messages: List[Dict[str, Any]]

class UserSettingsRequest(BaseModel):
    deepseek_api_key: Optional[str] = None
    default_model: Optional[str] = None
    llama_server_url: Optional[str] = None

class TestConnectionRequest(BaseModel):
    provider: str  # "deepseek" or "local"
    api_key: Optional[str] = None
    url: Optional[str] = None

def _get_user_settings_file(username: str) -> str:
    user_root = os.path.abspath(settings.get_user_workspace_host_path(username))
    os.makedirs(user_root, exist_ok=True)
    return os.path.join(user_root, ".y-ide-user-settings.json")

@router.post("/chat")
async def chat_with_jarvis(req: ChatRequest) -> Dict[str, Any]:
    if not req.prompt.strip():
        raise HTTPException(status_code=400, detail="Prompt cannot be empty.")
    try:
        # If no API key provided in request, check if stored in user settings file
        api_key = req.api_key
        if not api_key:
            settings_file = _get_user_settings_file(req.username)
            if os.path.exists(settings_file):
                try:
                    with open(settings_file, "r", encoding="utf-8") as f:
                        saved_settings = json.load(f)
                        api_key = saved_settings.get("deepseek_api_key")
                except Exception:
                    pass

        res = await jarvis_agent.run_chat_loop(
            username=req.username, 
            user_prompt=req.prompt, 
            history=req.history, 
            active_file=req.active_file, 
            selected_code=req.selected_code, 
            code_context=req.code_context,
            project_folder=req.project_folder,
            model=req.model,
            provider=req.provider,
            api_key=api_key
        )
        return res
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/models")
async def get_available_models(
    username: Optional[str] = None, 
    api_key: Optional[str] = None
) -> Dict[str, Any]:
    """
    Returns available models and live status. When a DeepSeek API key is available,
    it dynamically pings DeepSeek to return the actual models from their API.
    """
    local_online = await jarvis_agent.check_local_model_health()

    effective_deepseek_key = (api_key or settings.DEEPSEEK_API_KEY or "").strip()
    if not effective_deepseek_key and username:
        settings_file = _get_user_settings_file(username)
        if os.path.exists(settings_file):
            try:
                with open(settings_file, "r", encoding="utf-8") as f:
                    saved = json.load(f)
                    effective_deepseek_key = (saved.get("deepseek_api_key") or "").strip()
            except Exception:
                pass

    has_deepseek_key = bool(effective_deepseek_key)

    models = [
        {
            "id": "local",
            "name": "Local Llama (port 8001)",
            "provider": "local",
            "online": local_online,
            "badge": "Offline" if not local_online else "Online",
            "description": "Fast offline llama-server running at localhost:8001"
        }
    ]

    # Dynamically ping DeepSeek if key is provided!
    if has_deepseek_key:
        dynamic_deepseek_models = await jarvis_agent.fetch_deepseek_models(effective_deepseek_key)
        if dynamic_deepseek_models:
            models.extend(dynamic_deepseek_models)
        else:
            models.append({
                "id": "deepseek-chat",
                "name": "DeepSeek V3",
                "provider": "deepseek",
                "online": True,
                "badge": "Key Ready",
                "description": "DeepSeek chat model"
            })
            models.append({
                "id": "deepseek-reasoner",
                "name": "DeepSeek R1",
                "provider": "deepseek",
                "online": True,
                "badge": "Key Ready",
                "description": "DeepSeek reasoning model"
            })
    else:
        models.append({
            "id": "deepseek-chat",
            "name": "DeepSeek (Add Key to Fetch Models)",
            "provider": "deepseek",
            "online": False,
            "badge": "Key Required",
            "description": "Provide DeepSeek API key in Settings to auto-load available models"
        })

    default_model = "local"
    if has_deepseek_key and len(models) > 1 and not local_online:
        default_model = models[1]["id"]

    return {
        "status": "success",
        "models": models,
        "local_online": local_online,
        "has_deepseek_key": has_deepseek_key,
        "default_model": default_model
    }

@router.get("/user-settings/{username}")
async def get_user_settings(username: str) -> Dict[str, Any]:
    settings_file = _get_user_settings_file(username)
    if os.path.exists(settings_file):
        try:
            with open(settings_file, "r", encoding="utf-8") as f:
                data = json.load(f)
                # Mask key for privacy
                key = data.get("deepseek_api_key", "")
                masked_key = (key[:6] + "..." + key[-4:]) if len(key) > 10 else ("*" * len(key))
                return {
                    "status": "success",
                    "deepseek_api_key": key,
                    "masked_key": masked_key,
                    "has_key": bool(key),
                    "default_model": data.get("default_model", "local"),
                    "llama_server_url": data.get("llama_server_url", settings.LLAMA_SERVER_URL)
                }
        except Exception:
            pass
    return {
        "status": "success",
        "deepseek_api_key": "",
        "masked_key": "",
        "has_key": bool(settings.DEEPSEEK_API_KEY),
        "default_model": "local",
        "llama_server_url": settings.LLAMA_SERVER_URL
    }

@router.post("/user-settings/{username}")
async def save_user_settings(username: str, req: UserSettingsRequest) -> Dict[str, Any]:
    try:
        settings_file = _get_user_settings_file(username)
        current = {}
        if os.path.exists(settings_file):
            try:
                with open(settings_file, "r", encoding="utf-8") as f:
                    current = json.load(f)
            except Exception:
                pass

        if req.deepseek_api_key is not None:
            current["deepseek_api_key"] = req.deepseek_api_key.strip()
        if req.default_model is not None:
            current["default_model"] = req.default_model.strip()
        if req.llama_server_url is not None:
            current["llama_server_url"] = req.llama_server_url.strip()

        with open(settings_file, "w", encoding="utf-8") as f:
            json.dump(current, f, indent=2)

        return {"status": "success", "message": "Settings saved successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class FetchDeepseekModelsRequest(BaseModel):
    api_key: str

@router.post("/models/deepseek")
async def fetch_deepseek_models_endpoint(req: FetchDeepseekModelsRequest) -> Dict[str, Any]:
    models = await jarvis_agent.fetch_deepseek_models(req.api_key)
    if models:
        return {"status": "success", "models": models}
    return {"status": "error", "message": "No models returned from DeepSeek with provided key", "models": []}

@router.post("/test-connection")
async def test_ai_connection(req: TestConnectionRequest) -> Dict[str, Any]:
    if req.provider == "deepseek":
        key = (req.api_key or settings.DEEPSEEK_API_KEY or "").strip()
        if not key:
            return {"status": "error", "message": "No DeepSeek API key provided"}
        try:
            models = await jarvis_agent.fetch_deepseek_models(key)
            if models:
                model_names = [m["id"] for m in models]
                return {
                    "status": "success", 
                    "message": f"Connected to DeepSeek! Available models: {', '.join(model_names)}",
                    "models": models
                }
            else:
                return {
                    "status": "error", 
                    "message": "DeepSeek connection failed or key was rejected. Please verify your API key."
                }
        except Exception as e:
            return {"status": "error", "message": f"Connection failed: {str(e)}"}
    else:
        # Test local llama.cpp
        url = req.url or settings.LLAMA_SERVER_URL
        online = await jarvis_agent.check_local_model_health(url)
        if online:
            return {"status": "success", "message": f"Local server is responding at {url}!"}
        return {"status": "error", "message": f"Could not connect to local server at {url}. Ensure llama-server is running."}

@router.get("/chat-history/{username}")
async def get_chat_history(username: str, folder: str = Query(default="")) -> Dict[str, Any]:
    try:
        user_root = os.path.abspath(settings.get_user_workspace_host_path(username))
        clean_folder = folder.strip("/\\")
        target_dir = os.path.abspath(os.path.join(user_root, clean_folder)) if clean_folder else user_root
        
        chat_file = os.path.join(target_dir, ".y-ai-chat.json")
        if os.path.exists(chat_file):
            try:
                with open(chat_file, "r", encoding="utf-8") as f:
                    messages = json.load(f)
                    return {"status": "success", "messages": messages, "folder": folder}
            except Exception:
                pass
        return {"status": "success", "messages": [], "folder": folder}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/chat-history/{username}")
async def save_chat_history(username: str, req: SaveChatHistoryRequest) -> Dict[str, Any]:
    try:
        user_root = os.path.abspath(settings.get_user_workspace_host_path(username))
        clean_folder = (req.folder or "").strip("/\\")
        target_dir = os.path.abspath(os.path.join(user_root, clean_folder)) if clean_folder else user_root
        os.makedirs(target_dir, exist_ok=True)
        
        chat_file = os.path.join(target_dir, ".y-ai-chat.json")
        with open(chat_file, "w", encoding="utf-8") as f:
            json.dump(req.messages, f, indent=2)
            
        return {"status": "success", "folder": req.folder, "count": len(req.messages)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/apply-task-sheet")
async def apply_task_sheet(req: ApplyTaskSheetRequest) -> Dict[str, Any]:
    """
    Autonomously executes all tasks in the task sheet on disk in one shot.
    Supports directory creations and file write/creates.
    """
    if not req.tasks:
        return {"status": "success", "applied_count": 0, "message": "No tasks to apply"}

    applied_tasks = []
    clean_project = (req.project_folder or "").strip("/\\")

    for task in req.tasks:
        try:
            if task.type == "directory" or task.dirpath:
                target_dir = task.dirpath or task.filepath
                if clean_project and not target_dir.startswith(clean_project):
                    target_dir = f"{clean_project}/{target_dir}"
                file_manager.create_folder(req.username, target_dir)
                applied_tasks.append({
                    "id": task.id,
                    "type": "directory",
                    "path": target_dir,
                    "status": "applied"
                })
                await ws_manager.notify_agent_log(
                    req.username, 
                    "Task Sheet", 
                    f"Created directory: {target_dir}", 
                    status="done"
                )
            else:
                target_file = task.filepath
                if clean_project and not target_file.startswith(clean_project):
                    target_file = f"{clean_project}/{target_file}"
                
                content = task.code if task.code is not None else (task.proposed or "")
                file_manager.write_file(req.username, target_file, content)
                applied_tasks.append({
                    "id": task.id,
                    "type": "file",
                    "path": target_file,
                    "status": "applied"
                })
                await ws_manager.notify_agent_log(
                    req.username, 
                    "Task Sheet", 
                    f"Wrote file: {target_file}", 
                    status="done"
                )
        except Exception as err:
            applied_tasks.append({
                "id": task.id,
                "type": task.type,
                "path": task.filepath or task.dirpath,
                "status": "error",
                "error": str(err)
            })

    return {
        "status": "success",
        "applied_count": len([t for t in applied_tasks if t["status"] == "applied"]),
        "total_tasks": len(req.tasks),
        "results": applied_tasks
    }


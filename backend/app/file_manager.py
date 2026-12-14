import os
import shutil
import re
import tempfile
from typing import List, Dict, Any, Optional
from app.config import settings
from app.ws_manager import ws_manager

IGNORED_DIRS = ("node_modules", ".git", "__pycache__", ".venv", "dist", "build")
IGNORED_FILES = (".y-ai-chat.json", ".DS_Store", "Thumbs.db")

class FileManager:
    def _get_safe_path(self, username: str, filepath: str) -> str:
        """
        Ensure filepath is within the user's workspace root and resolves nested files automatically.
        """
        user_root = os.path.abspath(settings.get_user_workspace_host_path(username))
        os.makedirs(user_root, exist_ok=True)
        
        clean_path = filepath.strip("/\\")
        if clean_path.startswith("workspace/") or clean_path.startswith("workspace\\"):
            clean_path = clean_path[len("workspace/"):]
        elif clean_path == "workspace":
            clean_path = ""
            
        full_path = os.path.abspath(os.path.join(user_root, clean_path))
        
        # If direct path does not exist, search for matching relative/nested file in workspace
        if not os.path.exists(full_path) and clean_path:
            target_name = os.path.basename(clean_path)
            for root, dirs, files in os.walk(user_root):
                dirs[:] = [d for d in dirs if d not in IGNORED_DIRS and not d.startswith(".y-ai")]
                if target_name in files:
                    candidate = os.path.join(root, target_name)
                    if candidate.endswith(clean_path) or os.path.basename(candidate) == clean_path:
                        full_path = candidate
                        break

        # Case-insensitive / normalized prefix check for cross-platform compatibility
        norm_full = os.path.normpath(full_path).lower()
        norm_root = os.path.normpath(user_root).lower()
        if not (norm_full == norm_root or norm_full.startswith(norm_root + os.sep) or norm_full.startswith(norm_root + "/")):
            raise ValueError(f"Access denied: path '{filepath}' outside workspace boundary.")
        return full_path

    def list_tree(self, username: str, subpath: str = "") -> List[Dict[str, Any]]:
        target_dir = self._get_safe_path(username, subpath)
        if not os.path.exists(target_dir):
            return []
            
        results = []
        user_root = os.path.abspath(settings.get_user_workspace_host_path(username))
        
        for root, dirs, files in os.walk(target_dir):
            dirs[:] = [
                d for d in dirs 
                if d not in IGNORED_DIRS and not d.startswith(".y-ai") and not d.startswith(".y-ide")
            ]
            
            for d in dirs:
                full_p = os.path.join(root, d)
                rel_to_target = os.path.relpath(full_p, target_dir).replace("\\", "/")
                rel_to_user = os.path.relpath(full_p, user_root).replace("\\", "/")
                results.append({
                    "name": d,
                    "path": rel_to_user,
                    "rel_path": rel_to_target,
                    "type": "directory"
                })
                
            filtered_files = [
                f for f in files 
                if f not in IGNORED_FILES and not f.startswith(".y-ai") and not f.startswith(".y-ide")
            ]
            for f in filtered_files:
                full_p = os.path.join(root, f)
                rel_to_target = os.path.relpath(full_p, target_dir).replace("\\", "/")
                rel_to_user = os.path.relpath(full_p, user_root).replace("\\", "/")
                try:
                    size = os.path.getsize(full_p)
                except Exception:
                    size = 0
                results.append({
                    "name": f,
                    "path": rel_to_user,
                    "rel_path": rel_to_target,
                    "type": "file",
                    "size": size
                })
        results.sort(key=lambda x: (0 if x["type"] == "directory" else 1, x["rel_path"].lower()))
        return results

    def list_folders(self, username: str) -> List[Dict[str, Any]]:
        """
        Lists top-level projects in the user's workspace.
        Root workspace contains projects; inside each project are its files and folders.
        """
        user_root = os.path.abspath(settings.get_user_workspace_host_path(username))
        os.makedirs(user_root, exist_ok=True)
        folders = [{"name": "Root Workspace (/)", "path": "", "is_root": True}]
        try:
            entries = sorted(os.listdir(user_root))
            for d in entries:
                if d in IGNORED_DIRS or d.startswith(".y-ai") or d.startswith(".y-ide") or d.startswith("."):
                    continue
                full_p = os.path.join(user_root, d)
                if os.path.isdir(full_p):
                    folders.append({
                        "name": d,
                        "path": d,
                        "is_root": False
                    })
        except Exception as e:
            print(f"Error listing projects for {username}: {e}")
        return folders

    def search_workspace(self, username: str, query: str, match_case: bool = False, is_regex: bool = False, match_word: bool = False) -> List[Dict[str, Any]]:
        if not query.strip():
            return []
        user_root = os.path.abspath(settings.get_user_workspace_host_path(username))
        if not os.path.exists(user_root):
            return []

        flags = 0 if match_case else re.IGNORECASE
        pattern_str = query
        if match_word:
            pattern_str = rf"\b{re.escape(query)}\b" if not is_regex else rf"\b{query}\b"
        elif not is_regex:
            pattern_str = re.escape(query)

        try:
            pattern = re.compile(pattern_str, flags)
        except Exception:
            return []

        results = []
        for root, dirs, files in os.walk(user_root):
            dirs[:] = [
                d for d in dirs 
                if d not in IGNORED_DIRS and not d.startswith(".y-ai") and not d.startswith(".y-ide")
            ]
            
            for file in files:
                if file in IGNORED_FILES or file.startswith(".y-ai") or file.startswith(".y-ide"):
                    continue
                full_path = os.path.join(root, file)
                rel_path = os.path.relpath(full_path, user_root).replace("\\", "/")
                try:
                    with open(full_path, 'r', encoding='utf-8', errors='ignore') as f:
                        lines = f.readlines()
                    for idx, line in enumerate(lines):
                        if pattern.search(line):
                            results.append({
                                "file": rel_path,
                                "line": idx + 1,
                                "preview": line.strip()
                            })
                            if len(results) >= 100:
                                return results
                except Exception:
                    continue
        return results

    def read_file(self, username: str, filepath: str) -> str:
        safe_path = self._get_safe_path(username, filepath)
        if not os.path.exists(safe_path):
            raise FileNotFoundError(f"File '{filepath}' not found.")
        if os.path.isdir(safe_path):
            raise IsADirectoryError(f"Path '{filepath}' is a directory.")
        with open(safe_path, "r", encoding="utf-8", errors="replace") as f:
            return f.read()

    def write_file(self, username: str, filepath: str, content: str) -> bool:
        """
        Performs an atomic write to prevent file corruption during concurrent operations or dropped connections.
        """
        safe_path = self._get_safe_path(username, filepath)
        target_dir = os.path.dirname(safe_path)
        os.makedirs(target_dir, exist_ok=True)
        
        # Write to temporary file in the same directory then atomically replace
        temp_fd, temp_path = tempfile.mkstemp(dir=target_dir, prefix=".tmp_yide_")
        try:
            with os.fdopen(temp_fd, "w", encoding="utf-8") as f:
                f.write(content)
            os.replace(temp_path, safe_path)
        except Exception:
            if os.path.exists(temp_path):
                os.remove(temp_path)
            raise
        return True

    def create_folder(self, username: str, folderpath: str) -> bool:
        safe_path = self._get_safe_path(username, folderpath)
        os.makedirs(safe_path, exist_ok=True)
        return True

    def delete_file_or_dir(self, username: str, target_path: str) -> bool:
        safe_path = self._get_safe_path(username, target_path)
        user_root = os.path.abspath(settings.get_user_workspace_host_path(username))
        if safe_path == user_root:
            raise PermissionError("Cannot delete the workspace root directory.")
        if not os.path.exists(safe_path):
            raise FileNotFoundError(f"Target '{target_path}' not found.")
        if os.path.isdir(safe_path):
            shutil.rmtree(safe_path)
        else:
            os.remove(safe_path)
        return True

    def rename(self, username: str, old_path: str, new_path: str) -> bool:
        safe_old = self._get_safe_path(username, old_path)
        safe_new = self._get_safe_path(username, new_path)
        if not os.path.exists(safe_old):
            raise FileNotFoundError(f"Source '{old_path}' not found.")
        os.makedirs(os.path.dirname(safe_new), exist_ok=True)
        os.replace(safe_old, safe_new)
        return True

    def patch_file(self, username: str, filepath: str, search_string: str, replace_string: str) -> bool:
        safe_path = self._get_safe_path(username, filepath)
        if not os.path.exists(safe_path):
            raise FileNotFoundError(f"File '{filepath}' not found.")
        content = self.read_file(username, filepath)
        if search_string not in content:
            raise ValueError(f"Search string not found in file '{filepath}'.")
        updated_content = content.replace(search_string, replace_string, 1)
        self.write_file(username, filepath, updated_content)
        return True

    create_directory = create_folder
    delete_file = delete_file_or_dir
    search_files = search_workspace

file_manager = FileManager()

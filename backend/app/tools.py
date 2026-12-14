import os
import re
import fnmatch
from typing import List, Dict, Any, Optional
from app.file_manager import file_manager

class WorkspaceTools:
    """
    Structured, high-level tools for AI agents and IDE workflows to interact
    with user workspaces safely, cleanly, and reliably.
    """
    
    @staticmethod
    def read_file(username: str, filepath: str, max_chars: int = 50000) -> Dict[str, Any]:
        """
        Safely reads a file from the user's workspace.
        """
        try:
            content = file_manager.read_file(username, filepath)
            is_truncated = len(content) > max_chars
            return {
                "status": "success",
                "filepath": filepath,
                "content": content[:max_chars],
                "truncated": is_truncated,
                "total_chars": len(content)
            }
        except FileNotFoundError:
            return {"status": "error", "error": f"File '{filepath}' does not exist in workspace."}
        except Exception as e:
            return {"status": "error", "error": f"Failed to read file: {str(e)}"}

    @staticmethod
    def write_file(username: str, filepath: str, content: str) -> Dict[str, Any]:
        """
        Safely writes/overwrites a file in the user's workspace.
        """
        try:
            result = file_manager.write_file(username, filepath, content)
            return {"status": "success", "filepath": filepath, "bytes_written": len(content.encode("utf-8"))}
        except Exception as e:
            return {"status": "error", "error": f"Failed to write file: {str(e)}"}

    @staticmethod
    def patch_file(username: str, filepath: str, search_target: str, replacement: str) -> Dict[str, Any]:
        """
        Applies a precise search-and-replace patch to an existing file.
        """
        try:
            original = file_manager.read_file(username, filepath)
            if search_target not in original:
                return {
                    "status": "error",
                    "error": "Search target string was not found in the original file content."
                }
            patched = original.replace(search_target, replacement, 1)
            file_manager.write_file(username, filepath, patched)
            return {
                "status": "success",
                "filepath": filepath,
                "original_len": len(original),
                "patched_len": len(patched)
            }
        except Exception as e:
            return {"status": "error", "error": f"Failed to patch file: {str(e)}"}

    @staticmethod
    def create_directory(username: str, dirpath: str) -> Dict[str, Any]:
        """
        Creates a directory in the user's workspace.
        """
        try:
            result = file_manager.create_folder(username, dirpath)
            return {"status": "success", "dirpath": dirpath}
        except Exception as e:
            return {"status": "error", "error": f"Failed to create directory: {str(e)}"}

    @staticmethod
    def delete_item(username: str, path: str) -> Dict[str, Any]:
        """
        Deletes a file or directory safely.
        """
        try:
            result = file_manager.delete_file(username, path)
            return {"status": "success", "path": path}
        except Exception as e:
            return {"status": "error", "error": f"Failed to delete '{path}': {str(e)}"}

    @staticmethod
    def list_files(username: str, subpath: str = "") -> Dict[str, Any]:
        """
        Lists all files and directories in the workspace or subpath.
        """
        try:
            items = file_manager.list_tree(username, subpath)
            return {"status": "success", "count": len(items), "files": items}
        except Exception as e:
            return {"status": "error", "error": f"Failed to list files: {str(e)}", "files": []}

    @staticmethod
    def search_code(username: str, query: str, subpath: str = "", max_results: int = 50) -> Dict[str, Any]:
        """
        Grep searches for occurrences of a string or pattern across workspace files.
        """
        try:
            results = file_manager.search_files(username, query, subpath)
            return {
                "status": "success",
                "query": query,
                "count": len(results[:max_results]),
                "matches": results[:max_results]
            }
        except Exception as e:
            return {"status": "error", "error": f"Search failed: {str(e)}", "matches": []}

    @staticmethod
    def get_workspace_summary(username: str) -> Dict[str, Any]:
        """
        Returns a high-level overview of the workspace for AI grounding.
        """
        try:
            tree = file_manager.list_tree(username)
            folders = file_manager.list_folders(username)
            file_counts = {}
            for item in tree:
                if item["type"] == "file":
                    ext = item["name"].split(".")[-1] if "." in item["name"] else "no_ext"
                    file_counts[ext] = file_counts.get(ext, 0) + 1
            
            return {
                "status": "success",
                "total_items": len(tree),
                "projects": [f["name"] for f in folders],
                "file_types": file_counts,
                "recent_files": [f["path"] for f in tree if f["type"] == "file"][:15]
            }
        except Exception as e:
            return {"status": "error", "error": f"Summary failed: {str(e)}"}

workspace_tools = WorkspaceTools()

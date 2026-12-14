import os
import mimetypes
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import Response
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from app.file_manager import file_manager
from app.config import settings

router = APIRouter(prefix="/files", tags=["Filesystem"])

class FileWriteRequest(BaseModel):
    filepath: str
    content: str

class DirectoryCreateRequest(BaseModel):
    dirpath: str

class FilePatchRequest(BaseModel):
    filepath: str
    search_string: str
    replace_string: str

class FileRenameRequest(BaseModel):
    old_path: str
    new_path: str

class FileDiffRequest(BaseModel):
    filepath: str
    proposed_content: str
    explanation: Optional[str] = ""

@router.get("/tree/{username}")
async def get_file_tree(username: str, subpath: str = Query("", description="Optional subpath")) -> List[Dict[str, Any]]:
    try:
        return file_manager.list_tree(username, subpath)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/folders/{username}")
async def get_folders_endpoint(username: str) -> List[Dict[str, Any]]:
    try:
        return file_manager.list_folders(username)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/search/{username}")
async def search_workspace_endpoint(
    username: str,
    q: str = Query("", description="Search query string"),
    match_case: bool = Query(False),
    regex: bool = Query(False),
    match_word: bool = Query(False)
) -> List[Dict[str, Any]]:
    try:
        return file_manager.search_workspace(username, q, match_case=match_case, is_regex=regex, match_word=match_word)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/read/{username}")
async def read_file_endpoint(username: str, filepath: str = Query(..., description="Relative file path")) -> Dict[str, Any]:
    try:
        content = file_manager.read_file(username, filepath)
        return {"status": "success", "filepath": filepath, "content": content}
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail=f"File not found: {filepath}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/write/{username}")
async def write_file_endpoint(username: str, req: FileWriteRequest) -> Dict[str, Any]:
    try:
        file_manager.write_file(username, req.filepath, req.content)
        return {"status": "success", "filepath": req.filepath}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/mkdir/{username}")
async def create_dir_endpoint(username: str, req: DirectoryCreateRequest) -> Dict[str, Any]:
    try:
        file_manager.create_folder(username, req.dirpath)
        return {"status": "success", "dirpath": req.dirpath}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/delete/{username}")
async def delete_file_endpoint(username: str, filepath: str = Query(..., description="Relative file path")) -> Dict[str, Any]:
    try:
        file_manager.delete_file_or_dir(username, filepath)
        return {"status": "success", "filepath": filepath}
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail=f"File not found: {filepath}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/rename/{username}")
async def rename_file_endpoint(username: str, req: FileRenameRequest) -> Dict[str, Any]:
    try:
        file_manager.rename(username, req.old_path, req.new_path)
        return {"status": "success", "old_path": req.old_path, "new_path": req.new_path}
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail=f"Path not found: {req.old_path}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/patch/{username}")
async def patch_file_endpoint(username: str, req: FilePatchRequest) -> Dict[str, Any]:
    try:
        file_manager.patch_file(username, req.filepath, req.search_string, req.replace_string)
        return {"status": "success", "filepath": req.filepath}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/propose-diff/{username}")
async def propose_diff_endpoint(username: str, req: FileDiffRequest) -> Dict[str, Any]:
    try:
        original = file_manager.read_file(username, req.filepath)
        return {
            "status": "success",
            "diff": {
                "filepath": req.filepath,
                "original": original,
                "proposed": req.proposed_content,
                "explanation": req.explanation
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/raw/{username}/{filepath:path}")
async def get_raw_workspace_file(username: str, filepath: str):
    """Serves raw files directly from workspace for instant live web preview."""
    try:
        user_root = os.path.abspath(settings.get_user_workspace_host_path(username))
        clean_rel = filepath.strip("/\\")
        full_path = os.path.abspath(os.path.join(user_root, clean_rel))
        if not full_path.startswith(user_root) or not os.path.exists(full_path):
            raise HTTPException(status_code=404, detail="File not found")

        content_type, _ = mimetypes.guess_type(full_path)
        if not content_type:
            content_type = "text/plain"
        if full_path.endswith((".js", ".mjs")):
            content_type = "application/javascript"
        elif full_path.endswith(".css"):
            content_type = "text/css"
        elif full_path.endswith((".html", ".htm")):
            content_type = "text/html"
        elif full_path.endswith(".svg"):
            content_type = "image/svg+xml"

        with open(full_path, "rb") as f:
            data = f.read()
        return Response(content=data, media_type=content_type)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


import os
from fastapi import APIRouter, HTTPException, Body
from pydantic import BaseModel
from typing import Dict, Any, List
from app.config import settings
from app.docker_manager import docker_manager

router = APIRouter(tags=["Provisioning"])

class ProvisionRequest(BaseModel):
    username: str

class CreateWorkspaceRequest(BaseModel):
    name: str

@router.post("/provision")
async def provision_workspace(req: ProvisionRequest) -> Dict[str, Any]:
    if not req.username or not req.username.isalnum() and "_" not in req.username and "-" not in req.username:
        raise HTTPException(status_code=400, detail="Invalid username format.")
    try:
        status = docker_manager.provision_workspace(req.username)
        return {"status": "success", "workspace": status}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/status/{username}")
async def get_status(username: str) -> Dict[str, Any]:
    try:
        status = docker_manager.get_workspace_status(username)
        return status
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/workspaces/list")
async def list_workspaces() -> List[Dict[str, Any]]:
    try:
        import json
        workspaces = []
        # First load registered users from users.json
        if os.path.exists(settings.USERS_DB_PATH):
            try:
                with open(settings.USERS_DB_PATH, "r", encoding="utf-8") as f:
                    users_data = json.load(f)
                    for uname, uinfo in users_data.items():
                        host_p = settings.get_user_workspace_host_path(uname)
                        mtime = os.path.getmtime(host_p) if os.path.exists(host_p) else uinfo.get("created_at", 0)
                        workspaces.append({
                            "name": uname,
                            "path": host_p,
                            "modified": mtime
                        })
            except Exception:
                pass
        
        # Sort by modified timestamp
        workspaces.sort(key=lambda x: x["modified"], reverse=True)
        return workspaces
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/workspaces/create")
async def create_workspace(req: CreateWorkspaceRequest) -> Dict[str, Any]:
    try:
        name = req.name.strip().lower().replace(" ", "_")
        status = docker_manager.provision_workspace(name)
        return {"status": "success", "name": name, "path": status["host_path"]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

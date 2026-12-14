from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Dict, Any, Optional
from app.docker_manager import docker_manager
from app.ws_manager import ws_manager

router = APIRouter(prefix="/live-server", tags=["Live Server Bridge"])

class LiveServerRequest(BaseModel):
    username: str
    command: Optional[str] = None

@router.post("/start")
async def start_live_server(req: LiveServerRequest) -> Dict[str, Any]:
    try:
        res = docker_manager.trigger_live_server(req.username, req.command)
        await ws_manager.broadcast_to_user(req.username, {
            "type": "live_server_status",
            "status": "running",
            "url": res["url"],
            "lan_ip": res["lan_ip"],
            "port": res["port"]
        })
        return res
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/status/{username}")
async def get_live_server_status(username: str) -> Dict[str, Any]:
    try:
        status = docker_manager.get_workspace_status(username)
        lan_ip = docker_manager.get_host_lan_ip()
        app_port = status.get("app_port", docker_manager._get_user_ports(username)[0])
        return {
            "status": status.get("status", "not_provisioned"),
            "lan_ip": lan_ip,
            "port": app_port,
            "url": f"http://{lan_ip}:{app_port}"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

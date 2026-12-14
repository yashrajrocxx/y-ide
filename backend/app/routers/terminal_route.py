from fastapi import APIRouter, WebSocket, WebSocketDisconnect, HTTPException
from pydantic import BaseModel
from typing import Dict, Any
from app.terminal import TerminalSession
from app.docker_manager import docker_manager

router = APIRouter(tags=["Terminal"])

class CommandRequest(BaseModel):
    username: str
    command: str

@router.websocket("/ws/terminal/{username}")
@router.websocket("/api/ws/terminal/{username}")
async def terminal_websocket_endpoint(websocket: WebSocket, username: str):
    session = TerminalSession(username)
    await session.start(websocket)

@router.post("/api/exec")
async def execute_command_endpoint(req: CommandRequest) -> Dict[str, Any]:
    try:
        exit_code, output = docker_manager.execute_command_in_container(req.username, req.command)
        return {"exit_code": exit_code, "output": output}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

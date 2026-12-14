import json
import asyncio
from typing import Dict, List, Any
from fastapi import WebSocket

class WebSocketManager:
    def __init__(self):
        # Map username -> list of active WebSocket connections
        self.active_connections: Dict[str, List[WebSocket]] = {}
        # Separate map for interactive terminal sockets
        self.terminal_connections: Dict[str, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, username: str, is_terminal: bool = False):
        await websocket.accept()
        target_map = self.terminal_connections if is_terminal else self.active_connections
        if username not in target_map:
            target_map[username] = []
        target_map[username].append(websocket)
        print(f"[WS] User '{username}' connected ({'terminal' if is_terminal else 'general'}). Total: {len(target_map[username])}")

    def disconnect(self, websocket: WebSocket, username: str, is_terminal: bool = False):
        target_map = self.terminal_connections if is_terminal else self.active_connections
        if username in target_map and websocket in target_map[username]:
            target_map[username].remove(websocket)
            print(f"[WS] User '{username}' disconnected ({'terminal' if is_terminal else 'general'}).")
            if not target_map[username]:
                del target_map[username]

    async def broadcast_to_user(self, username: str, message: Dict[str, Any], is_terminal: bool = False):
        target_map = self.terminal_connections if is_terminal else self.active_connections
        if username not in target_map:
            return
        
        payload = json.dumps(message)
        dead_sockets = []
        for connection in target_map[username]:
            try:
                await connection.send_text(payload)
            except Exception as e:
                print(f"[WS] Error sending message to '{username}': {e}")
                dead_sockets.append(connection)
        
        for dead in dead_sockets:
            self.disconnect(dead, username, is_terminal=is_terminal)

    async def notify_file_change(self, username: str, filepath: str, action: str = "modified"):
        """
        Whenever Jarvis or a user modifies a file, broadcast file_system_changed
        so React frontend forces a Monaco buffer reload.
        """
        await self.broadcast_to_user(username, {
            "type": "file_system_changed",
            "filepath": filepath,
            "action": action
        })

    async def notify_agent_log(self, username: str, step: str, content: str, status: str = "info", tool_call: Dict[str, Any] = None):
        await self.broadcast_to_user(username, {
            "type": "agent_log",
            "step": step,
            "content": content,
            "status": status,
            "tool_call": tool_call
        })

    async def notify_diff_proposal(self, username: str, filepath: str, original: str, proposed: str, explanation: str = ""):
        await self.broadcast_to_user(username, {
            "type": "agent_diff_proposal",
            "filepath": filepath,
            "original": original,
            "proposed": proposed,
            "explanation": explanation
        })

ws_manager = WebSocketManager()

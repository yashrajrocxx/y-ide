import os
import json
from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from app.config import settings
from app.ws_manager import ws_manager
from app.docker_manager import docker_manager
from app.routers import auth, provision, files, agent_route, live_server, terminal_route

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Warm up WSL2 & pre-provision registered users
    docker_manager.warmup_wsl()
    if os.path.exists(settings.USERS_DB_PATH):
        try:
            with open(settings.USERS_DB_PATH, "r", encoding="utf-8") as f:
                users_data = json.load(f)
                for uname in users_data.keys():
                    docker_manager.provision_workspace(uname)
        except Exception as e:
            print(f"[Startup] User provisioning notice: {e}")
    yield

app = FastAPI(
    title="JarvisSpace Backend API",
    description="Self-hosted, lightweight browser-based IDE optimized for Linux with local AI agent sandboxing.",
    version="1.0.0",
    lifespan=lifespan
)

# Gzip compression for wire transfers (reduces JSON payload size by ~80%)
app.add_middleware(GZipMiddleware, minimum_size=1000)

# Enable CORS for frontend Vite development server and network access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(auth.router, prefix="/api")
app.include_router(provision.router, prefix="/api")
app.include_router(files.router, prefix="/api")
app.include_router(agent_route.router, prefix="/api")
app.include_router(live_server.router, prefix="/api")
app.include_router(terminal_route.router)

@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "workspace_root": settings.WORKSPACE_ROOT,
        "llama_server_url": settings.LLAMA_SERVER_URL,
        "docker_image": settings.DOCKER_IMAGE_NAME
    }

@app.websocket("/ws/{username}")
async def general_websocket_endpoint(websocket: WebSocket, username: str):
    """
    Persistent WebSocket hub for real-time synchronization.
    Broadcasts file_system_changed events, agent tool logs, and live server updates.
    """
    await ws_manager.connect(websocket, username, is_terminal=False)
    try:
        while True:
            data = await websocket.receive_text()
            # Echo heartbeat or handle client-side ping
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket, username, is_terminal=False)
    except Exception as e:
        ws_manager.disconnect(websocket, username, is_terminal=False)

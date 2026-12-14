import json
import os
import time
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr
from typing import Dict, Any, Optional
from app.config import settings
from app.docker_manager import docker_manager

router = APIRouter(prefix="/auth", tags=["Authentication"])

class LoginRequest(BaseModel):
    username: str

class RegisterRequest(BaseModel):
    username: str
    email: str

def _load_users() -> Dict[str, Any]:
    if not os.path.exists(settings.USERS_DB_PATH):
        return {}
    try:
        with open(settings.USERS_DB_PATH, "r") as f:
            return json.load(f)
    except Exception:
        return {}

def _save_users(users: Dict[str, Any]):
    try:
        with open(settings.USERS_DB_PATH, "w") as f:
            json.dump(users, f, indent=2)
        try:
            os.chmod(settings.USERS_DB_PATH, 0o666)
        except Exception:
            pass
    except Exception as e:
        print(f"[Auth] Error saving users DB: {e}")

@router.post("/login")
async def login_user(req: LoginRequest) -> Dict[str, Any]:
    username = req.username.strip().lower()
    if not username:
        raise HTTPException(status_code=400, detail="Username cannot be empty.")
        
    users = _load_users()
    if username not in users:
        # Seamlessly register new user with username
        user_data = {
            "username": username,
            "email": f"{username}@yide.local",
            "created_at": time.time()
        }
        users[username] = user_data
        _save_users(users)
        
    # Provision workspace in background or immediately
    try:
        docker_manager.provision_workspace(username)
    except Exception as e:
        print(f"[Auth] Notice during login provision for {username}: {e}")
        
    return {
        "exists": True,
        "user": users[username],
        "message": f"Welcome, {username}!"
    }

@router.post("/register")
async def register_user(req: RegisterRequest) -> Dict[str, Any]:
    username = req.username.strip().lower()
    email = req.email.strip().lower()
    
    if not username or not username.isalnum() and "_" not in username and "-" not in username:
        raise HTTPException(status_code=400, detail="Invalid username format. Use alphanumeric characters, underscores, or hyphens.")
    if not email or "@" not in email:
        raise HTTPException(status_code=400, detail="Please provide a valid email address.")
        
    users = _load_users()
    if username in users:
        return {
            "status": "success",
            "user": users[username],
            "message": f"User '{username}' already registered. Logged in!"
        }
        
    user_data = {
        "username": username,
        "email": email,
        "created_at": time.time()
    }
    users[username] = user_data
    _save_users(users)
    
    # Pre-provision isolated container workspace
    try:
        docker_manager.provision_workspace(username)
    except Exception as e:
        print(f"[Auth] Notice during register provision for {username}: {e}")
        
    return {
        "status": "success",
        "user": user_data,
        "message": f"Account created for {username} ({email})!"
    }

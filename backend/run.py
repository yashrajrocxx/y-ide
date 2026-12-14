#!/usr/bin/env python3
import uvicorn
import sys
import os

root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
is_win = sys.platform == "win32"
project_venv = os.path.join(root_dir, ".venv", "Scripts" if is_win else "bin", "python.exe" if is_win else "python3")
home = os.path.expanduser("~")
web_venv = os.path.join(home, ".virtualenvs", "web", "bin", "python3")

if os.path.exists(project_venv) and sys.executable != project_venv and "VIRTUAL_ENV" not in os.environ:
    os.execl(project_venv, project_venv, *sys.argv)
elif os.path.exists(web_venv) and sys.executable != web_venv and "VIRTUAL_ENV" not in os.environ:
    os.execl(web_venv, web_venv, *sys.argv)

# Add the parent directory to sys.path so app module is importable
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 9000))
    host = os.environ.get("HOST", "0.0.0.0")
    print(f"Starting JarvisSpace Backend on {host}:{port} using {sys.executable}...")
    uvicorn.run("app.main:app", host=host, port=port, reload=True, log_level="info")

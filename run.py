#!/usr/bin/env python3
import os
import re
import sys
import time
import signal
import socket
import subprocess
from typing import List

BACKEND_PORT = 9000
FRONTEND_PORT = 5173
FALLBACK_FRONTEND_PORT = 80
IS_WINDOWS = sys.platform == "win32"

def get_python_executable() -> str:
    root_dir = os.path.dirname(os.path.abspath(__file__))
    
    # 1. Project local .venv (uv venv)
    if IS_WINDOWS:
        local_venv = os.path.join(root_dir, ".venv", "Scripts", "python.exe")
    else:
        local_venv = os.path.join(root_dir, ".venv", "bin", "python3")
    if os.path.exists(local_venv):
        return local_venv

    # 2. Linux user virtualenvs
    home = os.path.expanduser("~")
    web_venv = os.path.join(home, ".virtualenvs", "web", "bin", "python3")
    if os.path.exists(web_venv):
        return web_venv

    # 3. Active virtualenv
    if "VIRTUAL_ENV" in os.environ:
        if IS_WINDOWS:
            venv_py = os.path.join(os.environ["VIRTUAL_ENV"], "Scripts", "python.exe")
        else:
            venv_py = os.path.join(os.environ["VIRTUAL_ENV"], "bin", "python3")
        if os.path.exists(venv_py):
            return venv_py

    return sys.executable

def get_local_ip() -> str:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            return s.getsockname()[0]
    except Exception:
        return "127.0.0.1"

def kill_process_on_port(port: int):
    if IS_WINDOWS:
        try:
            # Use netstat to find PIDs listening on port
            res = subprocess.run(
                ["netstat", "-ano"],
                capture_output=True,
                text=True,
                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0)
            )
            for line in res.stdout.splitlines():
                if f":{port}" in line and "LISTENING" in line:
                    parts = line.strip().split()
                    pid = parts[-1]
                    if pid.isdigit() and int(pid) > 0:
                        subprocess.run(
                            ["taskkill", "/F", "/PID", pid],
                            stdout=subprocess.DEVNULL,
                            stderr=subprocess.DEVNULL,
                            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0)
                        )
        except Exception:
            pass
    else:
        try:
            subprocess.run(
                ["sudo", "fuser", "-k", "-9", f"{port}/tcp"],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL
            )
        except Exception:
            pass
        try:
            subprocess.run(
                ["fuser", "-k", "-9", f"{port}/tcp"],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL
            )
        except Exception:
            pass

def wait_for_port(port: int, timeout: int = 15) -> bool:
    start_time = time.time()
    while time.time() - start_time < timeout:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            sock.settimeout(0.5)
            if sock.connect_ex(("127.0.0.1", port)) == 0:
                return True
        time.sleep(0.2)
    return False

def main():
    print("===========================================================")
    print("           🚀 Launching Y-IDE Fullstack Server             ")
    print("===========================================================")

    # 1. Clean up existing ports for a fresh start every time
    print("[*] Clearing ports (5173, 9000, 80)...")
    kill_process_on_port(BACKEND_PORT)
    kill_process_on_port(FRONTEND_PORT)
    kill_process_on_port(FALLBACK_FRONTEND_PORT)

    root_dir = os.path.dirname(os.path.abspath(__file__))
    backend_dir = os.path.join(root_dir, "backend")
    frontend_dir = os.path.join(root_dir, "frontend")

    processes: List[subprocess.Popen] = []

    def cleanup(signum=None, frame=None):
        print("\n[*] Stopping Y-IDE servers...")
        for p in processes:
            try:
                p.terminate()
                p.wait(timeout=2)
            except Exception:
                try:
                    p.kill()
                except Exception:
                    pass
        kill_process_on_port(BACKEND_PORT)
        kill_process_on_port(FRONTEND_PORT)
        print("✔ Clean shutdown complete.")
        sys.exit(0)

    try:
        signal.signal(signal.SIGINT, cleanup)
        signal.signal(signal.SIGTERM, cleanup)
    except Exception:
        pass

    # 2. Start FastAPI Backend using virtualenv python
    py_exec = get_python_executable()
    print(f"[*] Using Python: {py_exec}")
    print(f"[1/2] Starting FastAPI Backend on port {BACKEND_PORT}...")
    
    env = os.environ.copy()
    env["PORT"] = str(BACKEND_PORT)
    env["HOST"] = "0.0.0.0"
    
    backend_proc = subprocess.Popen(
        [py_exec, "run.py"],
        cwd=backend_dir,
        env=env
    )
    processes.append(backend_proc)

    if wait_for_port(BACKEND_PORT, timeout=10):
        print("    ✔ Backend API is up and responding!")
    else:
        print("    ⚠️ Backend taking longer than expected...")

    # 3. Start Vite React Frontend
    npm_cmd = "npm.cmd" if IS_WINDOWS else "npm"
    active_port = FRONTEND_PORT
    print(f"\n[2/2] Starting Vite Frontend on port {FRONTEND_PORT}...")

    frontend_proc = subprocess.Popen(
        [npm_cmd, "run", "dev", "--", "--host", "0.0.0.0", "--port", str(FRONTEND_PORT)],
        cwd=frontend_dir
    )
    processes.append(frontend_proc)

    if wait_for_port(FRONTEND_PORT, timeout=10):
        print(f"    ✔ Frontend is live on port {FRONTEND_PORT}!")
    else:
        print(f"    ⚠️ Frontend taking longer than expected...")

    local_ip = get_local_ip()
    port_suffix = f":{active_port}"

    print("\n===========================================================")
    print(" ✔ Y-IDE is LIVE and accessible from anywhere!")
    print("-----------------------------------------------------------")
    print(f" 💻 Localhost:      http://localhost{port_suffix}")
    print(f" 📱 Mobile / Wi-Fi: http://{local_ip}{port_suffix}")
    print(f" ⚙️  Backend API:   http://localhost:{BACKEND_PORT}/api/health")
    print("===========================================================")
    print("Press Ctrl+C to stop servers and clean up.\n")

    try:
        for p in processes:
            p.wait()
    except KeyboardInterrupt:
        cleanup()

if __name__ == "__main__":
    main()


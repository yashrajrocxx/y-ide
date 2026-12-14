import os
import sys
import socket
import subprocess
from typing import Dict, Any, Tuple, Optional
from app.config import settings

class ExecutionManager:
    def __init__(self):
        self.active_workspaces: Dict[str, Dict[str, Any]] = {}
        self.is_windows = settings.IS_WINDOWS
        self.wsl_distro = settings.WSL_DISTRO or "archlinux"

    def _get_user_ports(self, username: str) -> Tuple[int, int]:
        """
        Generate predictable host ports for a given username.
        """
        user_hash = sum(ord(c) for c in username) % 50
        app_port = 9000 + (user_hash * 10) + 1  # e.g., 9001, 9011, etc.
        api_port = 9000 + (user_hash * 10) + 2  # e.g., 9002, 9012, etc.
        return app_port, api_port

    def get_host_lan_ip(self) -> str:
        """
        Determine the host's actual local Wi-Fi/LAN IP address.
        """
        try:
            with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
                s.connect(("8.8.8.8", 80))
                return s.getsockname()[0]
        except Exception:
            return "127.0.0.1"

    def warmup_wsl(self):
        """
        Warms up the WSL2 instance on server startup so the Arch Linux VM is already active
        and commands execute instantaneously without cold start delays.
        """
        if self.is_windows:
            try:
                subprocess.Popen(
                    ["wsl.exe", "-d", self.wsl_distro, "-u", "root", "-e", "bash", "-c", "echo WSL_READY"],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0)
                )
                print(f"[ExecutionManager] WSL2 ({self.wsl_distro}) pre-warmed and ready.")
            except Exception as e:
                print(f"[ExecutionManager] WSL2 warmup notice: {e}")

    def provision_workspace(self, username: str) -> Dict[str, Any]:
        """
        Provision isolated workspace folder and user environment.
        On Windows: provisions Arch Linux WSL2 user and /home/<username>/Y-IDE
        On Linux: provisions /home/<username>/Y-IDE or local workspace directory
        """
        clean_user = username.strip().lower()
        host_path = settings.get_user_workspace_host_path(clean_user)
        host_app_port, host_api_port = self._get_user_ports(clean_user)

        if self.is_windows:
            wsl_workdir = settings.get_user_wsl_path(clean_user)
            # 1. Provision user and workspace inside Arch Linux WSL2
            init_cmd = (
                f"id -u {clean_user} &>/dev/null || useradd -m -s /bin/bash {clean_user}; "
                f"id -u dexy &>/dev/null && usermod -aG dexy {clean_user} 2>/dev/null || true; "
            )
            if wsl_workdir.startswith("/mnt/"):
                init_cmd += f"chmod -R 777 '{wsl_workdir}' 2>/dev/null || true"
            else:
                init_cmd += (
                    f"mkdir -p /home/{clean_user}/Y-IDE && "
                    f"chown -R {clean_user}:{clean_user} /home/{clean_user} && "
                    f"chmod 755 /home/{clean_user}/Y-IDE"
                )
            try:
                res = subprocess.run(
                    ["wsl.exe", "-u", "root", "-d", self.wsl_distro, "-e", "bash", "-c", init_cmd],
                    capture_output=True,
                    text=True,
                    timeout=15
                )
                if res.returncode != 0:
                    print(f"[ExecutionManager] WSL init warning for {clean_user}: {res.stderr}")
            except Exception as e:
                print(f"[ExecutionManager] Error provisioning WSL user {clean_user}: {e}")
                raise RuntimeError(f"Failed to provision WSL2 user in {self.wsl_distro}: {e}")

            # Ensure host path is accessible
            os.makedirs(host_path, exist_ok=True)

            self.active_workspaces[clean_user] = {
                "container_id": f"wsl_{clean_user}",
                "container_name": f"wsl_{self.wsl_distro}_{clean_user}",
                "status": "running",
                "host_path": host_path,
                "app_port": host_app_port,
                "api_port": host_api_port,
                "lan_ip": self.get_host_lan_ip()
            }
            return self.active_workspaces[clean_user]

        else:
            # Linux Native Provisioning
            os.makedirs(host_path, exist_ok=True)
            try:
                os.chmod(host_path, 0o777)
            except Exception:
                pass

            self.active_workspaces[clean_user] = {
                "container_id": f"linux_{clean_user}",
                "container_name": f"linux_{clean_user}",
                "status": "running",
                "host_path": host_path,
                "app_port": host_app_port,
                "api_port": host_api_port,
                "lan_ip": self.get_host_lan_ip()
            }
            return self.active_workspaces[clean_user]

    def get_workspace_status(self, username: str) -> Dict[str, Any]:
        clean_user = username.strip().lower()
        if clean_user in self.active_workspaces:
            return self.active_workspaces[clean_user]
        return self.provision_workspace(clean_user)

    def execute_command_in_container(self, username: str, command: str, detach: bool = False) -> Tuple[int, str]:
        """
        Execute shell command inside user's isolated workspace.
        """
        clean_user = username.strip().lower()
        host_path = settings.get_user_workspace_host_path(clean_user)

        if self.is_windows:
            wsl_workdir = settings.get_user_wsl_path(clean_user)
            # Execute directly in Arch WSL2 as the dedicated user
            wsl_cmd = [
                "wsl.exe",
                "-d", self.wsl_distro,
                "-u", clean_user,
                "--cd", wsl_workdir,
                "-e", "bash", "-c", command
            ]
            try:
                if detach:
                    subprocess.Popen(wsl_cmd, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
                    return 0, f"Started background process: {command}"
                else:
                    res = subprocess.run(
                        wsl_cmd,
                        capture_output=True,
                        text=True,
                        timeout=120,
                        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0)
                    )
                    out = res.stdout + (res.stderr if res.stderr else "")
                    return res.returncode, out
            except Exception as e:
                return -1, f"WSL execution error: {e}"

        else:
            # Native Linux execution
            try:
                if detach:
                    subprocess.Popen(["/bin/bash", "-c", command], cwd=host_path)
                    return 0, f"Started background process: {command}"
                else:
                    res = subprocess.run(
                        ["/bin/bash", "-c", command],
                        cwd=host_path,
                        capture_output=True,
                        text=True,
                        timeout=120
                    )
                    out = res.stdout + (res.stderr if res.stderr else "")
                    return res.returncode, out
            except Exception as e:
                return -1, f"Host execution error: {e}"

    def trigger_live_server(self, username: str, command: Optional[str] = None) -> Dict[str, Any]:
        """
        Trigger background web server inside workspace and return live preview URL.
        """
        clean_user = username.strip().lower()
        status = self.get_workspace_status(clean_user)
        host_path = settings.get_user_workspace_host_path(clean_user)
        app_port = status.get("app_port", self._get_user_ports(clean_user)[0])

        if not command:
            if os.path.exists(os.path.join(host_path, "package.json")):
                command = f"npm run dev -- --host 0.0.0.0 --port {app_port} > /tmp/live_server.log 2>&1 &"
            elif os.path.exists(os.path.join(host_path, "index.html")):
                command = f"python3 -m http.server {app_port} --bind 0.0.0.0 > /tmp/live_server.log 2>&1 &"
            else:
                command = f"python3 -m http.server {app_port} --bind 0.0.0.0 > /tmp/live_server.log 2>&1 &"

        exit_code, out = self.execute_command_in_container(clean_user, command, detach=True)
        lan_ip = self.get_host_lan_ip()
        external_url = f"http://{lan_ip}:{app_port}"
        
        return {
            "status": "running",
            "command": command,
            "lan_ip": lan_ip,
            "port": app_port,
            "url": external_url,
            "message": f"Live server running at {external_url}"
        }

docker_manager = ExecutionManager()
execution_manager = docker_manager


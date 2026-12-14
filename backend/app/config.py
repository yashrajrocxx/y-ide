import os
import sys
import subprocess
from pydantic_settings import BaseSettings, SettingsConfigDict

IS_WINDOWS = sys.platform == "win32"

def detect_wsl_distro() -> str:
    """Detects available WSL2 distribution on Windows, defaulting to archlinux."""
    if not IS_WINDOWS:
        return ""
    try:
        res = subprocess.run(["wsl.exe", "-l", "-q"], capture_output=True, text=True, timeout=5)
        distros = [d.strip().replace("\x00", "") for d in res.stdout.splitlines() if d.strip().replace("\x00", "")]
        if "archlinux" in distros:
            return "archlinux"
        for d in distros:
            if "arch" in d.lower():
                return d
        if distros:
            return distros[0]
    except Exception as e:
        print(f"[Config] Warning detecting WSL distros: {e}")
    return "archlinux"

def get_default_config_dir() -> str:
    env_dir = os.environ.get("JARVIS_CONFIG_DIR")
    if env_dir:
        return env_dir
    docs_yide = os.path.join(os.path.expanduser("~"), "Documents", "Y-IDE")
    if os.path.exists(docs_yide):
        return docs_yide
    return os.path.expanduser("~/.y-ide")

def get_default_users_db_path() -> str:
    env_db = os.environ.get("JARVIS_USERS_DB_PATH")
    if env_db:
        return env_db
    docs_users = os.path.join(os.path.expanduser("~"), "Documents", "Y-IDE", "users.json")
    if os.path.exists(docs_users):
        return docs_users
    return os.path.join(get_default_config_dir(), "users.json")

def get_default_workspace_root() -> str:
    env_root = os.environ.get("JARVIS_WORKSPACE_ROOT")
    if env_root:
        return env_root
    docs_yide = os.path.join(os.path.expanduser("~"), "Documents", "Y-IDE")
    if os.path.exists(docs_yide):
        return docs_yide
    return os.path.expanduser("~/Y-IDE")

class Settings(BaseSettings):
    # App configuration directory (Prioritizes Documents/Y-IDE if present, otherwise ~/.y-ide)
    CONFIG_DIR: str = get_default_config_dir()
    
    # User account database JSON path (Prioritizes Documents/Y-IDE/users.json)
    USERS_DB_PATH: str = get_default_users_db_path()
    
    # WSL2 Configuration (When running on Windows)
    IS_WINDOWS: bool = IS_WINDOWS
    WSL_DISTRO: str = os.environ.get("WSL_DISTRO", detect_wsl_distro() if IS_WINDOWS else "")
    
    # Local llama.cpp server URL (user specified port 8001)
    LLAMA_SERVER_URL: str = os.environ.get("LLAMA_SERVER_URL", "http://localhost:8001/v1")
    LLAMA_MODEL_NAME: str = os.environ.get("LLAMA_MODEL_NAME", "default-model")
    
    # DeepSeek API Configuration
    DEEPSEEK_API_KEY: str = os.environ.get("DEEPSEEK_API_KEY", "")
    DEEPSEEK_API_URL: str = os.environ.get("DEEPSEEK_API_URL", "https://api.deepseek.com/v1")
    
    # Resource Settings (Respects WSL 3GB memory limit)
    DEFAULT_MEM_LIMIT: str = "3g"
    DEFAULT_CPU_CORES: int = 2
    
    # Deterministic port mapping defaults
    DEFAULT_CONTAINER_APP_PORT: int = 3000
    DEFAULT_HOST_APP_PORT_BASE: int = 9001
    
    DEFAULT_CONTAINER_API_PORT: int = 8000
    DEFAULT_HOST_API_PORT_BASE: int = 9011
    
    # Base workspace root
    WORKSPACE_ROOT: str = get_default_workspace_root()

    def get_user_workspace_host_path(self, username: str) -> str:
        r"""
        Returns the host filesystem path to access the user's workspace files.
        Checks for existing user directories under WORKSPACE_ROOT and CONFIG_DIR
        (e.g., C:\Users\<user>\Documents\Y-IDE\<username>).
        Falls back to \\wsl.localhost\<distro>\home\<username>\Y-IDE on Windows if no Windows workspace exists.
        """
        clean_user = username.strip().lower()
        
        # 1. Check if user folder exists under WORKSPACE_ROOT or CONFIG_DIR
        for base in [self.WORKSPACE_ROOT, self.CONFIG_DIR]:
            candidate = os.path.join(base, clean_user)
            if os.path.exists(candidate):
                return os.path.abspath(candidate)
        
        # 2. Check if Documents/Y-IDE exists on Windows host; if so, create/use user folder there
        docs_yide = os.path.join(os.path.expanduser("~"), "Documents", "Y-IDE")
        if os.path.exists(docs_yide):
            return os.path.abspath(os.path.join(docs_yide, clean_user))

        # 3. Fallback to WSL on Windows
        if self.IS_WINDOWS:
            distro = self.WSL_DISTRO or "archlinux"
            return rf"\\wsl.localhost\{distro}\home\{clean_user}\Y-IDE"
        else:
            home_user_dir = f"/home/{clean_user}/Y-IDE"
            if os.path.exists(f"/home/{clean_user}"):
                return home_user_dir
            return os.path.join(self.WORKSPACE_ROOT, clean_user)

    def get_user_wsl_path(self, username: str) -> str:
        r"""
        Returns the Linux POSIX path inside WSL/Linux for execution.
        If the workspace is located on a Windows drive (e.g. C:\Users\...\Documents\Y-IDE\<username>),
        translates to /mnt/c/... so WSL shell, terminal, and agent execution work directly in it.
        """
        clean_user = username.strip().lower()
        host_path = self.get_user_workspace_host_path(clean_user)
        
        if self.IS_WINDOWS:
            drive, rel = os.path.splitdrive(host_path)
            if drive:
                drive_letter = drive[0].lower()
                return f"/mnt/{drive_letter}" + rel.replace("\\", "/")
            elif host_path.startswith("\\\\wsl.localhost") or host_path.startswith("//wsl.localhost"):
                return f"/home/{clean_user}/Y-IDE"
                
        return f"/home/{clean_user}/Y-IDE"

    model_config = SettingsConfigDict(
        env_prefix="JARVIS_",
        case_sensitive=False
    )

settings = Settings()

# Validate WSL availability on Windows - strictly required
if settings.IS_WINDOWS:
    try:
        check = subprocess.run(
            ["wsl.exe", "-u", "root", "-d", settings.WSL_DISTRO, "-e", "whoami"],
            capture_output=True,
            text=True,
            timeout=5
        )
        if check.returncode != 0:
            print(f"[Config] FATAL: WSL2 ({settings.WSL_DISTRO}) is required on Windows: {check.stderr}")
    except Exception as e:
        print(f"[Config] FATAL: WSL2 ({settings.WSL_DISTRO}) is required on Windows: {e}")

# Ensure host config directory and users.json exist
os.makedirs(settings.CONFIG_DIR, exist_ok=True)
if not os.path.exists(settings.USERS_DB_PATH):
    try:
        with open(settings.USERS_DB_PATH, "w", encoding="utf-8") as f:
            f.write("{}")
    except Exception as e:
        print(f"Warning: Could not initialize USERS_DB_PATH at {settings.USERS_DB_PATH}: {e}")


# 🚀 Y-IDE (JarvisSpace) — Ultra-Lightweight Browser IDE with Arch WSL2 & Podman Sandboxing

**Y-IDE** is an ultra-fast, lightweight browser-based IDE (inspired by GitHub Codespaces and Cursor) engineered for **native Arch Linux WSL2 on Windows** and **Rootless Podman / Linux User Sandboxing on Linux**. It features zero Docker Desktop overhead (saving ~3GB RAM), sub-millisecond code execution, an interactive terminal, Monaco Code Editor with Git diff reviews, and **Y-AI**—an autonomous local coding assistant powered by `llama.cpp`.

---

## ✨ Features & Architecture

1. **Ultra-Fast Linux User Sandboxing & Provisioning (`/provision`)**:
   - **On Windows (Arch WSL2)**: Automatically provisions dedicated Linux users (`/home/<username>/Y-IDE`) inside your existing Arch Linux WSL2 instance with zero Docker Desktop RAM overhead.
   - **On Linux**: Uses native Linux user accounts or Rootless Podman with 0 MB idle RAM.
   - **App Configuration on Windows**: Global app configuration and user account registry are stored on the Windows host at `C:\Users\<user>\.y-ide\users.json`.
   - **High-Speed Project Files in WSL2 (ext4)**: All code files, `.venv`, and `node_modules` live on WSL2 ext4 for native SSD/NVMe speeds, while remaining accessible to Windows File Explorer via `\\wsl.localhost\archlinux\home\<username>\Y-IDE`.

2. **Monaco Diff Engine & Rich 3-Column UI**:
   - Responsive layout: Left Panel (Workspace Explorer & Search), Middle Panel (Monaco Code & Diff Editor), Right Panel (Y-AI Chat + Interactive Terminal).
   - Dynamic **Git-Style Inline Diff Overlay** (`renderSideBySide: false`) with red/green diff highlighting whenever Y-AI proposes code modifications.
   - Floating action buttons above active diffs: **`[ Accept Suggestion ]`** (applies changes cleanly to disk) and **`[ Reject Suggestion ]`** (discards modifications).

3. **Autonomous "Y-AI" Coding Agent (`llama.cpp`)**:
   - Integrates with your local LLM server at `http://localhost:8001/v1/chat/completions` (OpenAI-compatible schema).
   - Fully automated coding loop supporting:
     * `list_directory`: Catalogs workspace files and folders.
     * `read_file`: Reads raw file contents.
     * `write_file`: Overwrites or creates files.
     * `patch_file`: Performs inline string replacement.
     * `execute_command`: Spawns commands inside the isolated workspace shell.
   - **Intelligent Fallback Mode**: Automatically simulates agent execution if the local LLM server is offline.

4. **Real-Time Interactive Terminal & Error Diagnostics**:
   - Bidirectional xterm.js streaming to interactive `/bin/bash` shell in Arch WSL2.
   - **Real-Time Error Explainer**: Automatically diagnoses Python/JavaScript tracebacks, AST syntax errors, and missing quotes/colons with instant, high-contrast terminal fix hints.

5. **"Live Server" Network Bridging**:
   - Maps dev servers (e.g., Vite/React dev server on port 3000, Python `http.server`) to predictable host ports (e.g., 9001+).
   - Generates clickable URLs using your LAN Wi-Fi IP address (e.g., `http://192.168.1.45:9001`) for testing on mobile phones or other devices on the same network.

---

## 🛠️ Quick Start & Installation

### Prerequisites
- Windows 10/11 with WSL2 (`archlinux` distro) OR Linux
- Python 3.10+ (via `uv` or system Python)
- Node.js 20+ & npm
- Optional: Local `llama-server` (or Ollama/LocalAI) running on port `8001`

### 1. Launch Y-IDE
Run the automated Python launcher to automatically clean up ports and start both the backend API and frontend IDE:

```bash
python run.py
```

- **IDE Frontend**: [http://localhost:5173](http://localhost:5173)
- **Backend API**: [http://localhost:9000/api/health](http://localhost:9000/api/health)

---

## 📂 Directory Structure

```
Y-IDE/
├── backend/
│   ├── app/
│   │   ├── config.py            # Cross-platform config (Windows .y-ide & Arch WSL2 mapping)
│   │   ├── docker_manager.py    # Multi-engine execution manager (WSL2 users / Podman / Linux)
│   │   ├── file_manager.py      # Filesystem abstraction and WebSocket change notifications
│   │   ├── ws_manager.py        # Real-time WebSocket broadcasting hub
│   │   ├── agent.py             # Autonomous tool-calling loop & offline fallback simulation
│   │   ├── terminal.py          # Interactive PTY bridge over WSL2 & Linux PTY
│   │   ├── error_explainer.py   # Real-time AST error diagnosis & line-by-line fix suggestions
│   │   └── routers/             # REST & WS endpoints (/provision, /files, /agent, etc.)
│   ├── requirements.txt         # FastAPI, Uvicorn, WebSockets, Pydantic, HTTPX
│   └── run.py                   # Backend entrypoint launcher
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── TopBar.jsx       # Workspace switcher, Live Server LAN IP bridge, health stats
│   │   │   ├── Sidebar.jsx      # Left panel: recursive file browser & workspace search
│   │   │   ├── EditorStudio.jsx # Monaco standard & Diff Editor with Accept/Reject
│   │   │   ├── AIChatStudio.jsx # Right panel: Y-AI chat with thought process dropdown
│   │   │   └── TerminalPanel.jsx# Bottom panel: interactive xterm.js terminal
│   │   ├── services/            # API REST client & WebSocket subscription manager
│   │   ├── App.jsx              # 3-column split grid and buffer reload coordinator
│   │   └── index.css            # Dark/light theme aesthetics, glassmorphism, scrollbars
│   ├── package.json
│   └── vite.config.js
├── run.py                       # Automated cross-platform Python launcher script
├── start_jarvis.sh              # Bash wrapper forwarding to run.py
└── README.md                    # Documentation
```

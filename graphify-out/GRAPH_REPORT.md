# Graph Report - Y-IDE  (2026-09-14)

## Corpus Check
- Corpus is ~48,996 words - fits in a single context window. You may not need a graph.

## Summary
- 577 nodes · 1022 edges · 53 communities (33 shown, 14 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 8 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Chat Studio & Workspace UI
- Authentication & Branding UI
- Radix UI Primitives
- Frontend Build & Dev Dependencies
- Chat Messaging & Reasoning UI
- File Operations API Router
- Backend Core Modules & Asyncio
- Workspace Agent Tools
- Frontend Runtime Dependencies
- Container & Workspace Execution Manager
- Workspace File Manager
- FastAPI App & Live Server Router
- Interactive PTY Terminal & ConPTY
- Navigation & Settings Views
- Traceback Diagnostics & Error Explainer
- Project Documentation & Dependencies
- Workspace Sandboxing & Provisioning Router
- Real-time WebSocket Manager
- IDE Shell & Status Navigation
- AI Agent Chat Router
- User Authentication Service
- Web App Manifest Configuration
- React Error Boundary & Bootstrap
- Client WebSocket Service
- Social & Platform Icons
- Chat View & Agent Tools UI
- TypeScript Error Boundary
- Backend Host Runner & Lifecycle
- Workspace Environment Settings
- Oxlint Linter Configuration
- Jarvis Agent Chat Engine
- Terminal Command Execution API
- Mobile & Quick Search Navigation
- Quick Open File Modal
- Monaco Code Editor Component
- General WebSocket Hub
- WSL2 Distro Detection Utility
- Atomic File Operation Tests
- File Patch Operation Tests
- Workspace Search Tests
- Workspace Summary Tests
- Hero Landing Graphics
- Jarvis Startup Shell Script
- Application Favicon Asset
- React Branding Logo
- Vite Branding Logo
- Project Root Manifest

## God Nodes (most connected - your core abstractions)
1. `react` - 46 edges
2. `lucide-react` - 34 edges
3. `cn()` - 30 edges
4. `TerminalSession` - 12 edges
5. `FileManager` - 11 edges
6. `App()` - 11 edges
7. `WorkspaceTools` - 10 edges
8. `ExecutionManager` - 9 edges
9. `ErrorExplainer` - 9 edges
10. `FileTree()` - 9 edges

## Surprising Connections (you probably didn't know these)
- `Y-IDE Project Overview` --references--> `FastAPI Dependency`  [EXTRACTED]
  README.md → backend/requirements.txt
- `Y-IDE Project Overview` --references--> `Frontend HTML Entrypoint`  [EXTRACTED]
  README.md → frontend/index.html
- `Linux User Sandboxing & Provisioning` --conceptually_related_to--> `Docker SDK Dependency`  [INFERRED]
  README.md → backend/requirements.txt
- `Interactive Terminal & Error Diagnostics` --conceptually_related_to--> `pywinpty Dependency`  [INFERRED]
  README.md → backend/requirements.txt
- `Interactive Terminal & Error Diagnostics` --conceptually_related_to--> `WebSockets Dependency`  [INFERRED]
  README.md → backend/requirements.txt

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Y-IDE Core Architecture Components** — readme_y_ide, readme_linux_user_sandboxing, readme_monaco_diff_engine, readme_y_ai, readme_interactive_terminal [INFERRED 0.95]
- **Social Media Platform Icons** — frontend_public_icons_bluesky_icon, frontend_public_icons_discord_icon, frontend_public_icons_github_icon, frontend_public_icons_x_icon [EXTRACTED 1.00]

## Communities (53 total, 14 thin omitted)

### Community 0 - "Chat Studio & Workspace UI"
Cohesion: 0.08
Nodes (42): AIChatStudio, App(), FolderProjectPickerModal, WorkspaceFileManagerModal, AIChatStudio(), ChatMessageItem, CodeBlock, markdownComponents (+34 more)

### Community 1 - "Authentication & Branding UI"
Cohesion: 0.09
Nodes (34): AuthModal, AuthModal(), YrEmblem(), YrWordmark(), TopBar(), Badge(), badgeVariants, Button (+26 more)

### Community 2 - "Radix UI Primitives"
Cohesion: 0.07
Nodes (31): class-variance-authority, Badge(), badgeVariants, Input(), Switch(), Table(), TableBody(), TableCell() (+23 more)

### Community 3 - "Frontend Build & Dev Dependencies"
Cohesion: 0.05
Nodes (35): devDependencies, autoprefixer, oxlint, postcss, tailwindcss, @types/react, @types/react-dom, vite (+27 more)

### Community 4 - "Chat Messaging & Reasoning UI"
Cohesion: 0.10
Nodes (22): ChatMessageBubble, isConfirmationRequest(), NeuralConnectPill(), StepAccordionHeader(), useAccentColor(), chunkTextBlocks(), cleanMarkdownContent(), MarkdownContent (+14 more)

### Community 5 - "File Operations API Router"
Cohesion: 0.21
Nodes (20): create_dir_endpoint(), delete_file_endpoint(), DirectoryCreateRequest, FileDiffRequest, FilePatchRequest, FileRenameRequest, FileWriteRequest, get_file_tree() (+12 more)

### Community 6 - "Backend Core Modules & Asyncio"
Cohesion: 0.19
Nodes (9): asyncio, Verify deep recursive folder creation and listing., Verify path traversal outside workspace is strictly blocked., Stress test with 50 concurrent asynchronous writes and reads., setup_teardown_workspace(), test_concurrent_load_stress(), test_deep_folder_nesting(), test_path_traversal_blocked() (+1 more)

### Community 7 - "Workspace Agent Tools"
Cohesion: 0.15
Nodes (11): Any, Grep searches for occurrences of a string or pattern across workspace files., Returns a high-level overview of the workspace for AI grounding., Safely reads a file from the user's workspace., Safely writes/overwrites a file in the user's workspace., Applies a precise search-and-replace patch to an existing file., Creates a directory in the user's workspace., Structured, high-level tools for AI agents and IDE workflows to interact with… (+3 more)

### Community 8 - "Frontend Runtime Dependencies"
Cohesion: 0.11
Nodes (19): dependencies, class-variance-authority, clsx, @fontsource-variable/geist, framer-motion, lucide-react, @monaco-editor/react, @radix-ui/react-dialog (+11 more)

### Community 9 - "Container & Workspace Execution Manager"
Cohesion: 0.20
Nodes (8): ExecutionManager, Any, Execute shell command inside user's isolated workspace., Generate predictable host ports for a given username., Trigger background web server inside workspace and return live preview URL., Determine the host's actual local Wi-Fi/LAN IP address., Warms up the WSL2 instance on server startup so the Arch Linux VM is already…, Provision isolated workspace folder and user environment. On Windows:…

### Community 10 - "Workspace File Manager"
Cohesion: 0.24
Nodes (5): FileManager, Any, Ensure filepath is within the user's workspace root and resolves nested files…, Performs an atomic write to prevent file corruption during concurrent…, Lists top-level projects in the user's workspace. Root workspace contains…

### Community 11 - "FastAPI App & Live Server Router"
Cohesion: 0.18
Nodes (11): health_check(), lifespan(), get, get_live_server_status(), LiveServerRequest, Any, BaseModel, get (+3 more)

### Community 12 - "Interactive PTY Terminal & ConPTY"
Cohesion: 0.27
Nodes (6): websocket, terminal_websocket_endpoint(), WebSocket, Spawns a true interactive Linux PTY shell directly in the user's workspace…, Spawns a true interactive ConPTY session inside Arch Linux WSL2 as the…, TerminalSession

### Community 13 - "Navigation & Settings Views"
Cohesion: 0.21
Nodes (10): MemoryPage, PageKey, SettingsPage, PageKey, Sidebar(), SidebarProps, Button(), buttonVariants (+2 more)

### Community 14 - "Traceback Diagnostics & Error Explainer"
Cohesion: 0.27
Nodes (5): ErrorExplainer, Any, Scans all lines in the file to detect ALL syntax errors, accidental quotes,…, Bulletproof, code-aware terminal error explainer. 1. Zero false positives on…, Renders a clean, high-contrast, strictly left-aligned diagnostic box. Every…

### Community 15 - "Project Documentation & Dependencies"
Cohesion: 0.17
Nodes (12): Docker SDK Dependency, FastAPI Dependency, pywinpty Dependency, WebSockets Dependency, Frontend HTML Entrypoint, Vite React Template Setup, Interactive Terminal & Error Diagnostics, Linux User Sandboxing & Provisioning (+4 more)

### Community 16 - "Workspace Sandboxing & Provisioning Router"
Cohesion: 0.33
Nodes (10): create_workspace(), CreateWorkspaceRequest, get_status(), list_workspaces(), provision_workspace(), ProvisionRequest, Any, BaseModel (+2 more)

### Community 17 - "Real-time WebSocket Manager"
Cohesion: 0.29
Nodes (4): Any, WebSocket, Whenever Jarvis or a user modifies a file, broadcast file_system_changed so…, WebSocketManager

### Community 18 - "IDE Shell & Status Navigation"
Cohesion: 0.29
Nodes (5): ActivityBar(), Tooltip(), TooltipContent, @radix-ui/react-tooltip, react

### Community 19 - "AI Agent Chat Router"
Cohesion: 0.33
Nodes (9): chat_with_jarvis(), ChatRequest, get_chat_history(), Any, BaseModel, get, post, save_chat_history() (+1 more)

### Community 20 - "User Authentication Service"
Cohesion: 0.44
Nodes (9): _load_users(), login_user(), LoginRequest, Any, BaseModel, post, register_user(), RegisterRequest (+1 more)

### Community 21 - "Web App Manifest Configuration"
Cohesion: 0.20
Nodes (9): background_color, description, display, icons, name, orientation, short_name, start_url (+1 more)

### Community 25 - "Social & Platform Icons"
Cohesion: 0.33
Nodes (7): Bluesky Icon, Discord Icon, Documentation Icon, GitHub Icon, Social Profile Icon, Icons SVG Sprite Sheet, X Icon

### Community 26 - "Chat View & Agent Tools UI"
Cohesion: 0.29
Nodes (6): allTiers, AVAILABLE_TOOLS, ChatPage(), ChatPageProps, starterMessages, framer-motion

### Community 27 - "TypeScript Error Boundary"
Cohesion: 0.29
Nodes (3): ErrorBoundary, Props, State

### Community 28 - "Backend Host Runner & Lifecycle"
Cohesion: 0.52
Nodes (6): get_local_ip(), get_python_executable(), kill_process_on_port(), main(), cleanup(), wait_for_port()

### Community 29 - "Workspace Environment Settings"
Cohesion: 0.33
Nodes (4): Returns the host filesystem path to access the user's workspace files. On…, Returns the Linux POSIX path inside WSL/Linux for execution., Settings, BaseSettings

### Community 30 - "Oxlint Linter Configuration"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 32 - "Terminal Command Execution API"
Cohesion: 0.40
Nodes (5): CommandRequest, execute_command_endpoint(), Any, BaseModel, post

### Community 33 - "Mobile & Quick Search Navigation"
Cohesion: 0.40
Nodes (3): MobileNav(), ShadowSearchPanel, lucide-react

### Community 34 - "Quick Open File Modal"
Cohesion: 0.67
Nodes (3): QuickOpenModal, getFileIcon(), QuickOpenModal()

### Community 35 - "Monaco Code Editor Component"
Cohesion: 0.67
Nodes (3): CodeEditor(), getLanguageFromPath(), @monaco-editor/react

### Community 36 - "General WebSocket Hub"
Cohesion: 0.67
Nodes (3): general_websocket_endpoint(), websocket, Persistent WebSocket hub for real-time synchronization. Broadcasts…

## Knowledge Gaps
- **110 isolated node(s):** `$schema`, `plugins`, `react/rules-of-hooks`, `react/only-export-components`, `name` (+105 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 214 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `IDE Shell & Status Navigation` to `Chat Studio & Workspace UI`, `Authentication & Branding UI`, `Mobile & Quick Search Navigation`, `Frontend Build & Dev Dependencies`, `Monaco Code Editor Component`, `Quick Open File Modal`, `Chat Messaging & Reasoning UI`, `Radix UI Primitives`, `Scroll Area UI Component`, `Navigation & Settings Views`, `React Error Boundary & Bootstrap`, `UI Card Component System`, `Chat View & Agent Tools UI`, `TypeScript Error Boundary`?**
  _High betweenness centrality (0.132) - this node is a cross-community bridge._
- **Why does `lucide-react` connect `Mobile & Quick Search Navigation` to `Chat Studio & Workspace UI`, `Authentication & Branding UI`, `Quick Open File Modal`, `Frontend Build & Dev Dependencies`, `Monaco Code Editor Component`, `Chat Messaging & Reasoning UI`, `Radix UI Primitives`, `Navigation & Settings Views`, `IDE Shell & Status Navigation`, `React Error Boundary & Bootstrap`, `Chat View & Agent Tools UI`, `TypeScript Error Boundary`?**
  _High betweenness centrality (0.074) - this node is a cross-community bridge._
- **Why does `dependencies` connect `Frontend Runtime Dependencies` to `Frontend Build & Dev Dependencies`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **What connects `$schema`, `plugins`, `react/rules-of-hooks` to the rest of the system?**
  _110 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Chat Studio & Workspace UI` be split into smaller, more focused modules?**
  _Cohesion score 0.07562136435748282 - nodes in this community are weakly interconnected._
- **Should `Authentication & Branding UI` be split into smaller, more focused modules?**
  _Cohesion score 0.08773784355179703 - nodes in this community are weakly interconnected._
- **Should `Radix UI Primitives` be split into smaller, more focused modules?**
  _Cohesion score 0.06504065040650407 - nodes in this community are weakly interconnected._
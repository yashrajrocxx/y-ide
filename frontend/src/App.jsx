import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import TopBar from './components/TopBar';
import ActivityBar from './components/ActivityBar';
import MobileNav from './components/MobileNav';
import EditorStudio from './components/EditorStudio';
import Sidebar from './components/Sidebar';
import { YrEmblem } from './components/Brand';
import { Loader2 } from 'lucide-react';

// Lazy-loaded heavy components for minimal initial RAM footprint
const AIChatStudio = lazy(() => import('./components/AIChatStudio'));
const TerminalPanel = lazy(() => import('./components/TerminalPanel'));
const WebPreview = lazy(() => import('./components/WebPreview'));
const AuthModal = lazy(() => import('./components/AuthModal'));
const QuickOpenModal = lazy(() => import('./components/QuickOpenModal'));
const FolderProjectPickerModal = lazy(() => import('./components/FolderProjectPickerModal'));
const WorkspaceFileManagerModal = lazy(() => import('./components/WorkspaceFileManagerModal'));
const SettingsModal = lazy(() => import('./components/SettingsModal'));
import {
  fetchFileTree,
  listFolders,
  readFile,
  writeFile,
  createDirectory,
  getContainerStatus,
  getLiveServerInfo,
  sendJarvisMessage,
  saveChatHistory,
  applyTaskSheet
} from './services/api';

export default function App() {
  const [username, setUsername] = useState(() => localStorage.getItem("jarvis_username") || "vaibhav");
  const [theme, setTheme] = useState(() => localStorage.getItem("jarvis_theme") || "dark");
  const [activeFolder, setActiveFolder] = useState(() => localStorage.getItem("jarvis_folder") || "");

  // App Initial Loading State (Prevents empty editor flashes on refresh)
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  // Viewport Responsive State
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Layout & Sidebar Tab Toggles
  const [sidebarOpen, setSidebarOpen] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 768);
  const [sidebarTab, setSidebarTab] = useState('files'); // 'files' | 'search'
  const [bottomOpen, setBottomOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 1024);

  // Mobile Bottom Sheet Customizable Heights (in vh)
  const [mobileAiHeight, setMobileAiHeight] = useState(78);
  const [mobileTermHeight, setMobileTermHeight] = useState(65);

  // Modals & In-Editor Find Widget
  const [quickOpen, setQuickOpen] = useState(false);
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [fileManagerModalOpen, setFileManagerModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [findWidgetOpen, setFindWidgetOpen] = useState(false);
  const [targetJumpLine, setTargetJumpLine] = useState(null);

  // Resizable Widths & Heights (Desktop)
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = localStorage.getItem("jarvis_sidebar_w");
    return saved ? Math.max(160, Math.min(480, parseInt(saved, 10))) : 240;
  });
  const [aiPanelWidth, setAiPanelWidth] = useState(() => {
    const saved = localStorage.getItem("jarvis_ai_w");
    return saved ? Math.max(220, Math.min(500, parseInt(saved, 10))) : 280;
  });
  const [terminalHeight, setTerminalHeight] = useState(() => {
    const saved = localStorage.getItem("jarvis_term_h");
    return saved ? Math.max(120, Math.min(450, parseInt(saved, 10))) : 220;
  });

  // Desktop Dragging states
  const isDraggingSidebar = useRef(false);
  const isDraggingAi = useRef(false);
  const isDraggingTerminal = useRef(false);

  // Dynamic File & Editor States with Persistent Tabs
  const [fileTree, setFileTree] = useState([]);
  const [activeFile, setActiveFile] = useState(() => localStorage.getItem("jarvis_active_file") || null);
  const [openFiles, setOpenFiles] = useState(() => {
    try {
      const saved = localStorage.getItem("jarvis_open_files");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [fileContent, setFileContent] = useState('');
  const [diffProposal, setDiffProposal] = useState(null);
  const [cursorPosition, setCursorPosition] = useState({ line: 1, column: 1 });

  // AI & Sandbox States
  const [messages, setMessages] = useState([]);
  const [agentLogs, setAgentLogs] = useState([]);
  const [status, setStatus] = useState(null);
  const [liveServerInfo, setLiveServerInfo] = useState(null);
  const [runCommandTrigger, setRunCommandTrigger] = useState(null);
  const [webPreviewOpen, setWebPreviewOpen] = useState(false);

  // Buffer storage for unsaved open files and dirty indicator
  const tabBuffers = useRef({});
  const [dirtyTabs, setDirtyTabs] = useState(new Set());

  // Persistent Tab Storage Sync
  useEffect(() => {
    if (activeFile) {
      localStorage.setItem("jarvis_active_file", activeFile);
    } else {
      localStorage.removeItem("jarvis_active_file");
    }
  }, [activeFile]);

  useEffect(() => {
    localStorage.setItem("jarvis_open_files", JSON.stringify(openFiles));
  }, [openFiles]);

  // Theme Sync
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem("jarvis_theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleLogout = () => {
    localStorage.removeItem("jarvis_username");
    setUsername(null);
  };

  // Refresh Workspace File Tree
  const refreshTree = async () => {
    if (!username) return;
    try {
      const tree = await fetchFileTree(username, activeFolder);
      setFileTree(tree);
    } catch (err) {
      console.error("Error fetching file tree:", err);
    }
  };

  // Status & Live Server Info
  const refreshStatus = async () => {
    if (!username) return;
    try {
      const s = await getContainerStatus(username);
      setStatus(s);
      const ls = await getLiveServerInfo(username);
      setLiveServerInfo(ls);
    } catch (err) {
      console.error("Error refreshing status:", err);
    }
  };

  // Initial Load with Graceful Branded Loading Transition
  useEffect(() => {
    let isMounted = true;
    const safetyTimer = setTimeout(() => {
      if (isMounted) setIsInitialLoading(false);
    }, 1200);

    const initLoad = async () => {
      if (!username) {
        setIsInitialLoading(false);
        return;
      }
      try {
        const availableFolders = await listFolders(username).catch(() => []);
        let currentFolderToLoad = activeFolder;
        if (activeFolder && !availableFolders.some(f => f.path === activeFolder)) {
          currentFolderToLoad = "";
          setActiveFolder("");
          localStorage.setItem("jarvis_folder", "");
        }

        const [tree, s, ls] = await Promise.all([
          fetchFileTree(username, currentFolderToLoad).catch(() => []),
          getContainerStatus(username).catch(() => null),
          getLiveServerInfo(username).catch(() => null)
        ]);
        if (!isMounted) return;
        setFileTree(tree);
        setStatus(s);
        setLiveServerInfo(ls);

        // Preload all open tabs in parallel during splash animation
        const filesToPreload = Array.from(new Set([...(openFiles || []), ...(activeFile ? [activeFile] : [])]));
        if (filesToPreload.length > 0) {
          await Promise.all(
            filesToPreload.map(async (fp) => {
              try {
                const data = await readFile(username, fp).catch(() => null);
                if (data && data.content !== undefined) {
                  tabBuffers.current[fp] = data.content;
                  if (fp === activeFile && isMounted) {
                    setFileContent(data.content);
                  }
                } else if (fp === activeFile && isMounted) {
                  setActiveFile(null);
                  localStorage.removeItem("jarvis_active_file");
                  setOpenFiles(prev => prev.filter(f => f !== activeFile));
                }
              } catch (e) {
                console.warn(`Failed to preload ${fp}:`, e);
              }
            })
          );
        }
      } catch (err) {
        console.error("Initial load error:", err);
      } finally {
        if (isMounted) {
          setTimeout(() => setIsInitialLoading(false), 150);
        }
      }
    };
    initLoad();
    return () => {
      isMounted = false;
      clearTimeout(safetyTimer);
    };
  }, [username, activeFolder]);

  // Polling for container status (every 60s, pauses when tab is hidden to save CPU, RAM, and network)
  useEffect(() => {
    if (!username) return;
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshStatus();
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [username]);

  // Handle switching active folder / subproject
  const handleSelectFolder = (newFolder) => {
    setActiveFolder(newFolder);
    localStorage.setItem("jarvis_folder", newFolder);
    setActiveFile(null);
    setOpenFiles([]);
    setFileContent('');
    setDirtyTabs(new Set());
    tabBuffers.current = {};
    setFolderModalOpen(false);
  };

  // File Select / Open Handler
  const handleSelectFile = async (filepath) => {
    if (!filepath) return;
    if (isMobile) {
      setSidebarOpen(false); // Close mobile drawer immediately for seamless editor focus
    }

    if (!openFiles.includes(filepath)) {
      setOpenFiles(prev => [...prev, filepath]);
    }
    setActiveFile(filepath);

    if (tabBuffers.current[filepath] !== undefined) {
      setFileContent(tabBuffers.current[filepath]);
      return;
    }

    try {
      const data = await readFile(username, filepath);
      const loaded = data?.content ?? '';
      tabBuffers.current[filepath] = loaded;
      setFileContent(loaded);
    } catch (err) {
      console.error("Error reading file:", err);
      setFileContent(`// Error reading file: ${err.message}`);
    }
  };

  // Close Tab Handler
  const handleCloseFile = (filepathToClose) => {
    delete tabBuffers.current[filepathToClose];
    setDirtyTabs(prev => {
      const next = new Set(prev);
      next.delete(filepathToClose);
      for (const item of prev) {
        if (item === filepathToClose || item.replace(/^\//, '') === filepathToClose.replace(/^\//, '')) {
          next.delete(item);
        }
      }
      return next;
    });

    const nextOpen = openFiles.filter(f => f !== filepathToClose);
    setOpenFiles(nextOpen);

    if (activeFile === filepathToClose) {
      if (nextOpen.length > 0) {
        const nextActive = nextOpen[nextOpen.length - 1];
        handleSelectFile(nextActive);
      } else {
        setActiveFile(null);
        setFileContent('');
      }
    }
  };

  const handleCloseOthers = (keepFile) => {
    const filesToClose = openFiles.filter(f => f !== keepFile);
    filesToClose.forEach(f => {
      delete tabBuffers.current[f];
    });
    setDirtyTabs(prev => {
      const next = new Set(prev);
      filesToClose.forEach(f => next.delete(f));
      return next;
    });
    setOpenFiles([keepFile]);
    setActiveFile(keepFile);
    setFileContent(tabBuffers.current[keepFile] || '');
  };

  const handleCloseAll = () => {
    openFiles.forEach(f => {
      delete tabBuffers.current[f];
    });
    setDirtyTabs(new Set());
    setOpenFiles([]);
    setActiveFile(null);
    setFileContent('');
  };

  // Ultra-fast zero-latency editor change handler
  const handleEditorChange = (newVal) => {
    if (!activeFile) return;
    tabBuffers.current[activeFile] = newVal;
    
    // Only update dirtyTabs if not already marked dirty (0 React re-renders on subsequent typing)
    setDirtyTabs(prev => {
      if (prev.has(activeFile)) return prev;
      const next = new Set(prev);
      next.add(activeFile);
      return next;
    });
  };

  // Save current active file
  const handleSaveFile = async (explicitFile) => {
    const fileToSave = explicitFile || activeFile;
    if (!username || !fileToSave) return;
    const contentToSave = tabBuffers.current[fileToSave] ?? fileContent;
    try {
      await writeFile(username, fileToSave, contentToSave);
      setDirtyTabs(prev => {
        const next = new Set(prev);
        next.delete(fileToSave);
        for (const item of prev) {
          if (item === fileToSave || item.replace(/^\//, '') === fileToSave.replace(/^\//, '')) {
            next.delete(item);
          }
        }
        return next;
      });
    } catch (err) {
      console.error("Error saving file:", err);
    }
  };

  // Save all open files
  const handleSaveAllFiles = async () => {
    if (!username) return;
    try {
      for (const file of openFiles) {
        const content = tabBuffers.current[file] ?? (file === activeFile ? fileContent : null);
        if (content !== null) {
          await writeFile(username, file, content);
        }
      }
      setDirtyTabs(new Set());
    } catch (err) {
      console.error("Error saving all files:", err);
    }
  };

  // Diff acceptance - auto-save file or create directory directly and keep file open in editor
  const handleAcceptDiff = async (diff) => {
    if (!username || !diff) return;
    try {
      if (diff.type === 'directory' || diff.dirpath) {
        const targetDir = diff.dirpath || diff.filepath;
        await createDirectory(username, targetDir);
        setDiffProposal(null);
        refreshTree();
        return;
      }

      // 1. Auto-save file directly to disk
      await writeFile(username, diff.filepath, diff.proposed);

      // 2. Update memory buffer
      tabBuffers.current[diff.filepath] = diff.proposed;

      // 3. Keep the file open in IDE tabs and active in editor
      setOpenFiles(prev => prev.includes(diff.filepath) ? prev : [...prev, diff.filepath]);
      setActiveFile(diff.filepath);
      setFileContent(diff.proposed);

      // 4. Mark tab as saved (not dirty)
      setDirtyTabs(prev => {
        const next = new Set(prev);
        next.delete(diff.filepath);
        return next;
      });

      // 5. Dismiss diff proposal and refresh workspace tree
      setDiffProposal(null);
      refreshTree();
    } catch (err) {
      console.error("Error applying diff:", err);
    }
  };

  // Batch Task Sheet acceptance - writes all files, creates dirs, refreshes tree, and opens created files
  const handleApplyTaskSheet = async (tasks) => {
    if (!username || !tasks || tasks.length === 0) return;
    try {
      await applyTaskSheet(username, tasks, activeFolder);
      const fileTasks = tasks.filter(t => t.type === 'file' && t.filepath);
      const newPaths = fileTasks.map(t => t.filepath);
      
      // Update memory tabBuffers for each applied file
      fileTasks.forEach(t => {
        const content = t.code ?? t.proposed ?? '';
        tabBuffers.current[t.filepath] = content;
      });

      // Open newly created files in tabs and select the first one
      if (newPaths.length > 0) {
        setOpenFiles(prev => {
          const set = new Set(prev);
          newPaths.forEach(p => set.add(p));
          return Array.from(set);
        });
        const firstFile = newPaths[0];
        setActiveFile(firstFile);
        setFileContent(tabBuffers.current[firstFile] || '');
      }

      setDiffProposal(null);
      refreshTree();
    } catch (err) {
      console.error("Error applying task sheet:", err);
    }
  };

  // Jump to specific line from Search
  const handleJumpToLine = (filepath, line) => {
    handleSelectFile(filepath);
    setTargetJumpLine({ line, timestamp: Date.now() });
  };

  // Floating Selection Prompt Trigger
  const handleAskAboutSelection = async ({ selectedText, customPrompt, codeContext, query, selectedCode }) => {
    setAiOpen(true);
    const code = selectedText || selectedCode;
    const userPrompt = customPrompt || query || "Explain this code snippet in simple, beginner-friendly terms.";
    const context = typeof codeContext === 'string' ? codeContext : (codeContext?.filepath ? `File: ${codeContext.filepath}, Lines: ${codeContext.startLine}-${codeContext.endLine}` : '');

    const nextMessages = [
      ...messages,
      {
        role: 'user',
        content: userPrompt,
        selectedCode: code,
        codeContext: context
      }
    ];
    setMessages(nextMessages);

    try {
      const res = await sendJarvisMessage(
        username,
        userPrompt,
        messages,
        activeFile,
        code,
        context
      );
      const reply = res?.response || res?.message || res?.content;
      if (reply) {
        const finalMessages = [...nextMessages, { role: 'assistant', content: reply }];
        setMessages(finalMessages);
        await saveChatHistory(username, activeFolder, finalMessages);
      }
      if (res && res.proposed_diff) {
        setDiffProposal(res.proposed_diff);
      }
    } catch (err) {
      const errorMsg = [...nextMessages, { role: 'assistant', content: `Error: ${err.message}` }];
      setMessages(errorMsg);
      await saveChatHistory(username, activeFolder, errorMsg);
    }
  };

  const handleRunActiveCode = async () => {
    let targetFile = activeFile;
    if (!targetFile && openFiles.length > 0) {
      targetFile = openFiles[0];
    }
    if (!targetFile) return;

    setBottomOpen(true);

    const contentToSave = tabBuffers.current[targetFile] ?? fileContent;
    if (username && targetFile && contentToSave) {
      try {
        await writeFile(username, targetFile, contentToSave);
      } catch (err) {}
    }

    const ext = targetFile.split('.').pop().toLowerCase();
    let cmd = `python3 "${targetFile}"`;
    if (['js', 'mjs', 'cjs'].includes(ext)) cmd = `node "${targetFile}"`;
    else if (['ts', 'tsx'].includes(ext)) cmd = `npx tsx "${targetFile}"`;
    else if (['rs'].includes(ext)) cmd = `cargo run`;
    else if (['sh', 'bash'].includes(ext)) cmd = `bash "${targetFile}"`;

    setRunCommandTrigger({ cmd, timestamp: Date.now() });
  };

  // Mobile Bottom Sheet Drag to Resize Helper
  const handleSheetTouchStart = (e, initialHeight, setHeight, closeFn) => {
    const startY = e.touches ? e.touches[0].clientY : e.clientY;
    const startVh = initialHeight;

    const onTouchMove = (ev) => {
      const currentY = ev.touches ? ev.touches[0].clientY : ev.clientY;
      const deltaY = startY - currentY;
      const deltaVh = (deltaY / window.innerHeight) * 100;
      const targetVh = Math.min(94, Math.max(20, startVh + deltaVh));
      setHeight(targetVh);
    };

    const onTouchEnd = (ev) => {
      const finalY = ev.changedTouches ? ev.changedTouches[0].clientY : ev.clientY;
      if (finalY - startY > 140) {
        closeFn();
      }
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('mousemove', onTouchMove);
      window.removeEventListener('mouseup', onTouchEnd);
    };

    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd);
    window.addEventListener('mousemove', onTouchMove);
    window.addEventListener('mouseup', onTouchEnd);
  };

  // Desktop Dragging handlers (optimized with requestAnimationFrame for 60fps low-CPU resizing)
  useEffect(() => {
    let currentSbWidth = sidebarWidth;
    let currentAiWidth = aiPanelWidth;
    let currentTermHeight = terminalHeight;
    let rafId = null;

    const handleMouseMove = (e) => {
      if (!isDraggingSidebar.current && !isDraggingAi.current && !isDraggingTerminal.current) return;

      if (rafId) cancelAnimationFrame(rafId);

      rafId = requestAnimationFrame(() => {
        if (isDraggingSidebar.current) {
          const newWidth = Math.max(150, Math.min(380, e.clientX - 36));
          currentSbWidth = newWidth;
          setSidebarWidth(newWidth);
        } else if (isDraggingAi.current) {
          const newWidth = Math.max(220, Math.min(500, window.innerWidth - e.clientX));
          currentAiWidth = newWidth;
          setAiPanelWidth(newWidth);
        } else if (isDraggingTerminal.current) {
          const newHeight = Math.max(120, Math.min(450, window.innerHeight - e.clientY));
          currentTermHeight = newHeight;
          setTerminalHeight(newHeight);
        }
      });
    };

    const handleMouseUp = () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (isDraggingSidebar.current) {
        localStorage.setItem("jarvis_sidebar_w", currentSbWidth.toString());
      }
      if (isDraggingAi.current) {
        localStorage.setItem("jarvis_ai_w", currentAiWidth.toString());
      }
      if (isDraggingTerminal.current) {
        localStorage.setItem("jarvis_term_h", currentTermHeight.toString());
      }
      isDraggingSidebar.current = false;
      isDraggingAi.current = false;
      isDraggingTerminal.current = false;
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const cmdKey = isMac ? e.metaKey : e.ctrlKey;

      if (cmdKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        e.stopPropagation();
        if (e.shiftKey) {
          handleSaveAllFiles();
        } else {
          handleSaveFile();
        }
      } else if (cmdKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        e.stopPropagation();
        if (e.shiftKey) {
          setSidebarOpen(true);
          setSidebarTab('search');
        } else {
          setFindWidgetOpen(true);
        }
      } else if (cmdKey && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setSidebarOpen(true);
        setSidebarTab('files');
      } else if (cmdKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setQuickOpen(prev => !prev);
      } else if (cmdKey && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        setFolderModalOpen(prev => !prev);
      } else if (cmdKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setSidebarOpen(prev => !prev);
      } else if (cmdKey && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setAiOpen(prev => !prev);
      } else if (cmdKey && e.key.toLowerCase() === 'w') {
        e.preventDefault();
        e.stopPropagation();
        if (activeFile) {
          handleCloseFile(activeFile);
        }
      } else if (cmdKey && (e.key === '`' || e.key === '~')) {
        e.preventDefault();
        setBottomOpen(prev => !prev);
      } else if (cmdKey && e.key === 'Enter') {
        e.preventDefault();
        handleRunActiveCode();
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [activeFile, fileContent, username, activeFolder, openFiles]);

  // Render Elegant Loading Screen on Page Refresh
  if (isInitialLoading) {
    return (
      <div className="w-screen h-[100dvh] flex flex-col items-center justify-center bg-background text-foreground select-none animate-in fade-in duration-300">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="relative flex items-center justify-center">
            <YrEmblem size={56} className="animate-pulse" />
            <div className="absolute inset-0 rounded-full bg-[hsl(var(--yr-accent)/0.25)] blur-xl animate-pulse" />
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <h2 className="yr-brand text-2xl font-bold text-foreground tracking-tight">
              y-ide<span style={{ color: 'hsl(var(--yr-accent))' }}>.</span>
            </h2>
            <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[hsl(var(--yr-accent))]" />
              <span>Initializing workspace & editor...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-screen h-[100dvh] flex flex-col overflow-hidden font-sans select-none bg-background text-foreground transition-colors relative">
      {/* Top Header Bar */}
      <TopBar
        username={username}
        activeFolder={activeFolder}
        onLogout={handleLogout}
        status={status}
        onRefreshStatus={refreshStatus}
        theme={theme}
        toggleTheme={toggleTheme}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        bottomOpen={bottomOpen}
        setBottomOpen={setBottomOpen}
        aiOpen={aiOpen}
        setAiOpen={setAiOpen}
        webPreviewOpen={webPreviewOpen}
        onToggleWebPreview={() => setWebPreviewOpen(prev => !prev)}
        onOpenSettings={() => setSettingsOpen(true)}
        onRunActiveCode={handleRunActiveCode}
        onOpenQuickFilePicker={() => setQuickOpen(true)}
        onOpenFolderPicker={() => setFolderModalOpen(true)}
        onOpenFileExplorerModal={() => setFileManagerModalOpen(true)}
        onOpenWorkspaceSearch={() => {
          setSidebarOpen(true);
          setSidebarTab('search');
        }}
        onTriggerFindInEditor={() => setFindWidgetOpen(true)}
        onNewFile={() => {
          setSidebarOpen(true);
          setSidebarTab('files');
        }}
        onNewFolder={() => {
          setSidebarOpen(true);
          setSidebarTab('files');
        }}
        onSaveFile={handleSaveFile}
        onSaveAllFiles={handleSaveAllFiles}
      />

      {/* Main Workbench Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative pb-13 md:pb-0">
        {/* Desktop Vertical Activity Bar */}
        <div className="hidden md:flex h-full">
          <ActivityBar
            sidebarOpen={sidebarOpen}
            setSidebarOpen={setSidebarOpen}
            sidebarTab={sidebarTab}
            setSidebarTab={setSidebarTab}
            onOpenFolderPicker={() => setFolderModalOpen(true)}
            onOpenQuickOpen={() => setQuickOpen(true)}
            bottomOpen={bottomOpen}
            setBottomOpen={setBottomOpen}
            aiOpen={aiOpen}
            setAiOpen={setAiOpen}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        </div>

        {/* Desktop Resizable Sidebar */}
        {!isMobile && sidebarOpen && (
          <>
            <div style={{ width: `${sidebarWidth}px` }} className="h-full border-r border-border/40 shrink-0">
              <Sidebar
                username={username}
                activeFolder={activeFolder}
                sidebarTab={sidebarTab}
                onOpenFolderPicker={() => setFolderModalOpen(true)}
                onResetToRoot={() => handleSelectFolder("")}
                fileTree={fileTree}
                activeFile={activeFile}
                onSelectFile={handleSelectFile}
                onCloseFile={handleCloseFile}
                onRefresh={refreshTree}
                onJumpToLine={handleJumpToLine}
                onClose={() => setSidebarOpen(false)}
                theme={theme}
              />
            </div>
            <div
              onMouseDown={() => { isDraggingSidebar.current = true; }}
              className="w-1 hover:w-1.5 cursor-col-resize hover:bg-[hsl(var(--yr-accent)/0.5)] transition-all shrink-0 z-30"
            />
          </>
        )}

        {/* Center: Monaco Editor Studio */}
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
          <EditorStudio
            activeFile={activeFile}
            openFiles={openFiles}
            dirtyTabs={dirtyTabs}
            onSelectFile={handleSelectFile}
            onCloseFile={handleCloseFile}
            onCloseOthers={handleCloseOthers}
            onCloseAll={handleCloseAll}
            fileContent={fileContent}
            setFileContent={handleEditorChange}
            onSaveFile={handleSaveFile}
            onSaveAllFiles={handleSaveAllFiles}
            diffProposal={diffProposal}
            onAcceptDiff={handleAcceptDiff}
            onRejectDiff={() => setDiffProposal(null)}
            onOpenSidebar={() => {
              setSidebarOpen(true);
              setSidebarTab('files');
            }}
            onCursorPositionChange={setCursorPosition}
            cursorPosition={cursorPosition}
            findWidgetOpen={findWidgetOpen}
            setFindWidgetOpen={setFindWidgetOpen}
            targetJumpLine={targetJumpLine}
            onAskAboutSelection={handleAskAboutSelection}
            theme={theme}
          />

          {/* Desktop Bottom Terminal Split Pane - Kept mounted to preserve WSL2 ConPTY session */}
          {!isMobile && (
            <div style={{ display: bottomOpen ? 'flex' : 'none', flexDirection: 'column' }} className="shrink-0">
              <div
                onMouseDown={() => { isDraggingTerminal.current = true; }}
                className="h-1 hover:h-1.5 cursor-row-resize hover:bg-[hsl(var(--yr-accent)/0.5)] transition-all shrink-0 z-30"
              />
              <div style={{ height: `${terminalHeight}px` }} className="border-t border-border/40 shrink-0">
                <Suspense fallback={<div className="h-full flex items-center justify-center text-xs text-muted-foreground font-mono">Loading Terminal...</div>}>
                  <TerminalPanel
                    username={username}
                    theme={theme}
                    agentLogs={agentLogs}
                    liveServerInfo={liveServerInfo}
                    runCommandTrigger={runCommandTrigger}
                    onClose={() => setBottomOpen(false)}
                    isVisible={bottomOpen}
                  />
                </Suspense>
              </div>
            </div>
          )}
        </div>

        {/* Desktop Live Web Preview Split Column */}
        {!isMobile && webPreviewOpen && (
          <div className="w-[45%] h-full flex flex-col border-l border-border/40 shrink-0 z-20">
            <Suspense fallback={<div className="h-full flex items-center justify-center text-xs text-muted-foreground font-mono">Loading Web Preview...</div>}>
              <WebPreview
                username={username}
                activeFolder={activeFolder}
                activeFile={activeFile}
                liveServerInfo={liveServerInfo}
                onClose={() => setWebPreviewOpen(false)}
                onOpenTerminal={() => setBottomOpen(true)}
                theme={theme}
              />
            </Suspense>
          </div>
        )}

        {/* Desktop Resizable Right Column: Y-AI Assistant */}
        {!isMobile && aiOpen && (
          <>
            <div
              onMouseDown={() => { isDraggingAi.current = true; }}
              className="w-1 hover:w-1.5 cursor-col-resize hover:bg-[hsl(var(--yr-accent)/0.5)] transition-all shrink-0 z-30"
            />
            <div style={{ width: `${aiPanelWidth}px` }} className="h-full flex flex-col border-l border-border/40 overflow-hidden shrink-0">
              <Suspense fallback={<div className="h-full flex items-center justify-center text-xs text-muted-foreground font-mono">Loading Y-AI...</div>}>
                <AIChatStudio
                  username={username}
                  activeFolder={activeFolder}
                  activeFile={activeFile}
                  messages={messages}
                  setMessages={setMessages}
                  agentLogs={agentLogs}
                  diffProposal={diffProposal}
                  onTriggerDiff={(diff) => setDiffProposal(diff)}
                  onAcceptDiff={handleAcceptDiff}
                  onRejectDiff={() => setDiffProposal(null)}
                  onApplyTaskSheet={handleApplyTaskSheet}
                  onRefreshTree={refreshTree}
                  onClose={() => setAiOpen(false)}
                  onOpenSettings={() => setSettingsOpen(true)}
                  theme={theme}
                />
              </Suspense>
            </div>
          </>
        )}
      </div>

      {/* MOBILE DRAWER 1: Sliding Sidebar (Files / Search) */}
      {isMobile && sidebarOpen && (
        <>
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs transition-opacity duration-200 animate-in fade-in"
          />
          <div className="fixed inset-y-0 left-0 z-50 w-[84vw] max-w-[320px] bg-background border-r border-border/50 shadow-2xl flex flex-col transform-gpu will-change-transform transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] animate-in slide-in-from-left">
            <Sidebar
              username={username}
              activeFolder={activeFolder}
              sidebarTab={sidebarTab}
              onOpenFolderPicker={() => {
                setFolderModalOpen(true);
                setSidebarOpen(false);
              }}
              onResetToRoot={() => {
                handleSelectFolder("");
                setSidebarOpen(false);
              }}
              fileTree={fileTree}
              activeFile={activeFile}
              onSelectFile={handleSelectFile}
              onCloseFile={handleCloseFile}
              onRefresh={refreshTree}
              onJumpToLine={(f, l) => {
                handleJumpToLine(f, l);
                setSidebarOpen(false);
              }}
              onClose={() => setSidebarOpen(false)}
              theme={theme}
            />
          </div>
        </>
      )}

      {/* MOBILE DRAWER 2: Sliding Y-AI Sheet with Drag-to-Resize Handle */}
      {isMobile && aiOpen && (
        <>
          <div
            onClick={() => setAiOpen(false)}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs transition-opacity duration-200 animate-in fade-in"
          />
          <div 
            style={{ height: `${mobileAiHeight}dvh` }}
            className="fixed inset-x-0 bottom-13 z-50 bg-background rounded-t-2xl border-t border-border/60 shadow-2xl flex flex-col transform-gpu will-change-transform transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] animate-in slide-in-from-bottom overflow-hidden"
          >
            {/* Interactive Drag Handle Bar */}
            <div 
              onTouchStart={(e) => handleSheetTouchStart(e, mobileAiHeight, setMobileAiHeight, () => setAiOpen(false))}
              onMouseDown={(e) => handleSheetTouchStart(e, mobileAiHeight, setMobileAiHeight, () => setAiOpen(false))}
              className="w-full py-2 flex items-center justify-center cursor-grab active:cursor-grabbing shrink-0 bg-[hsl(var(--yr-sidebar))]/60 border-b border-border/30"
            >
              <div className="w-12 h-1.5 bg-muted-foreground/40 hover:bg-[hsl(var(--yr-accent))] rounded-full transition-colors" />
            </div>

            <div className="flex-1 min-h-0 flex flex-col">
              <Suspense fallback={<div className="h-full flex items-center justify-center text-xs text-muted-foreground font-mono">Loading Y-AI...</div>}>
                <AIChatStudio
                  username={username}
                  activeFolder={activeFolder}
                  activeFile={activeFile}
                  messages={messages}
                  setMessages={setMessages}
                  agentLogs={agentLogs}
                  diffProposal={diffProposal}
                  onTriggerDiff={(diff) => setDiffProposal(diff)}
                  onAcceptDiff={handleAcceptDiff}
                  onRejectDiff={() => setDiffProposal(null)}
                  onApplyTaskSheet={handleApplyTaskSheet}
                  onRefreshTree={refreshTree}
                  onClose={() => setAiOpen(false)}
                  onOpenSettings={() => setSettingsOpen(true)}
                  theme={theme}
                />
              </Suspense>
            </div>
          </div>
        </>
      )}

      {/* MOBILE DRAWER: Sliding Web Preview Sheet */}
      {isMobile && webPreviewOpen && (
        <div className="fixed inset-0 z-50 bg-background flex flex-col">
          <Suspense fallback={<div className="h-full flex items-center justify-center text-xs text-muted-foreground font-mono">Loading Web Preview...</div>}>
            <WebPreview
              username={username}
              activeFolder={activeFolder}
              activeFile={activeFile}
              liveServerInfo={liveServerInfo}
              onClose={() => setWebPreviewOpen(false)}
              onOpenTerminal={() => {
                setWebPreviewOpen(false);
                setBottomOpen(true);
              }}
              theme={theme}
            />
          </Suspense>
        </div>
      )}

      {/* MOBILE DRAWER 3: Sliding Terminal Sheet with Drag-to-Resize Handle */}
      {isMobile && bottomOpen && (
        <>
          <div
            onClick={() => setBottomOpen(false)}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs transition-opacity duration-200 animate-in fade-in"
          />
          <div 
            style={{ height: `${mobileTermHeight}dvh` }}
            className="fixed inset-x-0 bottom-13 z-50 bg-background rounded-t-2xl border-t border-border/60 shadow-2xl flex flex-col transform-gpu will-change-transform transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] animate-in slide-in-from-bottom overflow-hidden"
          >
            {/* Interactive Drag Handle Bar */}
            <div 
              onTouchStart={(e) => handleSheetTouchStart(e, mobileTermHeight, setMobileTermHeight, () => setBottomOpen(false))}
              onMouseDown={(e) => handleSheetTouchStart(e, mobileTermHeight, setMobileTermHeight, () => setBottomOpen(false))}
              className="w-full py-2 flex items-center justify-center cursor-grab active:cursor-grabbing shrink-0 bg-[hsl(var(--yr-sidebar))]/60 border-b border-border/30"
            >
              <div className="w-12 h-1.5 bg-muted-foreground/40 hover:bg-[hsl(var(--yr-accent))] rounded-full transition-colors" />
            </div>

            <div className="flex-1 min-h-0 flex flex-col">
              <Suspense fallback={<div className="h-full flex items-center justify-center text-xs text-muted-foreground font-mono">Loading Terminal...</div>}>
                <TerminalPanel
                  username={username}
                  theme={theme}
                  agentLogs={agentLogs}
                  liveServerInfo={liveServerInfo}
                  runCommandTrigger={runCommandTrigger}
                  onClose={() => setBottomOpen(false)}
                  isVisible={bottomOpen}
                />
              </Suspense>
            </div>
          </div>
        </>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <MobileNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        sidebarTab={sidebarTab}
        setSidebarTab={setSidebarTab}
        bottomOpen={bottomOpen}
        setBottomOpen={setBottomOpen}
        aiOpen={aiOpen}
        setAiOpen={setAiOpen}
        onRunActiveCode={handleRunActiveCode}
        onOpenFolderPicker={() => setFolderModalOpen(true)}
      />

      {/* Conditional Lazy-Loaded Modals */}
      {settingsOpen && (
        <Suspense fallback={null}>
          <SettingsModal
            isOpen={settingsOpen}
            onClose={() => setSettingsOpen(false)}
            username={username}
            onSettingsSaved={() => {
              refreshTree();
            }}
          />
        </Suspense>
      )}

      {quickOpen && (
        <Suspense fallback={null}>
          <QuickOpenModal
            isOpen={quickOpen}
            onClose={() => setQuickOpen(false)}
            fileTree={fileTree}
            onSelectFile={handleSelectFile}
          />
        </Suspense>
      )}

      {folderModalOpen && (
        <Suspense fallback={null}>
          <FolderProjectPickerModal
            isOpen={folderModalOpen}
            onClose={() => setFolderModalOpen(false)}
            username={username}
            currentFolder={activeFolder}
            onSelectFolder={handleSelectFolder}
          />
        </Suspense>
      )}

      {fileManagerModalOpen && (
        <Suspense fallback={null}>
          <WorkspaceFileManagerModal
            isOpen={fileManagerModalOpen}
            onClose={() => setFileManagerModalOpen(false)}
            username={username}
            onSelectFile={handleSelectFile}
            onRefreshParent={refreshTree}
          />
        </Suspense>
      )}

      {!username && (
        <Suspense fallback={null}>
          <AuthModal onSuccess={(uname) => setUsername(uname)} />
        </Suspense>
      )}
    </div>
  );
}

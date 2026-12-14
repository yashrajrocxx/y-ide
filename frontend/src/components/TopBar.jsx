import React, { useState, useEffect } from 'react';
import {
  Play,
  Sun,
  Moon,
  FolderOpen,
  Bot,
  FilePlus,
  FolderPlus,
  Search,
  FolderTree,
  FolderCog,
  Menu,
  X,
  Maximize2,
  Minimize2,
  User,
  LogOut,
  LogIn,
  Settings,
  Globe
} from 'lucide-react';
import { YrWordmark } from './Brand';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut
} from './ui/dropdown-menu';
import { Tooltip } from './ui/tooltip';

export default function TopBar({
  username,
  activeFolder,
  onLogout,
  status,
  onRefreshStatus,
  theme,
  toggleTheme,
  sidebarOpen,
  setSidebarOpen,
  bottomOpen,
  setBottomOpen,
  aiOpen,
  setAiOpen,
  webPreviewOpen,
  onToggleWebPreview,
  onOpenSettings,
  onRunActiveCode,
  onOpenQuickFilePicker,
  onOpenFolderPicker,
  onOpenFileExplorerModal,
  onOpenWorkspaceSearch,
  onTriggerFindInEditor,
  onNewFile,
  onNewFolder,
  onSaveFile,
  onSaveAllFiles
}) {
  const isDark = theme === 'dark';
  const displayFolder = activeFolder ? `${username} / ${activeFolder}` : username;

  // Fullscreen state & native browser event listeners
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(
        !!(document.fullscreenElement ||
           document.webkitFullscreenElement ||
           document.mozFullScreenElement ||
           document.msFullscreenElement)
      );
    };

    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    document.addEventListener('mozfullscreenchange', handleFsChange);
    document.addEventListener('MSFullscreenChange', handleFsChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
      document.removeEventListener('mozfullscreenchange', handleFsChange);
      document.removeEventListener('MSFullscreenChange', handleFsChange);
    };
  }, []);

  const toggleFullscreen = () => {
    try {
      if (!isFullscreen) {
        const el = document.documentElement;
        if (el.requestFullscreen) {
          el.requestFullscreen();
        } else if (el.webkitRequestFullscreen) {
          el.webkitRequestFullscreen();
        } else if (el.mozRequestFullScreen) {
          el.mozRequestFullScreen();
        } else if (el.msRequestFullscreen) {
          el.msRequestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        } else if (document.mozCancelFullScreen) {
          document.mozCancelFullScreen();
        } else if (document.msExitFullscreen) {
          document.msExitFullscreen();
        }
      }
    } catch (e) {
      console.warn("Fullscreen toggle error:", e);
    }
  };

  return (
    <header className="h-10 bg-background/90 backdrop-blur-md border-b border-border/40 flex items-center justify-between px-2.5 md:px-3 font-sans select-none shrink-0 z-40 relative transition-colors">
      {/* 1. Left Section: Hamburger Menu (Mobile & Tablets) + Brand + Desktop Menubar */}
      <div className="flex items-center space-x-1.5 md:space-x-2 shrink-0">
        {/* Mobile IDE Menubar Dropdown Trigger */}
        <div className="md:hidden">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground active:scale-90 transition-all cursor-pointer"
                title="IDE Menu"
              >
                <Menu className="w-4 h-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64 max-h-[80vh] overflow-y-auto text-xs bg-[hsl(var(--yr-surface))] border-border/50 shadow-xl p-1.5 space-y-1">
              {/* Account Section */}
              <div className="px-2 py-0.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Account</div>
              <div className="px-2 py-1.5 flex items-center justify-between text-xs bg-muted/40 rounded-lg">
                <div className="flex items-center gap-1.5 min-w-0">
                  <User className="w-3.5 h-3.5 text-[hsl(var(--yr-accent))] shrink-0" />
                  <span className="font-semibold text-foreground truncate">@{username}</span>
                </div>
              </div>
              <DropdownMenuItem onClick={onLogout} className="gap-2 cursor-pointer text-destructive focus:text-destructive font-medium">
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out / Switch Account</span>
              </DropdownMenuItem>

              <DropdownMenuSeparator className="bg-border/30" />

              {/* File Section */}
              <div className="px-2 py-0.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">File</div>
              <DropdownMenuItem onClick={onNewFile} className="gap-2 cursor-pointer">
                <FilePlus className="w-3.5 h-3.5 text-muted-foreground" />
                <span>New File</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onNewFolder} className="gap-2 cursor-pointer">
                <FolderPlus className="w-3.5 h-3.5 text-muted-foreground" />
                <span>New Folder</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onOpenQuickFilePicker} className="gap-2 cursor-pointer font-medium text-[hsl(var(--yr-accent))]">
                <Search className="w-3.5 h-3.5" />
                <span>Quick Open File...</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onOpenFolderPicker} className="gap-2 cursor-pointer">
                <FolderTree className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Open Project / Folder...</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onOpenFileExplorerModal} className="gap-2 cursor-pointer">
                <FolderCog className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Workspace File Manager</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onSaveFile} className="gap-2 cursor-pointer">
                <span>Save File</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onSaveAllFiles} className="gap-2 cursor-pointer">
                <span>Save All Files</span>
              </DropdownMenuItem>

              <DropdownMenuSeparator className="bg-border/30" />

              {/* Edit Section */}
              <div className="px-2 py-0.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Edit</div>
              <DropdownMenuItem onClick={onTriggerFindInEditor} className="gap-2 cursor-pointer font-medium">
                <Search className="w-3.5 h-3.5 text-[hsl(var(--yr-accent))]" />
                <span>Find in Editor</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onOpenWorkspaceSearch} className="gap-2 cursor-pointer">
                <Search className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Find in Files</span>
              </DropdownMenuItem>

              <DropdownMenuSeparator className="bg-border/30" />

              {/* View Section */}
              <div className="px-2 py-0.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">View</div>
              <DropdownMenuItem onClick={() => setSidebarOpen(prev => !prev)} className="gap-2 cursor-pointer">
                <FolderOpen className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{sidebarOpen ? 'Hide Files Drawer' : 'Show Files Drawer'}</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setBottomOpen(prev => !prev)} className="gap-2 cursor-pointer">
                <span className="w-3.5 h-3.5 font-mono text-[11px] text-muted-foreground">$_</span>
                <span>{bottomOpen ? 'Hide Terminal' : 'Show Terminal'}</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setAiOpen(prev => !prev)} className="gap-2 cursor-pointer">
                <Bot className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{aiOpen ? 'Hide AI Assistant' : 'Show AI Assistant'}</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={toggleTheme} className="gap-2 cursor-pointer">
                {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span>Toggle {isDark ? 'Light' : 'Dark'} Mode</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={toggleFullscreen} className="gap-2 cursor-pointer">
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                <span>{isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}</span>
              </DropdownMenuItem>

              <DropdownMenuSeparator className="bg-border/30" />

              {/* Run Section */}
              <div className="px-2 py-0.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Run</div>
              <DropdownMenuItem onClick={onRunActiveCode} className="gap-2 cursor-pointer font-semibold text-[hsl(var(--yr-accent))]">
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Run Active File</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setBottomOpen(true)} className="gap-2 cursor-pointer">
                <span className="w-3.5 h-3.5 font-mono text-[11px] text-muted-foreground">$_</span>
                <span>Open Terminal</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <YrWordmark />

        <div className="hidden md:block h-3.5 w-px bg-border/30 mx-1" />

        {/* Desktop IDE Menubar - Hidden on Mobile */}
        <div className="hidden md:flex items-center space-x-0.5 text-xs">
          {/* File Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="h-6 px-2 rounded-md hover:bg-muted/70 text-foreground/80 hover:text-foreground text-[12px] font-normal transition-colors cursor-pointer inline-flex items-center">
                File
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56 text-xs bg-[hsl(var(--yr-surface))] border-border/50 shadow-md">
              <DropdownMenuItem onClick={onNewFile} className="gap-2 cursor-pointer">
                <FilePlus className="w-3.5 h-3.5 text-muted-foreground" />
                <span>New File</span>
                <DropdownMenuShortcut>⌘N</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onNewFolder} className="gap-2 cursor-pointer">
                <FolderPlus className="w-3.5 h-3.5 text-muted-foreground" />
                <span>New Folder</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-border/30" />
              <DropdownMenuItem onClick={onOpenQuickFilePicker} className="gap-2 cursor-pointer font-medium">
                <Search className="w-3.5 h-3.5 text-[hsl(var(--yr-accent))]" />
                <span>Quick Open File...</span>
                <DropdownMenuShortcut>⌘P</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onOpenFolderPicker} className="gap-2 cursor-pointer">
                <FolderTree className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Open Folder / Project...</span>
                <DropdownMenuShortcut>⌘O</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onOpenFileExplorerModal} className="gap-2 cursor-pointer">
                <FolderCog className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Workspace File Manager</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-border/30" />
              <DropdownMenuItem onClick={onSaveFile} className="gap-2 cursor-pointer font-medium">
                <span>Save</span>
                <DropdownMenuShortcut>⌘S</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onSaveAllFiles} className="gap-2 cursor-pointer">
                <span>Save All</span>
                <DropdownMenuShortcut>⌘⇧S</DropdownMenuShortcut>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Edit Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="h-6 px-2 rounded-md hover:bg-muted/70 text-foreground/80 hover:text-foreground text-[12px] font-normal transition-colors cursor-pointer inline-flex items-center">
                Edit
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52 text-xs bg-[hsl(var(--yr-surface))] border-border/50 shadow-md">
              <DropdownMenuItem onClick={onTriggerFindInEditor} className="gap-2 cursor-pointer font-medium">
                <Search className="w-3.5 h-3.5 text-[hsl(var(--yr-accent))]" />
                <span>Find</span>
                <DropdownMenuShortcut>⌘F</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onOpenWorkspaceSearch} className="gap-2 cursor-pointer font-medium">
                <Search className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Find in Files</span>
                <DropdownMenuShortcut>⌘⇧F</DropdownMenuShortcut>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* View Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="h-6 px-2 rounded-md hover:bg-muted/70 text-foreground/80 hover:text-foreground text-[12px] font-normal transition-colors cursor-pointer inline-flex items-center">
                View
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52 text-xs bg-[hsl(var(--yr-surface))] border-border/50 shadow-md">
              <DropdownMenuItem onClick={() => setSidebarOpen(!sidebarOpen)} className="gap-2 cursor-pointer">
                <FolderOpen className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{sidebarOpen ? 'Hide Files' : 'Show Files'}</span>
                <DropdownMenuShortcut>⌘B</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onOpenWorkspaceSearch} className="gap-2 cursor-pointer">
                <Search className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Open Search</span>
                <DropdownMenuShortcut>⌘⇧F</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setBottomOpen(!bottomOpen)} className="gap-2 cursor-pointer">
                <span className="w-3.5 h-3.5 font-mono text-[11px] text-muted-foreground">$_</span>
                <span>{bottomOpen ? 'Hide Terminal' : 'Show Terminal'}</span>
                <DropdownMenuShortcut>⌘~</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setAiOpen(!aiOpen)} className="gap-2 cursor-pointer">
                <Bot className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{aiOpen ? 'Hide AI Assistant' : 'Show AI Assistant'}</span>
                <DropdownMenuShortcut>⌘J</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-border/30" />
              <DropdownMenuItem onClick={toggleTheme} className="gap-2 cursor-pointer">
                {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span>Toggle {isDark ? 'Light' : 'Dark'} Mode</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Run Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="h-6 px-2 rounded-md hover:bg-muted/70 text-foreground/80 hover:text-foreground text-[12px] font-normal transition-colors cursor-pointer inline-flex items-center">
                Run
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52 text-xs bg-[hsl(var(--yr-surface))] border-border/50 shadow-md">
              <DropdownMenuItem onClick={onRunActiveCode} className="gap-2 cursor-pointer font-medium">
                <Play className="w-3.5 h-3.5 text-[hsl(var(--yr-accent))]" />
                <span>Run Active File</span>
                <DropdownMenuShortcut>⌘↵</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setBottomOpen(true)} className="gap-2 cursor-pointer">
                <span className="w-3.5 h-3.5 font-mono text-[11px] text-muted-foreground">$_</span>
                <span>Open Terminal</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* 2. Center Section: Desktop Search Pill or Mobile Project Badge */}
      <div className="flex items-center justify-center min-w-0 max-w-[55%] md:max-w-none md:absolute md:left-1/2 md:-translate-x-1/2">
        <button
          onClick={onOpenQuickFilePicker}
          title="Quick Open File (Ctrl+P / ⌘P)"
          className="h-7 px-2.5 md:px-3 md:w-80 rounded-lg bg-muted/40 hover:bg-muted/70 border border-border/40 hover:border-border/70 text-xs text-muted-foreground hover:text-foreground flex items-center justify-between transition-all cursor-pointer shadow-2xs group max-w-full backdrop-blur-xs"
        >
          <div className="flex items-center gap-1.5 md:gap-2 min-w-0">
            <Search className="w-3.5 h-3.5 text-[hsl(var(--yr-accent))] shrink-0" />
            <span className="truncate text-[11px] md:text-[11.5px] font-medium text-foreground/90 group-hover:text-foreground">
              {displayFolder}
            </span>
          </div>
          <kbd className="hidden md:inline-block text-[9px] font-mono px-1.5 py-0.2 rounded bg-background/80 border border-border/50 text-muted-foreground shrink-0 shadow-2xs ml-2">
            ⌘P
          </kbd>
        </button>
      </div>

      {/* 3. Right Section: User Account + Desktop Run CTA + Fullscreen + Theme Switcher */}
      <div className="flex items-center space-x-1 md:space-x-1.5 shrink-0">
        {/* User Account Menu (Desktop) */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="h-6 px-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              title={`Account (@${username})`}
            >
              <User className="w-3.5 h-3.5 text-[hsl(var(--yr-accent))]" />
              <span className="hidden sm:inline text-[11px] font-mono font-medium">@{username}</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52 text-xs bg-[hsl(var(--yr-surface))] border-border/50 shadow-xl p-1">
            <div className="px-2 py-1.5 text-muted-foreground font-mono text-[11px] border-b border-border/30 mb-1">
              Signed in as <span className="font-bold text-foreground">@{username}</span>
            </div>
            <DropdownMenuItem onClick={onOpenSettings} className="gap-2 cursor-pointer font-medium">
              <Settings className="w-3.5 h-3.5 text-[hsl(var(--yr-accent))]" />
              <span>Settings & AI Keys</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onLogout} className="gap-2 cursor-pointer text-destructive focus:text-destructive font-medium">
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out / Switch User</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="hidden sm:block h-3 w-px bg-border/30 mx-0.5" />

        {/* Web Preview CTA (React / HTML / Live Server) */}
        {onToggleWebPreview && (
          <button
            onClick={onToggleWebPreview}
            title="Toggle In-IDE Live Web Preview (React, HTML, Dev Servers)"
            className={`h-6 px-2.5 rounded-full text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer shadow-2xs border ${
              webPreviewOpen
                ? 'bg-[hsl(var(--yr-accent))] text-white border-transparent'
                : 'bg-muted/70 hover:bg-muted text-foreground/90 border-border/40'
            }`}
          >
            <Globe className="w-3 h-3 text-sky-400" />
            <span className="hidden sm:inline">Preview</span>
          </button>
        )}

        {/* Run Project CTA - Desktop Only */}
        <button
          onClick={onRunActiveCode}
          title="Run Active File (Ctrl+Enter)"
          className="hidden md:flex h-6 px-2.5 rounded-full bg-[hsl(var(--yr-accent))] hover:brightness-105 active:scale-95 text-white text-xs font-semibold items-center gap-1 transition-all shadow-2xs cursor-pointer"
        >
          <Play className="w-3 h-3 fill-current" />
          <span>Run</span>
          <span className="text-[9px] opacity-80 font-mono">⌘↵</span>
        </button>

        <div className="hidden md:block h-3 w-px bg-border/30 mx-0.5 md:mx-1" />

        {/* Fullscreen Toggle (Available on Mobile, Tablet & Desktop) */}
        <Tooltip content={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}>
          <button
            onClick={toggleFullscreen}
            className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground active:scale-90 transition-all cursor-pointer"
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 text-[hsl(var(--yr-accent))]" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </Tooltip>

        {/* Theme Toggle */}
        <Tooltip content={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}>
          <button
            onClick={toggleTheme}
            className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground active:scale-90 transition-all cursor-pointer"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </Tooltip>
      </div>
    </header>
  );
}

import React from 'react';
import {
  Files,
  Search,
  Terminal,
  Bot,
  Play
} from 'lucide-react';

export default function MobileNav({
  sidebarOpen,
  setSidebarOpen,
  sidebarTab,
  setSidebarTab,
  bottomOpen,
  setBottomOpen,
  aiOpen,
  setAiOpen,
  onRunActiveCode
}) {
  const isFilesActive = sidebarOpen && sidebarTab === 'files';
  const isSearchActive = sidebarOpen && sidebarTab === 'search';

  const handleFilesToggle = () => {
    if (isFilesActive) {
      setSidebarOpen(false);
    } else {
      setSidebarOpen(true);
      setSidebarTab('files');
      setAiOpen(false);
      setBottomOpen(false);
    }
  };

  const handleSearchToggle = () => {
    if (isSearchActive) {
      setSidebarOpen(false);
    } else {
      setSidebarOpen(true);
      setSidebarTab('search');
      setAiOpen(false);
      setBottomOpen(false);
    }
  };

  const handleTerminalToggle = () => {
    setBottomOpen(prev => !prev);
    if (!bottomOpen) {
      setSidebarOpen(false);
      setAiOpen(false);
    }
  };

  const handleAiToggle = () => {
    setAiOpen(prev => !prev);
    if (!aiOpen) {
      setSidebarOpen(false);
      setBottomOpen(false);
    }
  };

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 h-13 bg-background/85 backdrop-blur-xl border-t border-border/40 flex items-center justify-around px-2 pb-[env(safe-area-inset-bottom)] select-none transition-colors">
      {/* 1. Files */}
      <button
        onClick={handleFilesToggle}
        className={`flex flex-col items-center justify-center flex-1 h-full py-1 text-[10px] font-medium transition-all active:scale-90 ${
          isFilesActive
            ? 'text-[hsl(var(--yr-accent))] font-semibold'
            : 'text-muted-foreground/80 hover:text-foreground'
        }`}
      >
        <div className="relative">
          <Files className="w-4 h-4 mb-0.5" />
          {isFilesActive && (
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[hsl(var(--yr-accent))]" />
          )}
        </div>
        <span className="mt-0.5">Files</span>
      </button>

      {/* 2. Search */}
      <button
        onClick={handleSearchToggle}
        className={`flex flex-col items-center justify-center flex-1 h-full py-1 text-[10px] font-medium transition-all active:scale-90 ${
          isSearchActive
            ? 'text-[hsl(var(--yr-accent))] font-semibold'
            : 'text-muted-foreground/80 hover:text-foreground'
        }`}
      >
        <div className="relative">
          <Search className="w-4 h-4 mb-0.5" />
          {isSearchActive && (
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[hsl(var(--yr-accent))]" />
          )}
        </div>
        <span className="mt-0.5">Search</span>
      </button>

      {/* 3. Run CTA (Elevated Luxury Pill-Shaped Button) */}
      <div className="flex items-center justify-center shrink-0 px-2">
        <button
          onClick={onRunActiveCode}
          className="flex items-center justify-center gap-1.5 h-8 px-4 rounded-full bg-gradient-to-tr from-[hsl(var(--yr-accent))] to-[hsl(17_75%_65%)] active:scale-95 text-white font-semibold text-xs shadow-md shadow-[hsl(var(--yr-accent)/0.35)] cursor-pointer transition-transform select-none"
          title="Run Active File"
        >
          <Play className="w-3.5 h-3.5 fill-current text-white" />
          <span className="font-semibold tracking-wide">Run</span>
        </button>
      </div>

      {/* 4. Terminal */}
      <button
        onClick={handleTerminalToggle}
        className={`flex flex-col items-center justify-center flex-1 h-full py-1 text-[10px] font-medium transition-all active:scale-90 ${
          bottomOpen
            ? 'text-[hsl(var(--yr-accent))] font-semibold'
            : 'text-muted-foreground/80 hover:text-foreground'
        }`}
      >
        <div className="relative">
          <Terminal className="w-4 h-4 mb-0.5" />
          {bottomOpen && (
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[hsl(var(--yr-accent))]" />
          )}
        </div>
        <span className="mt-0.5">Terminal</span>
      </button>

      {/* 5. Y-AI */}
      <button
        onClick={handleAiToggle}
        className={`flex flex-col items-center justify-center flex-1 h-full py-1 text-[10px] font-medium transition-all active:scale-90 ${
          aiOpen
            ? 'text-[hsl(var(--yr-accent))] font-semibold'
            : 'text-muted-foreground/80 hover:text-foreground'
        }`}
      >
        <div className="relative">
          <Bot className="w-4 h-4 mb-0.5" />
          {aiOpen && (
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[hsl(var(--yr-accent))]" />
          )}
        </div>
        <span className="mt-0.5">Y-AI</span>
      </button>
    </nav>
  );
}

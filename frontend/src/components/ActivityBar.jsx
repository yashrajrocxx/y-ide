import React from 'react';
import {
  Files,
  Search,
  Terminal,
  Bot,
  Settings
} from 'lucide-react';
import { Tooltip } from './ui/tooltip';

export default function ActivityBar({
  sidebarOpen,
  setSidebarOpen,
  sidebarTab,
  setSidebarTab,
  bottomOpen,
  setBottomOpen,
  aiOpen,
  setAiOpen,
  onOpenSettings
}) {
  const handleTabClick = (tabKey) => {
    if (sidebarOpen && sidebarTab === tabKey) {
      setSidebarOpen(false);
    } else {
      setSidebarOpen(true);
      setSidebarTab(tabKey);
    }
  };

  return (
    <aside className="w-9 h-full bg-[hsl(var(--yr-sidebar))] border-r border-border/40 flex flex-col justify-between items-center py-2 shrink-0 select-none z-30 transition-colors">
      {/* Top Primary Tabs (Explorer & Search) */}
      <div className="flex flex-col items-center space-y-1 w-full">
        {/* 1. Files / Explorer */}
        <Tooltip content="Explorer (Ctrl+Shift+E / Ctrl+B)" side="right">
          <button
            onClick={() => handleTabClick('files')}
            className={`w-7 h-7 rounded-md flex items-center justify-center relative transition-colors cursor-pointer ${
              sidebarOpen && sidebarTab === 'files'
                ? 'bg-muted text-foreground font-semibold shadow-2xs'
                : 'text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--yr-hover))]'
            }`}
          >
            {sidebarOpen && sidebarTab === 'files' && (
              <span className="absolute -left-1 top-1.5 bottom-1.5 w-0.5 rounded-r bg-[hsl(var(--yr-accent))]" />
            )}
            <Files className="w-3.5 h-3.5" />
          </button>
        </Tooltip>

        {/* 2. Workspace Search */}
        <Tooltip content="Search Workspace (Ctrl+Shift+F)" side="right">
          <button
            onClick={() => handleTabClick('search')}
            className={`w-7 h-7 rounded-md flex items-center justify-center relative transition-colors cursor-pointer ${
              sidebarOpen && sidebarTab === 'search'
                ? 'bg-muted text-foreground font-semibold shadow-2xs'
                : 'text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--yr-hover))]'
            }`}
          >
            {sidebarOpen && sidebarTab === 'search' && (
              <span className="absolute -left-1 top-1.5 bottom-1.5 w-0.5 rounded-r bg-[hsl(var(--yr-accent))]" />
            )}
            <Search className="w-3.5 h-3.5" />
          </button>
        </Tooltip>
      </div>

      {/* Bottom Layout Drawers (Terminal & AI Assistant) */}
      <div className="flex flex-col items-center space-y-1 w-full">
        {/* Terminal Toggle */}
        <Tooltip content="Toggle Terminal (Ctrl+~)" side="right">
          <button
            onClick={() => setBottomOpen(!bottomOpen)}
            className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
              bottomOpen
                ? 'bg-muted text-foreground font-semibold shadow-2xs'
                : 'text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--yr-hover))]'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
          </button>
        </Tooltip>

        {/* AI Assistant Toggle (Using clean Bot icon) */}
        <Tooltip content="Toggle Y-AI Assistant (Ctrl+J)" side="right">
          <button
            onClick={() => setAiOpen(!aiOpen)}
            className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
              aiOpen
                ? 'bg-muted text-foreground font-semibold shadow-2xs'
                : 'text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--yr-hover))]'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
          </button>
        </Tooltip>

        {/* Settings Toggle */}
        <Tooltip content="Settings & AI Keys" side="right">
          <button
            onClick={onOpenSettings}
            className="w-7 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--yr-hover))]"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </Tooltip>
      </div>
    </aside>
  );
}

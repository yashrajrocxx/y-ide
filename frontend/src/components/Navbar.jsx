import React, { useState } from 'react';
import {
  Menu,
  ChevronLeft,
  ChevronRight,
  Search,
  PanelLeft,
  PanelBottom,
  PanelRight,
  Sun,
  Moon,
  Sparkles,
  LogOut
} from 'lucide-react';
import { Tooltip } from './ui/tooltip';

export default function Navbar({
  username,
  onLogout,
  status,
  onRefreshStatus,
  theme,
  toggleTheme,
  sidebarOpen,
  setSidebarOpen,
  bottomOpen,
  setBottomOpen,
  activeView,
  setActiveView
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header 
      style={{
        backgroundColor: 'var(--vsc-titlebar-bg)',
        color: 'var(--vsc-titlebar-fg)',
        borderColor: 'var(--vsc-border)'
      }}
      className="h-[35px] border-b flex items-center justify-between px-2 font-sans select-none shrink-0 z-40"
    >
      {/* Left: Custom JarvisSpace Logo & Menu */}
      <div className="flex items-center space-x-2 shrink-0">
        <div className="w-5 h-5 rounded-md bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center shadow-xs">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none">
            <path d="M5 6L12 14L19 6M12 14V20" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <span className="font-bold text-xs tracking-tight hidden sm:inline">
          JarvisSpace
        </span>

        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-black/10 dark:hover:bg-[#2a2d2e] opacity-80 hover:opacity-100 transition-colors ml-1"
          >
            <Menu className="w-3.5 h-3.5" />
          </button>

          {menuOpen && (
            <div 
              onMouseLeave={() => setMenuOpen(false)}
              className="absolute left-0 top-8 w-48 bg-[#252526] text-[#cccccc] border border-[#454545] shadow-2xl rounded py-1 z-50 text-xs"
            >
              <div className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white cursor-pointer" onClick={() => { setActiveView('explorer'); setSidebarOpen(true); setMenuOpen(false); }}>
                File: New File
              </div>
              <div className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white cursor-pointer" onClick={() => { onRefreshStatus && onRefreshStatus(); setMenuOpen(false); }}>
                View: Refresh Workspace
              </div>
              <div className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white cursor-pointer" onClick={() => { setBottomOpen(prev => !prev); setMenuOpen(false); }}>
                Terminal: Toggle Terminal
              </div>
              <div className="my-1 border-t border-[#3c3c3c]" />
              <div className="px-3 py-1.5 hover:bg-[#007acc] hover:text-white cursor-pointer" onClick={() => { toggleTheme(); setMenuOpen(false); }}>
                Theme: Switch to {theme === 'dark' ? 'Light' : 'Dark'} Mode
              </div>
              {username && (
                <div className="px-3 py-1.5 hover:bg-red-600 hover:text-white cursor-pointer text-red-400" onClick={() => { onLogout(); setMenuOpen(false); }}>
                  Account: Sign Out ({username})
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Center */}
      <div className="flex-1 max-w-xl mx-4 flex items-center justify-center space-x-2">
        <div className="flex items-center opacity-60 space-x-0.5">
          <button className="w-6 h-6 flex items-center justify-center rounded hover:bg-black/10 dark:hover:bg-[#2a2d2e] transition-colors">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button className="w-6 h-6 flex items-center justify-center rounded hover:bg-black/10 dark:hover:bg-[#2a2d2e] transition-colors">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <button
          onClick={() => {
            setActiveView('search');
            setSidebarOpen(true);
          }}
          style={{
            backgroundColor: 'var(--vsc-input-bg)',
            borderColor: 'var(--vsc-input-border)',
            color: 'var(--vsc-editor-fg)'
          }}
          className="w-full max-w-md h-[24px] px-3 border rounded text-[11px] flex items-center justify-center gap-2 transition-colors shadow-xs hover:opacity-90"
        >
          <Search className="w-3 h-3 opacity-60" />
          <span className="truncate">JarvisSpace: {username || 'workspace'}</span>
        </button>
      </div>

      {/* Right */}
      <div className="flex items-center space-x-1 shrink-0">
        <Tooltip content="Toggle Primary Sidebar (Ctrl+B)">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className={`w-7 h-7 flex items-center justify-center rounded opacity-80 hover:opacity-100 hover:bg-black/10 dark:hover:bg-[#2a2d2e] transition-colors ${
              sidebarOpen ? 'opacity-100 bg-black/10 dark:bg-[#252526]' : ''
            }`}
          >
            <PanelLeft className="w-4 h-4" />
          </button>
        </Tooltip>

        <Tooltip content="Toggle Terminal Panel (Ctrl+~)">
          <button
            onClick={() => setBottomOpen(!bottomOpen)}
            className={`w-7 h-7 flex items-center justify-center rounded opacity-80 hover:opacity-100 hover:bg-black/10 dark:hover:bg-[#2a2d2e] transition-colors ${
              bottomOpen ? 'opacity-100 bg-black/10 dark:bg-[#252526]' : ''
            }`}
          >
            <PanelBottom className="w-4 h-4" />
          </button>
        </Tooltip>

        <Tooltip content="Jarvis AI & Deep Topics Tutor (Ctrl+J)">
          <button
            onClick={() => {
              if (activeView === 'ai' && sidebarOpen) {
                setSidebarOpen(false);
              } else {
                setActiveView('ai');
                setSidebarOpen(true);
              }
            }}
            className={`w-7 h-7 flex items-center justify-center rounded hover:bg-black/10 dark:hover:bg-[#2a2d2e] transition-colors ${
              sidebarOpen && activeView === 'ai' ? 'text-sky-500 bg-black/10 dark:bg-[#252526]' : 'opacity-80 hover:opacity-100'
            }`}
          >
            <PanelRight className="w-4 h-4" />
          </button>
        </Tooltip>

        <Tooltip content={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}>
          <button
            onClick={toggleTheme}
            className="w-7 h-7 flex items-center justify-center rounded opacity-80 hover:opacity-100 hover:bg-black/10 dark:hover:bg-[#2a2d2e] transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </Tooltip>
      </div>
    </header>
  );
}

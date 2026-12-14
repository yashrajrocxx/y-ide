import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Radio,
  ExternalLink,
  Globe,
  Bell
} from 'lucide-react';
import { Tooltip } from './ui/tooltip';

export default function StatusBar({
  username,
  status,
  liveServerInfo,
  activeFile,
  cursorPosition = { line: 1, column: 1 },
  bottomOpen,
  setBottomOpen,
  onRefresh
}) {
  const getLanguageName = (filepath) => {
    if (!filepath) return 'Plain Text';
    const ext = filepath.split('.').pop().toLowerCase();
    const map = {
      py: 'Python',
      js: 'JavaScript',
      jsx: 'JavaScript React',
      ts: 'TypeScript',
      tsx: 'TypeScript React',
      html: 'HTML',
      css: 'CSS',
      scss: 'SCSS',
      json: 'JSON',
      md: 'Markdown',
      sh: 'Shell Script',
      c: 'C',
      cpp: 'C++',
      rs: 'Rust',
      go: 'Go',
      sql: 'SQL'
    };
    return map[ext] || ext.toUpperCase();
  };

  return (
    <footer 
      style={{
        backgroundColor: 'var(--vsc-statusbar-bg)',
        color: 'var(--vsc-statusbar-fg)'
      }}
      className="h-[22px] flex items-center justify-between px-2 text-[11px] font-sans select-none shrink-0 z-40"
    >
      {/* Left Group */}
      <div className="flex items-center space-x-2">
        {/* Remote Host Indicator */}
        <Tooltip content={`Sandbox container: ${status?.container_name || 'host_sandbox'}`}>
          <button
            onClick={onRefresh}
            className="flex items-center gap-1 bg-[#16825d] hover:bg-[#1bb37e] text-white px-2 h-[22px] -ml-2 font-mono font-bold text-[10px] transition-colors"
          >
            <span>&gt;&lt;</span>
            <span>{username ? `Jarvis (${username})` : 'Disconnected'}</span>
          </button>
        </Tooltip>

        {/* Problems */}
        <div className="flex items-center gap-2 px-1.5 py-0.5 hover:bg-white/20 rounded cursor-pointer transition-colors text-[11px]">
          <span className="flex items-center gap-0.5">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>0</span>
          </span>
          <span className="flex items-center gap-0.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>0</span>
          </span>
        </div>
      </div>

      {/* Right Group */}
      <div className="flex items-center space-x-3">
        {/* Live Server Port Beacon */}
        {liveServerInfo && liveServerInfo.status === 'running' ? (
          <Tooltip content="Open live web app preview">
            <a
              href={liveServerInfo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 px-1.5 py-0.5 bg-emerald-700/80 hover:bg-emerald-600 rounded text-emerald-100 transition-colors font-mono text-[10px]"
            >
              <Globe className="w-3 h-3 animate-pulse text-emerald-300" />
              <span>Port: {liveServerInfo.port || 3000}</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </Tooltip>
        ) : (
          <div className="flex items-center gap-1 px-1.5 py-0.5 hover:bg-white/20 rounded cursor-pointer opacity-80 text-[10px]">
            <Radio className="w-3 h-3" />
            <span>Go Live</span>
          </div>
        )}

        {/* Cursor Coordinates */}
        {activeFile && (
          <div className="px-1.5 py-0.5 hover:bg-white/20 rounded cursor-pointer font-mono text-[10px]">
            Ln {cursorPosition.line}, Col {cursorPosition.column}
          </div>
        )}

        <div className="px-1.5 py-0.5 hover:bg-white/20 rounded cursor-pointer hidden md:block">
          Spaces: 4
        </div>

        <div className="px-1.5 py-0.5 hover:bg-white/20 rounded cursor-pointer hidden md:block">
          UTF-8
        </div>

        <div className="px-1.5 py-0.5 hover:bg-white/20 rounded cursor-pointer hidden md:block">
          LF
        </div>

        {activeFile && (
          <div className="px-1.5 py-0.5 hover:bg-white/20 rounded cursor-pointer font-semibold">
            {getLanguageName(activeFile)}
          </div>
        )}

        <div className="flex items-center gap-1 px-1.5 py-0.5 hover:bg-white/20 rounded cursor-pointer">
          <Globe className="w-3 h-3" />
          <span>Layout: us</span>
        </div>

        <div className="px-1.5 py-0.5 hover:bg-white/20 rounded cursor-pointer">
          <Bell className="w-3 h-3" />
        </div>
      </div>
    </footer>
  );
}

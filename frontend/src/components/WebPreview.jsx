import React, { useState, useEffect, useRef } from 'react';
import {
  RotateCw,
  ExternalLink,
  Smartphone,
  Tablet,
  Monitor,
  X,
  Globe,
  ChevronDown,
  Terminal,
  Layers,
  Sparkles
} from 'lucide-react';
import { Tooltip } from './ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator
} from './ui/dropdown-menu';
import { getRawFileUrl } from '../services/api';

export default function WebPreview({
  username,
  activeFolder,
  activeFile,
  liveServerInfo,
  onClose,
  onOpenTerminal,
  theme = 'dark'
}) {
  const [deviceMode, setDeviceMode] = useState('desktop'); // 'desktop' | 'tablet' | 'mobile'
  const [currentUrl, setCurrentUrl] = useState('');
  const [inputUrl, setInputUrl] = useState('');
  const [iframeKey, setIframeKey] = useState(1);
  const [loading, setLoading] = useState(false);
  const iframeRef = useRef(null);

  // Compute best initial URL:
  // 1. If liveServerInfo is running: use its url
  // 2. If active file is an html file: use raw preview url
  // 3. Fallback to http://localhost:5173 (standard Vite React default)
  useEffect(() => {
    let candidate = '';
    if (liveServerInfo && liveServerInfo.status === 'running' && liveServerInfo.url) {
      candidate = liveServerInfo.url;
    } else if (activeFile && (activeFile.endsWith('.html') || activeFile.endsWith('.htm'))) {
      candidate = getRawFileUrl(username, activeFile);
    } else if (activeFolder) {
      // Check if candidate can be local vite / react dev server
      candidate = 'http://localhost:5173';
    } else {
      candidate = 'http://localhost:5173';
    }

    if (!currentUrl) {
      setCurrentUrl(candidate);
      setInputUrl(candidate);
    }
  }, [liveServerInfo, activeFile, username, activeFolder]);

  const handleNavigate = (e) => {
    e?.preventDefault();
    let url = inputUrl.trim();
    if (!url) return;
    if (!url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('/api/')) {
      if (url.startsWith('localhost') || url.startsWith('127.0.0.1')) {
        url = `http://${url}`;
      } else if (!url.includes(':') && !url.includes('.')) {
        // Port number entered
        url = `http://localhost:${url}`;
      } else {
        url = `http://${url}`;
      }
    }
    setCurrentUrl(url);
    setInputUrl(url);
    setIframeKey(k => k + 1);
  };

  const handleRefresh = () => {
    setLoading(true);
    setIframeKey(k => k + 1);
    setTimeout(() => setLoading(false), 400);
  };

  const handleOpenExternal = () => {
    if (currentUrl) {
      window.open(currentUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const selectPresetPort = (port) => {
    const url = `http://localhost:${port}`;
    setInputUrl(url);
    setCurrentUrl(url);
    setIframeKey(k => k + 1);
  };

  const selectRawHtmlPreview = () => {
    const target = (activeFile && activeFile.endsWith('.html')) ? activeFile : (activeFolder ? `${activeFolder}/index.html` : 'index.html');
    const url = getRawFileUrl(username, target);
    setInputUrl(url);
    setCurrentUrl(url);
    setIframeKey(k => k + 1);
  };

  return (
    <div className="h-full w-full flex flex-col bg-[hsl(var(--yr-sidebar))] border-l border-border/30 select-none text-xs font-sans overflow-hidden">
      {/* 1. Header Toolbar */}
      <div className="h-9 px-2.5 flex items-center justify-between border-b border-border/30 shrink-0 bg-background/40 gap-2">
        {/* Left: Brand & Live indicator */}
        <div className="flex items-center gap-1.5 shrink-0">
          <Globe className="w-3.5 h-3.5 text-[hsl(var(--yr-accent))]" />
          <span className="font-semibold text-foreground/90 tracking-tight text-[11.5px] hidden sm:inline">Web Preview</span>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className="h-5 px-1.5 rounded flex items-center gap-1 bg-muted/60 hover:bg-muted text-[10px] font-mono text-muted-foreground hover:text-foreground transition-colors cursor-pointer border border-border/30"
                title="Select Dev Port / Preview Mode"
              >
                <span>Presets</span>
                <ChevronDown className="w-2.5 h-2.5 opacity-70" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52 text-xs bg-[hsl(var(--yr-surface))] border-border/50 shadow-xl p-1 z-50">
              <div className="px-2 py-1 text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
                Dev Server Ports
              </div>
              <DropdownMenuItem onClick={() => selectPresetPort(5173)} className="cursor-pointer text-[11px] flex justify-between">
                <span>Vite / React</span>
                <span className="font-mono text-muted-foreground">:5173</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => selectPresetPort(3000)} className="cursor-pointer text-[11px] flex justify-between">
                <span>Next.js / CRA</span>
                <span className="font-mono text-muted-foreground">:3000</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => selectPresetPort(8000)} className="cursor-pointer text-[11px] flex justify-between">
                <span>FastAPI / Python HTTP</span>
                <span className="font-mono text-muted-foreground">:8000</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => selectPresetPort(8080)} className="cursor-pointer text-[11px] flex justify-between">
                <span>Live Server</span>
                <span className="font-mono text-muted-foreground">:8080</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={selectRawHtmlPreview} className="cursor-pointer text-[11px] flex justify-between text-[hsl(var(--yr-accent))]">
                <span>Workspace HTML Preview</span>
                <span className="font-mono text-[10px]">Direct</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Center: Address Bar */}
        <form onSubmit={handleNavigate} className="flex-1 max-w-sm flex items-center min-w-0">
          <div className="w-full h-6 px-2 rounded-md bg-background/80 border border-border/50 focus-within:border-[hsl(var(--yr-accent))] flex items-center gap-1.5 transition-colors shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
            <input
              type="text"
              value={inputUrl}
              onChange={(e) => setInputUrl(e.target.value)}
              placeholder="http://localhost:5173 or port..."
              className="w-full bg-transparent text-[11px] font-mono text-foreground placeholder:text-muted-foreground/50 outline-none truncate"
            />
          </div>
        </form>

        {/* Right: Actions & Device Frames */}
        <div className="flex items-center space-x-0.5 shrink-0">
          {/* Refresh */}
          <Tooltip content="Refresh Frame">
            <button
              onClick={handleRefresh}
              className={`w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer ${loading ? 'animate-spin' : ''}`}
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </Tooltip>

          {/* Device Preset Toggles */}
          <div className="hidden md:flex items-center bg-muted/40 rounded p-0.5 border border-border/30">
            <Tooltip content="Desktop (100%)">
              <button
                onClick={() => setDeviceMode('desktop')}
                className={`w-5 h-5 rounded flex items-center justify-center transition-colors cursor-pointer ${deviceMode === 'desktop' ? 'bg-background text-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground'}`}
              >
                <Monitor className="w-3 h-3" />
              </button>
            </Tooltip>
            <Tooltip content="Tablet (768px)">
              <button
                onClick={() => setDeviceMode('tablet')}
                className={`w-5 h-5 rounded flex items-center justify-center transition-colors cursor-pointer ${deviceMode === 'tablet' ? 'bg-background text-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground'}`}
              >
                <Tablet className="w-3 h-3" />
              </button>
            </Tooltip>
            <Tooltip content="Mobile (375px)">
              <button
                onClick={() => setDeviceMode('mobile')}
                className={`w-5 h-5 rounded flex items-center justify-center transition-colors cursor-pointer ${deviceMode === 'mobile' ? 'bg-background text-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground'}`}
              >
                <Smartphone className="w-3 h-3" />
              </button>
            </Tooltip>
          </div>

          {/* Open in New Window */}
          <Tooltip content="Open in Browser Window">
            <button
              onClick={handleOpenExternal}
              className="w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </Tooltip>

          {/* Close Panel */}
          {onClose && (
            <button
              onClick={onClose}
              className="w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer ml-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 2. Responsive Web Frame Viewport */}
      <div className="flex-1 min-h-0 bg-neutral-950/40 p-2 flex items-center justify-center overflow-auto">
        <div
          className={`h-full transition-all duration-200 flex flex-col bg-background rounded-lg shadow-xl border border-border/40 overflow-hidden ${
            deviceMode === 'mobile'
              ? 'w-[375px] max-w-full rounded-2xl ring-4 ring-neutral-800/80 shadow-2xl'
              : deviceMode === 'tablet'
              ? 'w-[768px] max-w-full rounded-xl ring-4 ring-neutral-800/80 shadow-2xl'
              : 'w-full'
          }`}
        >
          {deviceMode !== 'desktop' && (
            <div className="h-4 bg-muted/50 border-b border-border/30 flex items-center justify-center shrink-0">
              <span className="w-8 h-1 rounded-full bg-muted-foreground/30" />
            </div>
          )}

          <div className="flex-1 w-full h-full relative bg-white dark:bg-neutral-900">
            {currentUrl ? (
              <iframe
                key={iframeKey}
                ref={iframeRef}
                src={currentUrl}
                title="Live Application Preview"
                className="w-full h-full border-0 bg-white"
                sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups"
              />
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3 select-none text-muted-foreground">
                <Globe className="w-10 h-10 opacity-30 text-[hsl(var(--yr-accent))]" />
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-foreground">No Live Preview URL Loaded</p>
                  <p className="text-[11px] max-w-xs text-muted-foreground">
                    Enter your frontend dev server address (e.g. <code>http://localhost:5173</code>) or choose an HTML file to preview.
                  </p>
                </div>
                {onOpenTerminal && (
                  <button
                    onClick={onOpenTerminal}
                    className="h-6 px-3 rounded-md bg-[hsl(var(--yr-accent))] hover:brightness-105 text-white text-[11px] font-medium flex items-center gap-1.5 shadow-2xs cursor-pointer"
                  >
                    <Terminal className="w-3 h-3" />
                    <span>Open Terminal to run `npm run dev`</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

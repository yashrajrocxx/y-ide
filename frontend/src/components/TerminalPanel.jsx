import React, { useEffect, useRef, useState } from 'react';
import {
  Terminal as TerminalIcon,
  RefreshCw,
  Trash2,
  X,
  Server,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ExternalLink,
  Plus
} from 'lucide-react';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import 'xterm/css/xterm.css';

const darkTerminalTheme = {
  background: '#0d1117',
  foreground: '#e6edf3',
  cursor: 'hsl(17, 65%, 62%)',
  selectionBackground: 'rgba(217, 119, 87, 0.3)',
  black: '#0d1117',
  red: '#ff7b72',
  green: '#7ee787',
  yellow: '#f2cc60',
  blue: '#79c0ff',
  magenta: '#d2a8ff',
  cyan: '#a5d6ff',
  white: '#e6edf3'
};

const lightTerminalTheme = {
  background: '#ffffff',
  foreground: '#1f2328',
  cursor: 'hsl(17, 60%, 59%)',
  selectionBackground: 'rgba(217, 119, 87, 0.2)',
  black: '#1f2328',
  red: '#cf222e',
  green: '#1a7f37',
  yellow: '#9a6700',
  blue: '#0969da',
  magenta: '#8250df',
  cyan: '#1b7c83',
  white: '#ffffff'
};

export default function TerminalPanel({
  username,
  theme = 'dark',
  agentLogs = [],
  liveServerInfo = null,
  runCommandTrigger = null,
  onClose,
  isVisible = true
}) {
  const [activeTab, setActiveTab] = useState('terminal'); // 'terminal' | 'logs' | 'server'
  const terminalRef = useRef(null);
  const xtermRef = useRef(null);
  const fitAddonRef = useRef(null);
  const wsRef = useRef(null);
  const [status, setStatus] = useState("disconnected");
  const isDark = theme === 'dark';

  useEffect(() => {
    if (isVisible && activeTab === 'terminal') {
      const timer = setTimeout(() => {
        fitAddonRef.current?.fit();
        xtermRef.current?.focus();
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [isVisible, activeTab]);

  const sendKey = (data) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(data);
    }
  };

  const pendingCommandRef = useRef(null);

  const executePending = () => {
    if (pendingCommandRef.current && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      const cmd = pendingCommandRef.current;
      pendingCommandRef.current = null;
      setTimeout(() => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          // Send only \r (carriage return) - never \r\n which corrupts interactive input() prompts
          wsRef.current.send(`${cmd}\r`);
          xtermRef.current?.focus();
        }
      }, 100);
    }
  };

  const connectPty = () => {
    if (!username || !terminalRef.current) return;
    if (wsRef.current) {
      wsRef.current.close();
    }

    setStatus("connecting");
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsBase = import.meta.env.VITE_WS_URL || `${protocol}//${window.location.host}`;
    const wsUrl = `${wsBase}/ws/terminal/${username}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setStatus("connected");
      executePending();
      setTimeout(() => {
        xtermRef.current?.focus();
      }, 100);
    };

    ws.onmessage = (event) => {
      xtermRef.current?.write(event.data);
    };

    ws.onclose = () => {
      setStatus("disconnected");
      xtermRef.current?.writeln("\r\n\x1b[1;31m✘ Terminal session closed.\x1b[0m");
    };

    ws.onerror = () => {
      setStatus("error");
    };
  };

  // Live Theme Synchronization for Active Terminal
  useEffect(() => {
    if (xtermRef.current) {
      xtermRef.current.options.theme = isDark ? darkTerminalTheme : lightTerminalTheme;
      setTimeout(() => fitAddonRef.current?.fit(), 50);
    }
  }, [isDark]);

  // Strict Lifecycle Cleanup on unmount to eliminate zombie memory leaks
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch (e) {}
        wsRef.current = null;
      }
      if (xtermRef.current) {
        try {
          xtermRef.current.dispose();
        } catch (e) {}
        xtermRef.current = null;
      }
      if (fitAddonRef.current) {
        try {
          fitAddonRef.current.dispose();
        } catch (e) {}
        fitAddonRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!terminalRef.current || activeTab !== 'terminal') return;

    if (!xtermRef.current) {
      const term = new Terminal({
        cursorBlink: false, // Solid cursor eliminates background redraw loops
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: 12.5,
        lineHeight: 1.4,
        scrollback: 1000, // Limit scrollback buffer to prevent unbounded RAM growth
        theme: isDark ? darkTerminalTheme : lightTerminalTheme
      });

      const fitAddon = new FitAddon();
      term.loadAddon(fitAddon);
      term.open(terminalRef.current);
      fitAddon.fit();

      xtermRef.current = term;
      fitAddonRef.current = fitAddon;

      term.onData((data) => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(data);
        }
      });

      connectPty();
    } else {
      setTimeout(() => {
        fitAddonRef.current?.fit();
        xtermRef.current?.focus();
      }, 100);
    }

    let resizeTimer = null;
    const handleResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        fitAddonRef.current?.fit();
      }, 60);
    };
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
    };
  }, [terminalRef.current, activeTab]);

  // Handle Run Command Trigger and Auto-Focus Terminal
  useEffect(() => {
    if (runCommandTrigger) {
      setActiveTab('terminal');
      pendingCommandRef.current = runCommandTrigger.cmd;
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        executePending();
      } else if (!wsRef.current || wsRef.current.readyState === WebSocket.CLOSED) {
        connectPty();
      }
      setTimeout(() => {
        xtermRef.current?.focus();
      }, 150);
    }
  }, [runCommandTrigger]);

  // Auto-focus terminal on activeTab change
  useEffect(() => {
    if (activeTab === 'terminal') {
      setTimeout(() => {
        xtermRef.current?.focus();
        fitAddonRef.current?.fit();
      }, 100);
    }
  }, [activeTab]);

  const handleClear = () => {
    xtermRef.current?.clear();
    xtermRef.current?.focus();
  };

  const handleRestart = () => {
    xtermRef.current?.clear();
    connectPty();
  };

  return (
    <div className="h-full w-full bg-background flex flex-col font-sans select-none overflow-hidden text-xs transition-colors">
      {/* Header Tabs */}
      <div className="h-8 px-2.5 border-b border-border/40 flex items-center justify-between z-10 shrink-0 bg-[hsl(var(--yr-sidebar))]">
        <div className="flex items-center space-x-1">
          {/* Tab 1: Terminal */}
          <button
            onClick={() => setActiveTab('terminal')}
            className={`h-6 px-2 rounded-md flex items-center gap-1.5 font-medium transition-colors cursor-pointer text-xs ${
              activeTab === 'terminal'
                ? 'bg-background text-foreground shadow-2xs border border-border/40 font-semibold'
                : 'text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--yr-hover))]'
            }`}
          >
            <TerminalIcon className="w-3.5 h-3.5" />
            <span>Terminal</span>
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                status === "connected"
                  ? "bg-emerald-500"
                  : status === "connecting"
                  ? "bg-amber-500 animate-pulse"
                  : "bg-destructive"
              }`}
            />
          </button>

          {/* Tab 2: Logs */}
          <button
            onClick={() => setActiveTab('logs')}
            className={`h-6 px-2 rounded-md flex items-center gap-1.5 font-medium transition-colors cursor-pointer text-xs ${
              activeTab === 'logs'
                ? 'bg-background text-foreground shadow-2xs border border-border/40 font-semibold'
                : 'text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--yr-hover))]'
            }`}
          >
            <span>Activity</span>
            {agentLogs.length > 0 && (
              <span className="px-1 py-0.2 rounded-full text-[9.5px] bg-[hsl(var(--yr-accent))] text-white font-mono">
                {agentLogs.length}
              </span>
            )}
          </button>

          {/* Tab 3: Server */}
          <button
            onClick={() => setActiveTab('server')}
            className={`h-6 px-2 rounded-md flex items-center gap-1.5 font-medium transition-colors cursor-pointer text-xs ${
              activeTab === 'server'
                ? 'bg-background text-foreground shadow-2xs border border-border/40 font-semibold'
                : 'text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--yr-hover))]'
            }`}
          >
            <Server className="w-3 h-3" />
            <span>Preview</span>
            {liveServerInfo?.status === 'running' && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            )}
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-0.5">
          {activeTab === 'terminal' && (
            <>
              <button
                onClick={handleRestart}
                title="Restart Session"
                className="w-5 h-5 flex items-center justify-center rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
              </button>
              <button
                onClick={handleClear}
                title="Clear Terminal"
                className="w-5 h-5 flex items-center justify-center rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </>
          )}

          {onClose && (
            <button
              onClick={onClose}
              title="Close Panel"
              className="w-5 h-5 flex items-center justify-center rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors ml-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Tab 1: Terminal */}
      <div className={`flex-1 p-2 min-h-0 overflow-hidden relative bg-background ${activeTab === 'terminal' ? 'block' : 'hidden'}`}>
        <div ref={terminalRef} className="w-full h-full" onClick={() => xtermRef.current?.focus()} />
      </div>

      {/* Mobile Keyboard Helper Bar */}
      {activeTab === 'terminal' && (
        <div className="md:hidden h-7 px-2 border-t border-border/30 bg-muted/40 flex items-center justify-between shrink-0 overflow-x-auto no-scrollbar gap-1.5 text-[10.5px] font-mono select-none">
          <button onClick={() => sendKey('\x1b')} className="px-2 py-0.5 rounded bg-background border border-border/50 text-foreground active:scale-95 shadow-2xs">ESC</button>
          <button onClick={() => sendKey('\t')} className="px-2 py-0.5 rounded bg-background border border-border/50 text-foreground active:scale-95 shadow-2xs">TAB</button>
          <button onClick={() => sendKey('\x03')} className="px-2 py-0.5 rounded bg-destructive/10 border border-destructive/30 text-destructive active:scale-95 shadow-2xs font-semibold">CTRL+C</button>
          <button onClick={() => sendKey('\x1b[A')} className="px-2 py-0.5 rounded bg-background border border-border/50 text-foreground active:scale-95 shadow-2xs">↑</button>
          <button onClick={() => sendKey('\x1b[B')} className="px-2 py-0.5 rounded bg-background border border-border/50 text-foreground active:scale-95 shadow-2xs">↓</button>
          <button onClick={() => sendKey('\x0c')} className="px-2 py-0.5 rounded bg-background border border-border/50 text-foreground active:scale-95 shadow-2xs">CLEAR</button>
        </div>
      )}

      {/* Tab 2: Activity Logs */}
      {activeTab === 'logs' && (
        <div className="flex-1 p-3 overflow-y-auto font-mono text-xs space-y-1.5 text-muted-foreground select-text">
          {agentLogs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground/60 py-6">
              <Loader2 className="w-5 h-5 mb-2 animate-spin opacity-40" />
              <span>No background task logs recorded yet.</span>
            </div>
          ) : (
            agentLogs.map((log, i) => (
              <div key={i} className="flex items-start space-x-2 py-0.5">
                <span className="text-[hsl(var(--yr-accent))] shrink-0 font-bold">[{log.time || 'INFO'}]</span>
                <span className="text-foreground/90 break-all">{log.message}</span>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 3: Live Server Preview */}
      {activeTab === 'server' && (
        <div className="flex-1 p-4 flex flex-col items-center justify-center text-center space-y-3">
          <div className="w-10 h-10 rounded-2xl bg-muted/60 flex items-center justify-center text-[hsl(var(--yr-accent))]">
            <Server className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h4 className="font-semibold text-xs text-foreground">Local Dev Server Preview</h4>
            <p className="text-[11px] text-muted-foreground max-w-xs leading-relaxed">
              When you launch web applications (e.g. Vite, Flask, FastAPI), live preview URLs and ports will appear here.
            </p>
          </div>
          {liveServerInfo?.url && (
            <a
              href={liveServerInfo.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[hsl(var(--yr-accent))] text-white text-xs font-semibold hover:brightness-105 transition-all shadow-2xs"
            >
              <span>Open App Port</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      )}
    </div>
  );
}

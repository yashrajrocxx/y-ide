import React, { useState, useEffect } from 'react';
import {
  Search,
  ChevronRight,
  ChevronDown,
  FileCode,
  FileText,
  File,
  X,
  RefreshCw
} from 'lucide-react';
import { searchWorkspace } from '../services/api';

const getFileIcon = (filename) => {
  const ext = filename.split('.').pop().toLowerCase();
  const iconClass = "w-3.5 h-3.5 shrink-0";
  if (['js', 'jsx', 'mjs', 'cjs'].includes(ext)) return <FileCode className={`${iconClass} text-yellow-500`} />;
  if (['ts', 'tsx'].includes(ext)) return <FileCode className={`${iconClass} text-sky-500`} />;
  if (['py'].includes(ext)) return <FileCode className={`${iconClass} text-emerald-500`} />;
  if (['html', 'htm'].includes(ext)) return <FileCode className={`${iconClass} text-orange-500`} />;
  if (['css', 'scss'].includes(ext)) return <FileCode className={`${iconClass} text-cyan-500`} />;
  if (['md', 'txt'].includes(ext)) return <FileText className={`${iconClass} text-blue-400`} />;
  return <File className={`${iconClass} text-muted-foreground`} />;
};

export default function WorkspaceSearch({
  username,
  onSelectFile,
  onJumpToLine
}) {
  const [query, setQuery] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [matchWord, setMatchWord] = useState(false);
  const [useRegex, setUseRegex] = useState(false);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [collapsedFiles, setCollapsedFiles] = useState({});

  const handleSearch = async () => {
    const q = query.trim();
    if (!q || !username) {
      setResults([]);
      return;
    }
    try {
      setLoading(true);
      const res = await searchWorkspace(username, q, {
        matchCase,
        regex: useRegex,
        matchWord
      });
      setResults(res || []);
    } catch (err) {
      console.error("Search error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      handleSearch();
    }, 250);
    return () => clearTimeout(timer);
  }, [query, matchCase, matchWord, useRegex, username]);

  const toggleFile = (filepath) => {
    setCollapsedFiles(prev => ({ ...prev, [filepath]: !prev[filepath] }));
  };

  const totalMatches = results.reduce((acc, f) => acc + (f.matches?.length || 0), 0);

  const highlightMatch = (text, q) => {
    if (!q) return text;
    try {
      const flags = matchCase ? 'g' : 'gi';
      const regex = useRegex ? new RegExp(`(${q})`, flags) : new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, flags);
      const parts = text.split(regex);
      return parts.map((part, i) =>
        regex.test(part) ? (
          <mark key={i} className="bg-[hsl(var(--yr-accent)/0.3)] text-foreground font-semibold rounded-2xs px-0.5">
            {part}
          </mark>
        ) : (
          part
        )
      );
    } catch (e) {
      return text;
    }
  };

  return (
    <div className="h-full flex flex-col select-none text-xs font-sans bg-[hsl(var(--yr-sidebar))] overflow-hidden">
      {/* 1. Header */}
      <div className="h-9 px-3 flex items-center justify-between border-b border-border/30 shrink-0 bg-background/20">
        <span className="font-semibold tracking-wider text-[10.5px] uppercase text-muted-foreground/80">
          Search
        </span>
        <button
          onClick={handleSearch}
          title="Refresh Search"
          className="w-6 h-6 rounded-md flex items-center justify-center hover:bg-[hsl(var(--yr-hover))] text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 2. Compact Integrated Search Input with Inline Toggles */}
      <div className="p-2 border-b border-border/30 space-y-1 bg-background/30 shrink-0">
        <div className="h-[28px] px-2 rounded-lg bg-background border border-border/50 focus-within:border-[hsl(var(--yr-accent))] flex items-center gap-1.5 shadow-2xs w-full overflow-hidden">
          <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <input
            type="text"
            placeholder="Search..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 min-w-0 bg-transparent text-xs text-foreground placeholder:text-muted-foreground/50 outline-none"
          />

          {query && (
            <button
              onClick={() => setQuery('')}
              className="text-muted-foreground hover:text-foreground shrink-0 p-0.5"
            >
              <X className="w-3 h-3" />
            </button>
          )}

          {/* Inline Filter Toggles */}
          <div className="flex items-center space-x-0.5 shrink-0 pl-1 border-l border-border/30">
            {/* Match Case */}
            <button
              onClick={() => setMatchCase(!matchCase)}
              title="Match Case"
              className={`w-4 h-4 rounded text-[9px] font-mono flex items-center justify-center transition-colors cursor-pointer ${
                matchCase ? 'bg-[hsl(var(--yr-accent))] text-white font-bold' : 'text-muted-foreground hover:bg-muted'
              }`}
            >
              Aa
            </button>

            {/* Match Whole Word */}
            <button
              onClick={() => setMatchWord(!matchWord)}
              title="Match Whole Word"
              className={`w-4 h-4 rounded text-[9px] font-mono flex items-center justify-center transition-colors cursor-pointer ${
                matchWord ? 'bg-[hsl(var(--yr-accent))] text-white font-bold' : 'text-muted-foreground hover:bg-muted'
              }`}
            >
              \b
            </button>

            {/* Use Regular Expression */}
            <button
              onClick={() => setUseRegex(!useRegex)}
              title="Use Regular Expression"
              className={`w-4 h-4 rounded text-[9px] font-mono flex items-center justify-center transition-colors cursor-pointer ${
                useRegex ? 'bg-[hsl(var(--yr-accent))] text-white font-bold' : 'text-muted-foreground hover:bg-muted'
              }`}
            >
              .*
            </button>
          </div>
        </div>

        {/* Results Count Line */}
        {query && (
          <div className="px-1 text-[10px] text-muted-foreground font-mono truncate">
            {loading ? 'Searching...' : `${totalMatches} match${totalMatches !== 1 ? 'es' : ''} in ${results.length} file${results.length !== 1 ? 's' : ''}`}
          </div>
        )}
      </div>

      {/* 3. Search Results Tree List */}
      <div className="flex-1 overflow-y-auto p-1.5 space-y-1 no-scrollbar">
        {results.length > 0 ? (
          results.map((fileRes) => {
            const isCollapsed = collapsedFiles[fileRes.filepath];
            return (
              <div key={fileRes.filepath} className="rounded-lg overflow-hidden border border-border/30 bg-card/40">
                {/* File Row Header */}
                <div
                  onClick={() => toggleFile(fileRes.filepath)}
                  className="px-2 py-1.5 flex items-center justify-between hover:bg-[hsl(var(--yr-hover))] cursor-pointer font-medium text-xs text-foreground transition-colors"
                >
                  <div className="flex items-center gap-1.5 truncate min-w-0 pr-1">
                    {isCollapsed ? (
                      <ChevronRight className="w-3 h-3 text-muted-foreground shrink-0" />
                    ) : (
                      <ChevronDown className="w-3 h-3 text-muted-foreground shrink-0" />
                    )}
                    {getFileIcon(fileRes.filename)}
                    <span className="truncate font-semibold text-xs">{fileRes.filename}</span>
                  </div>
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-muted text-muted-foreground shrink-0">
                    {fileRes.matches.length}
                  </span>
                </div>

                {/* Match Lines */}
                {!isCollapsed && (
                  <div className="py-0.5 border-t border-border/20 bg-background/30 font-mono text-[11px]">
                    {fileRes.matches.map((m, idx) => (
                      <div
                        key={idx}
                        onClick={() => {
                          onSelectFile(fileRes.filepath);
                          onJumpToLine && onJumpToLine(m.line_number);
                        }}
                        className="px-2.5 py-1 flex items-center gap-1.5 hover:bg-[hsl(var(--yr-hover))] cursor-pointer text-foreground/80 hover:text-foreground transition-colors text-[11px]"
                      >
                        <span className="text-muted-foreground/60 text-[10px] w-5 text-right shrink-0">
                          {m.line_number}:
                        </span>
                        <span className="truncate">
                          {highlightMatch(m.line_text, query)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        ) : query && !loading ? (
          <div className="py-8 text-center text-muted-foreground text-xs">
            No matches found
          </div>
        ) : !query ? (
          <div className="py-8 text-center text-muted-foreground/50 text-xs">
            Type to search workspace
          </div>
        ) : null}
      </div>
    </div>
  );
}

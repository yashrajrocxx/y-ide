import React, { useState, useEffect, useRef } from 'react';
import { Search, FileCode, FileText, FileJson, File, Folder, X } from 'lucide-react';

const getFileIcon = (filename) => {
  const ext = filename.split('.').pop().toLowerCase();
  const iconClass = "w-4 h-4 shrink-0";
  if (['js', 'jsx', 'mjs', 'cjs'].includes(ext)) return <FileCode className={`${iconClass} text-yellow-500`} />;
  if (['ts', 'tsx'].includes(ext)) return <FileCode className={`${iconClass} text-sky-500`} />;
  if (['py'].includes(ext)) return <FileCode className={`${iconClass} text-emerald-500`} />;
  if (['html', 'htm'].includes(ext)) return <FileCode className={`${iconClass} text-orange-500`} />;
  if (['css', 'scss'].includes(ext)) return <FileCode className={`${iconClass} text-cyan-500`} />;
  if (['json'].includes(ext)) return <FileJson className={`${iconClass} text-amber-500`} />;
  if (['md', 'txt'].includes(ext)) return <FileText className={`${iconClass} text-blue-400`} />;
  return <File className={`${iconClass} text-muted-foreground`} />;
};

export default function QuickOpenModal({
  isOpen,
  onClose,
  fileTree = [],
  onSelectFile
}) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  // Flatten tree to get all file items
  const flattenFiles = (items) => {
    let result = [];
    for (const item of items) {
      if (item.type === 'file') {
        result.push(item);
      }
      if (item.children) {
        result = result.concat(flattenFiles(item.children));
      }
    }
    return result;
  };

  const allFiles = flattenFiles(fileTree).filter(f => !f.name.startsWith('.y-ai') && !f.name.startsWith('.y-ide'));
  const filteredFiles = allFiles.filter(f =>
    f.path.toLowerCase().includes(query.toLowerCase()) ||
    f.name.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, filteredFiles.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredFiles[selectedIndex]) {
        onSelectFile(filteredFiles[selectedIndex].path);
        onClose();
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-start justify-center pt-20 p-4"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[hsl(var(--yr-surface))] border border-border/60 rounded-xl shadow-xl overflow-hidden font-sans text-xs flex flex-col"
      >
        {/* Search Header */}
        <div className="h-10 px-3 border-b border-border/40 flex items-center gap-2 bg-background/60">
          <Search className="w-4 h-4 text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a file name to open... (e.g. index.js, app.py)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-transparent text-foreground placeholder:text-muted-foreground/60 outline-none text-xs"
          />
          <button 
            onClick={onClose}
            className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Results List */}
        <div ref={listRef} className="max-h-72 overflow-y-auto p-1.5 space-y-0.5 no-scrollbar">
          {filteredFiles.length > 0 ? (
            filteredFiles.map((file, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={file.path}
                  onClick={() => {
                    onSelectFile(file.path);
                    onClose();
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`h-8 px-2.5 rounded-lg flex items-center justify-between cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[hsl(var(--yr-hover))] text-foreground font-medium border border-border/40'
                      : 'text-foreground/80 hover:bg-[hsl(var(--yr-hover))]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    {getFileIcon(file.name)}
                    <span className="truncate">{file.name}</span>
                    <span className="text-[11px] text-muted-foreground/60 truncate font-mono">
                      {file.path}
                    </span>
                  </div>
                  {isSelected && (
                    <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                      ↵ to open
                    </span>
                  )}
                </div>
              );
            })
          ) : (
            <div className="p-6 text-center text-muted-foreground text-xs">
              {query ? 'No matching files found in workspace' : 'Workspace has no files'}
            </div>
          )}
        </div>

        {/* Footer Hint */}
        <div className="h-6 px-3 border-t border-border/30 bg-muted/20 flex items-center justify-between text-[10px] text-muted-foreground font-mono">
          <span>Navigate with ↑ ↓</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}

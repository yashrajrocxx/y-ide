import React, { useRef, useState, useEffect } from 'react';
import Editor, { DiffEditor } from '@monaco-editor/react';
import {
  FileCode,
  FileText,
  FileJson,
  File,
  X,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Check,
  FolderOpen,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Search,
  ArrowUp,
  ArrowDown,
  Copy,
  Files,
  Bot,
  Send,
  HelpCircle,
  BookOpen,
  Wrench
} from 'lucide-react';
import { copyToClipboard } from '../utils/clipboard';

const getFileIcon = (filename) => {
  if (!filename) return <File className="w-3.5 h-3.5 text-muted-foreground/75 shrink-0" />;
  const ext = filename.split('.').pop().toLowerCase();
  const iconClass = "w-3.5 h-3.5 shrink-0";
  
  if (['py', 'pyw', 'ipynb'].includes(ext)) {
    return <FileCode className={`${iconClass} text-emerald-400`} />;
  }
  if (['js', 'jsx', 'mjs', 'cjs'].includes(ext)) {
    return <FileCode className={`${iconClass} text-yellow-400`} />;
  }
  if (['ts', 'tsx'].includes(ext)) {
    return <FileCode className={`${iconClass} text-sky-400`} />;
  }
  if (['html', 'htm'].includes(ext)) {
    return <FileCode className={`${iconClass} text-orange-400`} />;
  }
  if (['css', 'scss', 'sass', 'less'].includes(ext)) {
    return <FileCode className={`${iconClass} text-cyan-400`} />;
  }
  if (['json'].includes(ext)) {
    return <FileJson className={`${iconClass} text-amber-400`} />;
  }
  if (['md', 'markdown'].includes(ext)) {
    return <FileText className={`${iconClass} text-blue-400`} />;
  }
  return <File className={`${iconClass} text-muted-foreground/75`} />;
};

const getLanguageFromPath = (filepath) => {
  if (!filepath) return 'plaintext';
  const ext = filepath.split('.').pop().toLowerCase();
  const map = {
    tsx: 'typescript',
    ts: 'typescript',
    jsx: 'javascript',
    js: 'javascript',
    mjs: 'javascript',
    cjs: 'javascript',
    py: 'python',
    html: 'html',
    css: 'css',
    json: 'json',
    toml: 'ini',
    rs: 'rust',
    c: 'c',
    cpp: 'cpp',
    sh: 'shell',
    bash: 'shell',
    md: 'markdown',
    sql: 'sql'
  };
  return map[ext] || 'plaintext';
};

export default function EditorStudio({
  activeFile,
  openFiles = [],
  dirtyTabs = new Set(),
  onSelectFile,
  onCloseFile,
  onCloseOthers,
  onCloseAll,
  fileContent,
  setFileContent,
  onSaveFile,
  onSaveAllFiles,
  diffProposal,
  onAcceptDiff,
  onRejectDiff,
  onOpenSidebar,
  onCursorPositionChange,
  cursorPosition = { line: 1, column: 1 },
  findWidgetOpen,
  setFindWidgetOpen,
  targetJumpLine,
  onAskAboutSelection,
  theme = 'dark'
}) {
  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const isDark = theme === 'dark';
  const [diagnosticsCount, setDiagnosticsCount] = useState({ errors: 0, warnings: 0 });

  const onSaveFileRef = useRef(onSaveFile);
  onSaveFileRef.current = onSaveFile;

  const onSaveAllFilesRef = useRef(onSaveAllFiles);
  onSaveAllFilesRef.current = onSaveAllFiles;

  // Floating Selection Popover State
  const [selectionPopover, setSelectionPopover] = useState(null);
  const [customSelectionQuery, setCustomSelectionQuery] = useState('');

  // Tab Context Menu state
  const [contextMenu, setContextMenu] = useState({ visible: false, x: 0, y: 0, file: null });

  // Find & Replace States
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [showReplace, setShowReplace] = useState(false);
  const [matchCase, setMatchCase] = useState(false);
  const [matchWord, setMatchWord] = useState(false);
  const [useRegex, setUseRegex] = useState(false);
  const [matches, setMatches] = useState([]);
  const [currentMatchIndex, setCurrentMatchIndex] = useState(-1);

  const findInputRef = useRef(null);

  const handleEditorDidMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    if (fileContent !== undefined && editor.getValue() !== fileContent) {
      editor.setValue(fileContent);
    }

    // Command + S / Ctrl + S (Save active file)
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      onSaveFileRef.current?.();
    });

    // Command + Shift + S / Ctrl + Shift + S (Save all open files)
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyS, () => {
      onSaveAllFilesRef.current?.();
    });

    // Register Y-AI Explain Action in Monaco Context Menu
    editor.addAction({
      id: 'y-ai-explain-action',
      label: '🤖 Explain with Y-AI',
      contextMenuGroupId: 'navigation',
      contextMenuOrder: 0.1,
      run: (ed) => {
        const sel = ed.getSelection();
        const model = ed.getModel();
        if (sel && model) {
          let text = model.getValueInRange(sel);
          let startLine = sel.startLineNumber;
          let endLine = sel.endLineNumber;
          if (!text || text.trim().length === 0) {
            text = model.getLineContent(sel.positionLineNumber);
            startLine = sel.positionLineNumber;
            endLine = sel.positionLineNumber;
          }
          onAskAboutSelection?.({
            query: 'Explain this code in super simple, beginner-friendly terms with 2-3 points.',
            selectedCode: text,
            codeContext: {
              filepath: activeFile,
              startLine,
              endLine
            }
          });
        }
      }
    });

    // Register Y-AI Fix/Refactor Action in Monaco Context Menu
    editor.addAction({
      id: 'y-ai-fix-action',
      label: '🛠️ Fix & Refactor with Y-AI',
      contextMenuGroupId: 'navigation',
      contextMenuOrder: 0.2,
      run: (ed) => {
        const sel = ed.getSelection();
        const model = ed.getModel();
        if (sel && model) {
          let text = model.getValueInRange(sel);
          let startLine = sel.startLineNumber;
          let endLine = sel.endLineNumber;
          if (!text || text.trim().length === 0) {
            text = model.getLineContent(sel.positionLineNumber);
            startLine = sel.positionLineNumber;
            endLine = sel.positionLineNumber;
          }
          onAskAboutSelection?.({
            query: 'Review and refactor this code. Fix bugs and optimize performance.',
            selectedCode: text,
            codeContext: {
              filepath: activeFile,
              startLine,
              endLine
            }
          });
        }
      }
    });

    editor.onDidChangeCursorPosition((e) => {
      if (onCursorPositionChange) {
        onCursorPositionChange({
          line: e.position.lineNumber,
          column: e.position.column
        });
      }
    });

    // Listen to Code Selection for AI Guidance Popover
    editor.onDidChangeCursorSelection((e) => {
      const selection = e.selection;
      const model = editor.getModel();
      if (!model || selection.isEmpty()) {
        setSelectionPopover(null);
        return;
      }

      const selectedText = model.getValueInRange(selection);
      if (!selectedText || selectedText.trim().length < 2) {
        setSelectionPopover(null);
        return;
      }

      // Position the popover near the selection
      const pos = editor.getScrolledVisiblePosition({
        lineNumber: selection.endLineNumber,
        column: selection.endColumn
      });

      if (pos) {
        setSelectionPopover({
          top: Math.max(10, pos.top + 30),
          left: Math.max(20, Math.min(pos.left, window.innerWidth - 420)),
          selectedText,
          startLine: Math.min(selection.startLineNumber, selection.endLineNumber),
          endLine: Math.max(selection.startLineNumber, selection.endLineNumber)
        });
      }
    });

    monaco.editor.onDidChangeMarkers(() => {
      const markers = monaco.editor.getModelMarkers({});
      let errors = 0;
      let warnings = 0;
      markers.forEach(m => {
        if (m.severity === monaco.MarkerSeverity.Error) errors++;
        else if (m.severity === monaco.MarkerSeverity.Warning) warnings++;
      });
      setDiagnosticsCount({ errors, warnings });
    });
  };

  const isTypingRef = useRef(false);
  const lastSyncedContentRef = useRef(fileContent);

  // Reliably sync external file content (on page load / file switch / external load)
  // while never interrupting user typing or shifting cursor position
  useEffect(() => {
    if (!editorRef.current || !activeFile) return;
    const model = editorRef.current.getModel();
    if (!model) return;

    if (isTypingRef.current) {
      isTypingRef.current = false;
      return;
    }

    const currentVal = model.getValue();
    if (fileContent !== undefined && currentVal !== fileContent) {
      lastSyncedContentRef.current = fileContent;
      model.setValue(fileContent);
    }
  }, [activeFile, fileContent]);

  // Active Monaco Model Garbage Collection
  // Disposes models for closed files so JS heap stays minimal (< 50MB) on 2GB RAM devices
  useEffect(() => {
    if (!monacoRef.current) return;
    try {
      const models = monacoRef.current.editor.getModels();
      const openSet = new Set(openFiles);
      if (activeFile) openSet.add(activeFile);

      models.forEach(m => {
        const uriPath = m.uri.path.replace(/^\//, '');
        if (!openSet.has(uriPath) && !openFiles.some(f => m.uri.toString().endsWith(f))) {
          m.dispose();
        }
      });
    } catch (e) {
      console.warn("Model GC error:", e);
    }
  }, [openFiles, activeFile]);

  // Jump to line if requested
  useEffect(() => {
    if (targetJumpLine && editorRef.current) {
      editorRef.current.revealLineInCenter(targetJumpLine);
      editorRef.current.setPosition({ lineNumber: targetJumpLine, column: 1 });
      editorRef.current.focus();
    }
  }, [targetJumpLine]);

  // Focus Find Input
  useEffect(() => {
    if (findWidgetOpen) {
      setTimeout(() => {
        findInputRef.current?.focus();
        findInputRef.current?.select();
      }, 50);
    }
  }, [findWidgetOpen]);

  // Execute in-file search
  useEffect(() => {
    if (!findWidgetOpen || !editorRef.current || !findText) {
      setMatches([]);
      setCurrentMatchIndex(-1);
      return;
    }

    const model = editorRef.current.getModel();
    if (!model) return;

    try {
      const foundMatches = model.findMatches(
        findText,
        true,
        useRegex,
        matchCase,
        matchWord ? '`' : null,
        true
      );
      setMatches(foundMatches || []);
      if (foundMatches && foundMatches.length > 0) {
        setCurrentMatchIndex(0);
        editorRef.current.setSelection(foundMatches[0].range);
        editorRef.current.revealRangeInCenter(foundMatches[0].range);
      } else {
        setCurrentMatchIndex(-1);
      }
    } catch (e) {
      setMatches([]);
      setCurrentMatchIndex(-1);
    }
  }, [findText, matchCase, matchWord, useRegex, fileContent, findWidgetOpen]);

  const handleNextMatch = () => {
    if (!matches.length || !editorRef.current) return;
    const nextIdx = (currentMatchIndex + 1) % matches.length;
    setCurrentMatchIndex(nextIdx);
    editorRef.current.setSelection(matches[nextIdx].range);
    editorRef.current.revealRangeInCenter(matches[nextIdx].range);
  };

  const handlePrevMatch = () => {
    if (!matches.length || !editorRef.current) return;
    const prevIdx = (currentMatchIndex - 1 + matches.length) % matches.length;
    setCurrentMatchIndex(prevIdx);
    editorRef.current.setSelection(matches[prevIdx].range);
    editorRef.current.revealRangeInCenter(matches[prevIdx].range);
  };

  const handleReplaceOne = () => {
    if (!editorRef.current || currentMatchIndex < 0 || !matches[currentMatchIndex]) return;
    const match = matches[currentMatchIndex];
    editorRef.current.executeEdits('find-replace', [{
      range: match.range,
      text: replaceText,
      forceMoveMarkers: true
    }]);
  };

  const handleReplaceAll = () => {
    if (!editorRef.current || !matches.length) return;
    const edits = matches.map(m => ({
      range: m.range,
      text: replaceText,
      forceMoveMarkers: true
    }));
    editorRef.current.executeEdits('find-replace-all', edits);
  };

  // Tab Context Menu Handler
  const handleTabContextMenu = (e, file) => {
    e.preventDefault();
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      file
    });
  };

  // Trigger selection explanation
  const handleExplainSelection = () => {
    if (!selectionPopover || !onAskAboutSelection) return;
    onAskAboutSelection({
      query: `Explain this code briefly in super simple English for a beginner learning programming. Keep it short, concise, and easy to understand step-by-step.`,
      selectedCode: selectionPopover.selectedText,
      codeContext: {
        filepath: activeFile,
        startLine: selectionPopover.startLine,
        endLine: selectionPopover.endLine
      }
    });
    setSelectionPopover(null);
  };

  // Trigger selection refactoring & bug fixing
  const handleRefactorSelection = () => {
    if (!selectionPopover || !onAskAboutSelection) return;
    onAskAboutSelection({
      query: `Review and refactor this code snippet. Fix any potential bugs, optimize performance, and explain the improvements clearly.`,
      selectedCode: selectionPopover.selectedText,
      codeContext: {
        filepath: activeFile,
        startLine: selectionPopover.startLine,
        endLine: selectionPopover.endLine
      }
    });
    setSelectionPopover(null);
  };

  // Submit custom query for selected code
  const handleCustomSelectionSubmit = (e) => {
    e?.preventDefault();
    const query = customSelectionQuery.trim();
    if (!query || !selectionPopover || !onAskAboutSelection) return;

    onAskAboutSelection({
      query,
      selectedCode: selectionPopover.selectedText,
      codeContext: {
        filepath: activeFile,
        startLine: selectionPopover.startLine,
        endLine: selectionPopover.endLine
      }
    });
    setCustomSelectionQuery('');
    setSelectionPopover(null);
  };

  useEffect(() => {
    const handleGlobalClick = () => {
      if (contextMenu.visible) setContextMenu({ visible: false, x: 0, y: 0, file: null });
    };
    window.addEventListener('click', handleGlobalClick);
    return () => window.removeEventListener('click', handleGlobalClick);
  }, [contextMenu.visible]);

  const monacoTheme = isDark ? 'vs-dark' : 'light';
  const language = getLanguageFromPath(activeFile || diffProposal?.filepath);
  const breadcrumbParts = activeFile ? activeFile.split('/') : [];

  return (
    <div className="flex-1 flex flex-col h-full bg-background border-r border-border/40 overflow-hidden select-none min-h-0 transition-colors relative font-sans">
      {/* 1. Tabs Header Bar */}
      <div className="h-[35px] bg-[hsl(var(--yr-sidebar))] border-b border-border/30 flex items-center justify-between px-0 shrink-0 transition-colors">
        {/* Tabs List */}
        <div className="flex items-center overflow-x-auto no-scrollbar min-w-0 h-full">
          {openFiles.length > 0 ? (
            openFiles.map((file) => {
              const isActive = file === activeFile;
              const isDirty = dirtyTabs.has(file);
              const filename = file.split('/').pop();
              return (
                <div
                  key={file}
                  onClick={() => onSelectFile && onSelectFile(file)}
                  onContextMenu={(e) => handleTabContextMenu(e, file)}
                  className={`group h-full px-3 border-r border-border/20 flex items-center gap-2 text-[12px] font-sans cursor-pointer transition-colors shrink-0 ${
                    isActive
                      ? 'bg-background text-foreground font-medium border-t-2 border-t-[hsl(var(--yr-accent))] shadow-2xs'
                      : 'bg-transparent text-muted-foreground hover:bg-muted/15 hover:text-foreground'
                  }`}
                >
                  {getFileIcon(filename)}
                  <span className="truncate max-w-[150px] tracking-tight">{filename}</span>

                  {/* Close button with dirty indicator */}
                  {onCloseFile && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onCloseFile(file);
                      }}
                      title={isDirty ? "Unsaved changes (auto-saving on close)" : "Close (⌘W)"}
                      className="w-4 h-4 rounded hover:bg-muted/80 flex items-center justify-center text-muted-foreground/70 hover:text-foreground transition-colors ml-0.5 cursor-pointer relative"
                    >
                      {isDirty ? (
                        <>
                          <span className="w-2 h-2 rounded-full bg-foreground/60 group-hover:hidden" />
                          <X className="w-3 h-3 hidden group-hover:block" />
                        </>
                      ) : (
                        <X className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </button>
                  )}
                </div>
              );
            })
          ) : (
            <div className="text-xs text-muted-foreground font-sans px-3 italic opacity-60">
              No files open
            </div>
          )}
        </div>

        {/* Diagnostics & Find Button */}
        <div className="flex items-center space-x-2 text-[11px] font-mono shrink-0 px-2.5">
          <button
            onClick={() => setFindWidgetOpen && setFindWidgetOpen(!findWidgetOpen)}
            title="Find in code (Ctrl+F / ⌘F)"
            className={`p-1 rounded-md transition-colors cursor-pointer ${
              findWidgetOpen ? 'bg-[hsl(var(--yr-hover))] text-foreground' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
          </button>

          {diagnosticsCount.errors > 0 && (
            <span className="flex items-center gap-1 text-destructive font-semibold cursor-pointer">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{diagnosticsCount.errors}</span>
            </span>
          )}
          {diagnosticsCount.warnings > 0 && (
            <span className="flex items-center gap-1 text-amber-500 font-semibold cursor-pointer">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{diagnosticsCount.warnings}</span>
            </span>
          )}
          {diagnosticsCount.errors === 0 && diagnosticsCount.warnings === 0 && (
            <span className="flex items-center gap-1 text-emerald-500 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>0</span>
            </span>
          )}
        </div>
      </div>

      {/* Tab Right-Click Context Menu */}
      {contextMenu.visible && (
        <div
          style={{ top: `${contextMenu.y}px`, left: `${contextMenu.x}px` }}
          className="fixed z-50 w-48 bg-[hsl(var(--yr-surface))] border border-border/50 rounded-xl shadow-xl p-1 text-xs font-sans text-foreground"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => {
              onCloseFile(contextMenu.file);
              setContextMenu({ visible: false, x: 0, y: 0, file: null });
            }}
            className="w-full px-2.5 py-1.5 rounded-lg hover:bg-[hsl(var(--yr-hover))] flex items-center justify-between cursor-pointer"
          >
            <span>Close</span>
            <kbd className="text-[10px] text-muted-foreground font-mono">⌘W</kbd>
          </button>

          <button
            onClick={() => {
              onCloseOthers && onCloseOthers(contextMenu.file);
              setContextMenu({ visible: false, x: 0, y: 0, file: null });
            }}
            className="w-full px-2.5 py-1.5 rounded-lg hover:bg-[hsl(var(--yr-hover))] flex items-center justify-between cursor-pointer"
          >
            <span>Close Others</span>
          </button>

          <button
            onClick={() => {
              onCloseAll && onCloseAll();
              setContextMenu({ visible: false, x: 0, y: 0, file: null });
            }}
            className="w-full px-2.5 py-1.5 rounded-lg hover:bg-[hsl(var(--yr-hover))] flex items-center justify-between cursor-pointer"
          >
            <span>Close All</span>
          </button>

          <div className="h-px bg-border/30 my-1" />

          <button
            onClick={async () => {
              await copyToClipboard(contextMenu.file);
              setContextMenu({ visible: false, x: 0, y: 0, file: null });
            }}
            className="w-full px-2.5 py-1.5 rounded-lg hover:bg-[hsl(var(--yr-hover))] flex items-center gap-2 cursor-pointer text-muted-foreground hover:text-foreground"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy Path</span>
          </button>
        </div>
      )}

      {/* 2. Monaco Editor / Diff Surface */}
      <div className="flex-1 min-h-0 relative bg-background">
        {/* Floating Selection AI Bar (Desktop: inline near cursor; Mobile/Tablet: sleek bottom overlay) */}
        {selectionPopover && !diffProposal && (
          <>
            {/* Desktop View */}
            <div
              style={{ top: `${selectionPopover.top}px`, left: `${selectionPopover.left}px` }}
              className="hidden md:flex absolute z-40 h-[32px] px-1.5 bg-[hsl(var(--yr-surface))] border border-border/70 rounded-lg shadow-xl items-center gap-1.5 font-sans text-xs backdrop-blur-md animate-in fade-in zoom-in-95 duration-100 shrink-0 select-none"
            >
              <button
                onClick={handleExplainSelection}
                title="Explain selected lines in simple English"
                className="h-[24px] px-2 rounded-md bg-[hsl(var(--yr-accent))] hover:brightness-105 active:scale-95 text-white font-medium text-[11px] flex items-center gap-1 shadow-2xs transition-all cursor-pointer shrink-0"
              >
                <Sparkles className="w-3 h-3" />
                <span>Explain</span>
              </button>

              <button
                onClick={handleRefactorSelection}
                title="Refactor and optimize selected code"
                className="h-[24px] px-2 rounded-md bg-muted hover:bg-muted/80 active:scale-95 text-foreground font-medium text-[11px] flex items-center gap-1 transition-all cursor-pointer shrink-0"
              >
                <Wrench className="w-3 h-3 text-[hsl(var(--yr-accent))]" />
                <span>Fix / Refactor</span>
              </button>

              <div className="h-3 w-px bg-border/40 shrink-0" />

              <form onSubmit={handleCustomSelectionSubmit} className="flex items-center gap-1 min-w-[170px] max-w-[220px]">
                <input
                  type="text"
                  placeholder="Ask about selection..."
                  value={customSelectionQuery}
                  onChange={(e) => setCustomSelectionQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setSelectionPopover(null);
                  }}
                  className="w-full bg-transparent text-[11.5px] text-foreground placeholder:text-muted-foreground/50 outline-none font-sans"
                />
                {customSelectionQuery.trim() && (
                  <button
                    type="submit"
                    className="w-5 h-5 rounded hover:bg-muted text-foreground flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <Send className="w-2.5 h-2.5" />
                  </button>
                )}
              </form>

              <div className="h-3 w-px bg-border/40 shrink-0" />

              <button
                onClick={() => setSelectionPopover(null)}
                title="Dismiss (Esc)"
                className="w-5 h-5 rounded hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            </div>

            {/* Mobile / Tablet Ultra-Minimal Floating Selection Capsule */}
            <div className="md:hidden absolute bottom-3 left-1/2 -translate-x-1/2 z-40 h-8 px-2 bg-neutral-900/90 dark:bg-neutral-900/95 border border-white/10 rounded-full shadow-2xl flex items-center gap-1.5 font-sans text-xs backdrop-blur-md animate-in fade-in slide-in-from-bottom-2 duration-150 shrink-0 select-none max-w-[94vw]">
              <span className="px-2 py-0.5 rounded-full bg-[hsl(var(--yr-accent-soft))] text-[hsl(var(--yr-accent))] font-mono text-[10.5px] font-semibold shrink-0">
                L{selectionPopover.startLine}{selectionPopover.startLine !== selectionPopover.endLine ? `–${selectionPopover.endLine}` : ''}
              </span>

              <button
                onClick={handleExplainSelection}
                className="h-6 px-2.5 rounded-full bg-[hsl(var(--yr-accent))] hover:brightness-105 active:scale-95 text-white font-medium text-[11px] flex items-center gap-1 shadow-2xs transition-all cursor-pointer shrink-0"
              >
                <Sparkles className="w-3 h-3" />
                <span>Explain</span>
              </button>

              <button
                onClick={handleRefactorSelection}
                className="h-6 px-2 rounded-full hover:bg-white/10 active:scale-95 text-neutral-300 hover:text-white font-medium text-[11px] flex items-center gap-1 transition-all cursor-pointer shrink-0"
              >
                <Wrench className="w-3 h-3 text-[hsl(var(--yr-accent))]" />
                <span>Refactor</span>
              </button>

              <div className="h-3 w-px bg-white/10 shrink-0" />

              <button
                onClick={() => setSelectionPopover(null)}
                className="w-5 h-5 rounded-full hover:bg-white/10 text-neutral-400 hover:text-neutral-200 flex items-center justify-center cursor-pointer shrink-0 active:scale-95"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </>
        )}

        {/* Floating Find & Replace Widget */}
        {findWidgetOpen && (
          <div className="absolute top-2 right-4 z-40 w-80 bg-[hsl(var(--yr-surface))] border border-border/60 rounded-xl shadow-xl p-2 font-sans text-xs space-y-1.5 backdrop-blur-xs">
            {/* Find Row */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => setShowReplace(!showReplace)}
                className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                title="Toggle Replace"
              >
                {showReplace ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              </button>

              <div className="flex-1 flex items-center gap-1 h-6 px-1.5 rounded-md bg-background border border-border/50 focus-within:border-[hsl(var(--yr-accent))]">
                <input
                  ref={findInputRef}
                  type="text"
                  placeholder="Find (Enter for next, Shift+Enter for prev)..."
                  value={findText}
                  onChange={(e) => setFindText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      if (e.shiftKey) handlePrevMatch();
                      else handleNextMatch();
                    } else if (e.key === 'Escape') {
                      setFindWidgetOpen && setFindWidgetOpen(false);
                      editorRef.current?.focus();
                    }
                  }}
                  className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground/50 outline-none"
                />

                {/* Match Case */}
                <button
                  onClick={() => setMatchCase(!matchCase)}
                  title="Match Case (Alt+C)"
                  className={`px-1 py-0.2 rounded text-[10px] font-mono cursor-pointer transition-colors ${
                    matchCase ? 'bg-[hsl(var(--yr-accent))] text-white' : 'text-muted-foreground hover:bg-muted'
                  }`}
                >
                  Aa
                </button>

                {/* Match Whole Word */}
                <button
                  onClick={() => setMatchWord(!matchWord)}
                  title="Match Whole Word (Alt+W)"
                  className={`px-1 py-0.2 rounded text-[10px] font-mono cursor-pointer transition-colors ${
                    matchWord ? 'bg-[hsl(var(--yr-accent))] text-white' : 'text-muted-foreground hover:bg-muted'
                  }`}
                >
                  \b
                </button>

                {/* Use Regex */}
                <button
                  onClick={() => setUseRegex(!useRegex)}
                  title="Use Regex (Alt+R)"
                  className={`px-1 py-0.2 rounded text-[10px] font-mono cursor-pointer transition-colors ${
                    useRegex ? 'bg-[hsl(var(--yr-accent))] text-white' : 'text-muted-foreground hover:bg-muted'
                  }`}
                >
                  .*
                </button>
              </div>

              {/* Match Counter */}
              <span className="text-[10px] font-mono text-muted-foreground whitespace-nowrap min-w-[42px] text-right">
                {findText ? (matches.length > 0 ? `${currentMatchIndex + 1} of ${matches.length}` : '0 of 0') : ''}
              </span>

              {/* Prev Match */}
              <button
                onClick={handlePrevMatch}
                disabled={!matches.length}
                title="Previous Match (Shift+Enter)"
                className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground disabled:opacity-40 cursor-pointer"
              >
                <ArrowUp className="w-3 h-3" />
              </button>

              {/* Next Match */}
              <button
                onClick={handleNextMatch}
                disabled={!matches.length}
                title="Next Match (Enter)"
                className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground disabled:opacity-40 cursor-pointer"
              >
                <ArrowDown className="w-3 h-3" />
              </button>

              {/* Close */}
              <button
                onClick={() => {
                  setFindWidgetOpen && setFindWidgetOpen(false);
                  editorRef.current?.focus();
                }}
                className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>

            {/* Replace Row */}
            {showReplace && (
              <div className="flex items-center gap-1 pl-5">
                <div className="flex-1 h-6 px-1.5 rounded-md bg-background border border-border/50 flex items-center focus-within:border-[hsl(var(--yr-accent))]">
                  <input
                    type="text"
                    placeholder="Replace..."
                    value={replaceText}
                    onChange={(e) => setReplaceText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleReplaceOne();
                    }}
                    className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground/50 outline-none"
                  />
                </div>

                <button
                  onClick={handleReplaceOne}
                  disabled={!matches.length}
                  title="Replace"
                  className="h-6 px-2 rounded-md bg-muted hover:bg-muted/80 text-foreground text-[10px] font-medium border border-border/40 disabled:opacity-40 cursor-pointer"
                >
                  Replace
                </button>

                <button
                  onClick={handleReplaceAll}
                  disabled={!matches.length}
                  title="Replace All"
                  className="h-6 px-2 rounded-md bg-muted hover:bg-muted/80 text-foreground text-[10px] font-medium border border-border/40 disabled:opacity-40 cursor-pointer"
                >
                  All
                </button>
              </div>
            )}
          </div>
        )}

        {diffProposal ? (
          <div className="flex flex-col h-full">
            <div className="h-8 px-3 border-b border-border/40 flex items-center justify-between z-10 shrink-0 bg-muted/30">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-3.5 h-3.5 text-[hsl(var(--yr-accent))]" />
                <span className="text-xs font-mono font-semibold text-foreground">
                  Diff: <span className="text-[hsl(var(--yr-accent))]">{diffProposal.filepath}</span>
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => onAcceptDiff(diffProposal)}
                  className="h-6 px-2.5 rounded-md bg-[hsl(var(--yr-accent))] hover:brightness-105 text-white text-[11px] font-semibold flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                >
                  <Check className="w-3 h-3" />
                  <span>Accept</span>
                </button>
                <button
                  onClick={onRejectDiff}
                  className="h-6 px-2 rounded-md hover:bg-muted text-destructive text-[11px] font-medium transition-colors cursor-pointer flex items-center gap-1"
                >
                  <X className="w-3 h-3" />
                  <span>Reject</span>
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0">
              <DiffEditor
                height="100%"
                theme={monacoTheme}
                language={language}
                original={diffProposal.original}
                modified={diffProposal.proposed}
                options={{
                  readOnly: true,
                  renderSideBySide: false,
                  automaticLayout: true,
                  fontSize: 13,
                  fontFamily: "'JetBrains Mono', monospace",
                  scrollBeyondLastLine: false,
                  minimap: { enabled: false }
                }}
              />
            </div>
          </div>
        ) : activeFile ? (
          <Editor
            height="100%"
            theme={monacoTheme}
            path={activeFile}
            language={language}
            value={fileContent}
            onChange={(val) => {
              isTypingRef.current = true;
              lastSyncedContentRef.current = val ?? '';
              setFileContent(val ?? '');
            }}
            onMount={handleEditorDidMount}
            options={{
              automaticLayout: true,
              fontSize: 13,
              lineHeight: 1.6,
              fontFamily: "'JetBrains Mono', monospace",
              scrollBeyondLastLine: false,
              minimap: { enabled: false },
              wordWrap: "on",
              padding: { top: 10, bottom: 10 },
              lineNumbersMinChars: 3,
              selectOnLineNumbers: true,
              contextmenu: false,
              quickSuggestions: { other: true, comments: false, strings: false },
              renderLineHighlight: "none",
              smoothScrolling: false,
              cursorBlinking: "solid",
              cursorSmoothCaretAnimation: "off",
              folding: false,
              overviewRulerLanes: 0,
              overviewRulerBorder: false,
              hideCursorInOverviewRuler: true,
              renderValidationDecorations: "off",
              maxTokenizationLineLength: 5000,
              bracketPairColorization: { enabled: false },
              links: false,
              codeLens: false,
              parameterHints: { enabled: false }
            }}
          />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center h-full text-center p-6 select-none">
            <h3 className="yr-brand text-2xl font-bold text-foreground tracking-tight">
              y-ide<span style={{ color: 'hsl(var(--yr-accent))' }}>.</span>
            </h3>
            <p className="text-xs text-muted-foreground max-w-xs mt-1.5 mb-4">
              Select a file from the explorer or create a new one to start coding.
            </p>
            <button
              onClick={onOpenSidebar}
              className="h-7 px-3.5 rounded-lg border border-border/40 bg-[hsl(var(--yr-hover))] hover:bg-muted text-foreground text-xs font-medium flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5 text-[hsl(var(--yr-accent))]" />
              <span>Open Files</span>
            </button>
          </div>
        )}
      </div>

      {/* 3. Bottom Status Bar */}
      <div className="h-6 border-t border-border/20 bg-[hsl(var(--yr-sidebar))] px-3 flex items-center justify-between text-[11px] font-sans shrink-0 text-muted-foreground select-none">
        <div className="flex items-center space-x-1.5 overflow-hidden">
          <span>workspace</span>
          {breadcrumbParts.map((part, idx) => (
            <React.Fragment key={idx}>
              <ChevronRight className="w-3 h-3 opacity-40" />
              <span className={`cursor-pointer truncate max-w-[120px] ${idx === breadcrumbParts.length - 1 ? 'text-foreground font-medium flex items-center gap-1' : 'hover:opacity-100'}`}>
                {idx === breadcrumbParts.length - 1 && getFileIcon(part)}
                <span>{part}</span>
              </span>
            </React.Fragment>
          ))}
        </div>

        {activeFile && (
          <div className="flex items-center space-x-3 font-mono text-[10.5px] text-muted-foreground/80 shrink-0">
            <span>Ln {cursorPosition.line}, Col {cursorPosition.column}</span>
            <span className="hidden sm:inline">Spaces: 4</span>
            <span className="hidden md:inline">UTF-8</span>
            <span className="hidden md:inline">LF</span>
            <span className="px-1.5 py-0.2 rounded bg-muted/60 text-foreground font-semibold uppercase text-[10px]">
              {language}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useRef } from 'react';
import Editor, { DiffEditor } from '@monaco-editor/react';
import {
  FileCode,
  Sparkles,
  Check,
  X,
  Play,
  Columns,
  ChevronRight,
  Code2,
  Terminal,
  BookOpen,
  Zap
} from 'lucide-react';

const getLanguageFromPath = (filepath) => {
  if (!filepath) return 'plaintext';
  const ext = filepath.split('.').pop().toLowerCase();
  const map = {
    py: 'python',
    js: 'javascript',
    mjs: 'javascript',
    cjs: 'javascript',
    jsx: 'javascript',
    ts: 'typescript',
    tsx: 'typescript',
    html: 'html',
    htm: 'html',
    css: 'css',
    json: 'json',
    c: 'c',
    cpp: 'cpp',
    cc: 'cpp',
    cxx: 'cpp',
    h: 'cpp',
    hpp: 'cpp',
    rs: 'rust',
    go: 'go',
    java: 'java',
    sh: 'shell',
    bash: 'shell',
    zsh: 'shell',
    md: 'markdown',
    sql: 'sql',
    yaml: 'yaml',
    yml: 'yaml',
    xml: 'xml',
    txt: 'plaintext'
  };
  return map[ext] || 'plaintext';
};

export default function CodeEditor({
  username,
  activeFile,
  openFiles = [],
  onSelectFile,
  onCloseFile,
  fileContent,
  setFileContent,
  diffProposal,
  onAcceptDiff,
  onRejectDiff,
  onRefreshTree,
  onRunCode,
  onCursorPositionChange,
  theme = 'dark'
}) {
  const editorRef = useRef(null);

  const handleEditorChange = (value) => {
    setFileContent(value ?? '');
  };

  const handleEditorDidMount = (editor, monaco) => {
    editorRef.current = editor;
    editor.onDidChangeCursorPosition((e) => {
      if (onCursorPositionChange) {
        onCursorPositionChange({
          line: e.position.lineNumber,
          column: e.position.column
        });
      }
    });
  };

  const monacoTheme = theme === 'dark' ? 'vs-dark' : 'light';
  const language = getLanguageFromPath(activeFile || diffProposal?.filepath);

  // State 1: No file selected (Clean, welcoming JarvisSpace learning canvas)
  if (!activeFile && !diffProposal) {
    return (
      <div 
        style={{
          backgroundColor: 'var(--vsc-editor-bg)',
          color: 'var(--vsc-editor-fg)'
        }}
        className="flex-1 flex flex-col items-center justify-center select-none p-6 text-center h-full min-h-0 relative overflow-hidden"
      >
        {/* Custom JarvisSpace Monogram Logo */}
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-sky-500 via-indigo-500 to-cyan-400 p-0.5 shadow-xl mb-4 flex items-center justify-center">
          <div className="w-full h-full bg-[#181818] dark:bg-[#181818] light:bg-white rounded-[14px] flex items-center justify-center">
            <svg viewBox="0 0 32 32" width="28" height="28" fill="none">
              <path d="M7 8L16 18L25 8M16 18V26" stroke="url(#jarvisG)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <defs>
                <linearGradient id="jarvisG" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#818cf8" />
                </linearGradient>
              </defs>
            </svg>
          </div>
        </div>

        <h2 className="text-base font-bold tracking-tight mb-1 font-sans">
          JarvisSpace IDE
        </h2>
        <p className="text-xs opacity-70 max-w-sm mb-6 leading-relaxed font-sans">
          Interactive coding sandbox & deep topic learning environment.
        </p>

        {/* Center Keyboard Shortcuts Grid */}
        <div className="space-y-2.5 max-w-sm w-full text-[12px] font-sans">
          <div className="flex items-center justify-between opacity-80">
            <span className="flex items-center gap-1.5">
              <Code2 className="w-3.5 h-3.5 text-sky-400" />
              <span>Show All Commands</span>
            </span>
            <div className="flex items-center space-x-1 font-mono text-[10px]">
              <span className="px-1.5 py-0.5 bg-black/20 dark:bg-[#2d2d2d] border border-black/10 dark:border-[#3c3c3c] rounded">Ctrl</span>
              <span>+</span>
              <span className="px-1.5 py-0.5 bg-black/20 dark:bg-[#2d2d2d] border border-black/10 dark:border-[#3c3c3c] rounded">Shift</span>
              <span>+</span>
              <span className="px-1.5 py-0.5 bg-black/20 dark:bg-[#2d2d2d] border border-black/10 dark:border-[#3c3c3c] rounded">P</span>
            </div>
          </div>

          <div className="flex items-center justify-between opacity-80">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Jarvis AI & Topic Tutor</span>
            </span>
            <div className="flex items-center space-x-1 font-mono text-[10px]">
              <span className="px-1.5 py-0.5 bg-black/20 dark:bg-[#2d2d2d] border border-black/10 dark:border-[#3c3c3c] rounded">Ctrl</span>
              <span>+</span>
              <span className="px-1.5 py-0.5 bg-black/20 dark:bg-[#2d2d2d] border border-black/10 dark:border-[#3c3c3c] rounded">J</span>
            </div>
          </div>

          <div className="flex items-center justify-between opacity-80">
            <span className="flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-emerald-400" />
              <span>Toggle Terminal Drawer</span>
            </span>
            <div className="flex items-center space-x-1 font-mono text-[10px]">
              <span className="px-1.5 py-0.5 bg-black/20 dark:bg-[#2d2d2d] border border-black/10 dark:border-[#3c3c3c] rounded">Ctrl</span>
              <span>+</span>
              <span className="px-1.5 py-0.5 bg-black/20 dark:bg-[#2d2d2d] border border-black/10 dark:border-[#3c3c3c] rounded">~</span>
            </div>
          </div>

          <div className="flex items-center justify-between opacity-80">
            <span className="flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5 text-blue-400" />
              <span>Save & Run Active Code</span>
            </span>
            <div className="flex items-center space-x-1 font-mono text-[10px]">
              <span className="px-1.5 py-0.5 bg-black/20 dark:bg-[#2d2d2d] border border-black/10 dark:border-[#3c3c3c] rounded">Ctrl</span>
              <span>+</span>
              <span className="px-1.5 py-0.5 bg-black/20 dark:bg-[#2d2d2d] border border-black/10 dark:border-[#3c3c3c] rounded">Enter</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // State 2: Diff Proposal Mode
  if (diffProposal) {
    return (
      <div 
        style={{
          backgroundColor: 'var(--vsc-editor-bg)',
          color: 'var(--vsc-editor-fg)'
        }}
        className="flex-1 flex flex-col h-full overflow-hidden relative min-h-0"
      >
        {/* Diff Review Bar */}
        <div 
          style={{
            backgroundColor: 'var(--vsc-sidebar-header-bg)',
            borderColor: 'var(--vsc-border)'
          }}
          className="h-9 px-3 border-b flex items-center justify-between z-10 shrink-0 select-none"
        >
          <div className="flex items-center space-x-2 min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="text-[11px] font-mono font-semibold truncate">
              Diff Review: <span className="text-sky-500 font-bold">{diffProposal.filepath}</span>
            </span>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <button
              onClick={() => onAcceptDiff(diffProposal)}
              className="h-6 px-3 rounded text-[11px] font-semibold bg-[#16825d] hover:bg-[#1bb37e] text-white flex items-center gap-1 transition-colors shadow-xs"
            >
              <Check className="w-3 h-3" />
              <span>Accept</span>
            </button>
            <button
              onClick={onRejectDiff}
              className="h-6 px-2.5 rounded text-[11px] font-medium bg-black/10 dark:bg-[#333333] hover:bg-red-500/20 text-red-500 flex items-center gap-1 transition-colors"
            >
              <X className="w-3 h-3" />
              <span>Reject</span>
            </button>
          </div>
        </div>

        {/* Monaco Diff Editor */}
        <div className="flex-1 min-h-0">
          <DiffEditor
            height="100%"
            theme={monacoTheme}
            language={getLanguageFromPath(diffProposal.filepath)}
            original={diffProposal.original}
            modified={diffProposal.proposed}
            options={{
              readOnly: true,
              renderSideBySide: false,
              automaticLayout: true,
              fontSize: 12.5,
              fontFamily: "'JetBrains Mono', 'SF Mono', Menlo, monospace",
              scrollBeyondLastLine: false,
              minimap: { enabled: false }
            }}
          />
        </div>
      </div>
    );
  }

  // Files to display in tabs
  const displayTabs = openFiles.length > 0 ? openFiles : [activeFile];
  const breadcrumbParts = activeFile ? activeFile.split('/') : [];

  // State 3: Active Code Editor
  return (
    <div 
      style={{
        backgroundColor: 'var(--vsc-editor-bg)',
        color: 'var(--vsc-editor-fg)'
      }}
      className="flex-1 flex flex-col h-full overflow-hidden relative min-h-0"
    >
      {/* Editor Tabs Bar */}
      <div 
        style={{
          backgroundColor: 'var(--vsc-tab-inactive-bg)',
          borderColor: 'var(--vsc-border)'
        }}
        className="h-[35px] border-b flex items-center justify-between z-10 shrink-0 select-none overflow-x-auto no-scrollbar"
      >
        {/* Open Files Tabs */}
        <div className="flex items-center h-full min-w-0">
          {displayTabs.map((file) => {
            const isActive = file === activeFile;
            const filename = file.split('/').pop();
            return (
              <div
                key={file}
                onClick={() => onSelectFile && onSelectFile(file)}
                style={{
                  backgroundColor: isActive ? 'var(--vsc-tab-active-bg)' : 'var(--vsc-tab-inactive-bg)',
                  color: isActive ? 'var(--vsc-tab-fg)' : 'var(--vsc-tab-muted)',
                  borderColor: 'var(--vsc-border)'
                }}
                className={`group h-full px-3 flex items-center gap-2 border-r text-xs font-mono cursor-pointer transition-colors relative ${
                  isActive ? 'font-medium' : 'hover:opacity-90'
                }`}
              >
                {/* Active Tab Top Line */}
                {isActive && (
                  <span 
                    style={{ backgroundColor: 'var(--vsc-accent)' }}
                    className="absolute top-0 left-0 right-0 h-[2px]" 
                  />
                )}
                <FileCode className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-sky-500' : 'opacity-60'}`} />
                <span className="truncate max-w-[150px]">{filename}</span>
                {onCloseFile && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseFile(file);
                    }}
                    className="w-4 h-4 rounded hover:bg-black/10 dark:hover:bg-[#333333] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity ml-1"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Top Right Run Action Button */}
        <div className="flex items-center space-x-1 px-2 shrink-0">
          <button
            onClick={() => onRunCode && onRunCode(activeFile, fileContent)}
            title="Run Code in Terminal (Ctrl+Enter)"
            style={{ backgroundColor: 'var(--vsc-accent)' }}
            className="h-6 px-2.5 rounded text-white text-[11px] font-sans font-semibold flex items-center gap-1.5 shadow-xs transition-colors hover:opacity-90"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>Run</span>
            <span className="text-[9px] opacity-75 font-mono hidden sm:inline">Ctrl+↵</span>
          </button>
        </div>
      </div>

      {/* Breadcrumbs Bar */}
      <div 
        style={{
          backgroundColor: 'var(--vsc-editor-bg)',
          borderColor: 'var(--vsc-border)'
        }}
        className="h-[22px] px-3 border-b flex items-center text-[11px] font-sans opacity-70 select-none shrink-0 space-x-1"
      >
        <span className="hover:opacity-100 cursor-pointer">workspace</span>
        {breadcrumbParts.map((part, idx) => (
          <React.Fragment key={idx}>
            <ChevronRight className="w-3 h-3 opacity-50" />
            <span className={`hover:opacity-100 cursor-pointer ${idx === breadcrumbParts.length - 1 ? 'font-medium opacity-100' : ''}`}>
              {part}
            </span>
          </React.Fragment>
        ))}
      </div>

      {/* Monaco Code Editor */}
      <div className="flex-1 min-h-0">
        <Editor
          height="100%"
          theme={monacoTheme}
          path={activeFile}
          language={language}
          value={fileContent}
          onChange={handleEditorChange}
          onMount={handleEditorDidMount}
          options={{
            automaticLayout: true,
            fontSize: 13,
            lineHeight: 1.5,
            fontFamily: "'JetBrains Mono', 'SF Mono', Menlo, Consolas, monospace",
            scrollBeyondLastLine: false,
            minimap: { enabled: false },
            wordWrap: "on",
            padding: { top: 8, bottom: 8 },
            lineNumbersMinChars: 3,
            renderLineHighlight: "all",
            smoothScrolling: true,
            cursorBlinking: "smooth",
            cursorSmoothCaretAnimation: "on"
          }}
        />
      </div>
    </div>
  );
}

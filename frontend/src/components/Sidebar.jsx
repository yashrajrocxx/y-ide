import React, { useState } from 'react';
import {
  FilePlus,
  FolderPlus,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  ArrowLeft,
  Folder,
  X
} from 'lucide-react';
import { Tooltip } from './ui/tooltip';
import FileTree from './FileTree';
import WorkspaceSearch from './WorkspaceSearch';

export default function Sidebar({
  username,
  activeFolder = '',
  sidebarTab = 'files',
  onOpenFolderPicker,
  onResetToRoot,
  fileTree = [],
  activeFile,
  onSelectFile,
  onCloseFile,
  onRefresh,
  onJumpToLine,
  onClose,
  theme = 'dark'
}) {
  const [isCreatingFile, setIsCreatingFile] = useState(false);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [workspaceOpen, setWorkspaceOpen] = useState(true);

  // Clean, professional workspace display title (e.g. "CodeLab" or "Workspace Root")
  const displayTitle = activeFolder || 'Workspace';

  // If search tab is selected in ActivityBar
  if (sidebarTab === 'search') {
    return (
      <div className="h-full w-full bg-[hsl(var(--yr-sidebar))] flex flex-col select-none text-xs font-sans overflow-hidden transition-colors">
        {onClose && (
          <div className="md:hidden h-8 px-3 flex items-center justify-between border-b border-border/30 bg-background/30 shrink-0">
            <span className="font-semibold text-xs text-foreground">Search</span>
            <button onClick={onClose} className="p-1 rounded hover:bg-muted text-muted-foreground cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        <WorkspaceSearch
          username={username}
          onSelectFile={onSelectFile}
          onJumpToLine={onJumpToLine}
        />
      </div>
    );
  }

  // Files Explorer View
  return (
    <div className="h-full w-full bg-[hsl(var(--yr-sidebar))] flex flex-col select-none text-xs font-sans overflow-hidden transition-colors border-r border-border/20">
      {/* Explorer Header */}
      <div className="h-8 px-3 flex items-center justify-between border-b border-border/20 shrink-0 text-xs font-medium bg-background/10">
        <div className="flex items-center gap-1.5 font-semibold tracking-wider text-[10px] uppercase text-muted-foreground/90">
          <span>Explorer</span>
        </div>
        
        {/* Action Icon Buttons: New File, New Folder, Refresh, Close (Mobile) */}
        <div className="flex items-center space-x-0.5">
          <Tooltip content="New File">
            <button
              onClick={() => {
                setIsCreatingFolder(false);
                setIsCreatingFile(true);
              }}
              className="w-5 h-5 rounded-[4px] flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--yr-hover))] transition-colors cursor-pointer"
            >
              <FilePlus className="w-3.5 h-3.5" />
            </button>
          </Tooltip>

          <Tooltip content="New Folder">
            <button
              onClick={() => {
                setIsCreatingFile(false);
                setIsCreatingFolder(true);
              }}
              className="w-5 h-5 rounded-[4px] flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--yr-hover))] transition-colors cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
            </button>
          </Tooltip>

          <Tooltip content="Refresh Files">
            <button
              onClick={onRefresh}
              className="w-5 h-5 rounded-[4px] flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--yr-hover))] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
            </button>
          </Tooltip>

          {onClose && (
            <button
              onClick={onClose}
              className="md:hidden w-5 h-5 rounded-[4px] flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer ml-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Workspace Section */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {/* Collapsible Workspace Header showing clean Project Name */}
        <div className="h-[22px] px-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-muted-foreground/85 border-b border-border/15 bg-muted/10 hover:bg-muted/20 transition-colors group select-none">
          <div 
            onClick={() => setWorkspaceOpen(!workspaceOpen)}
            className="flex items-center gap-1.5 flex-1 min-w-0 cursor-pointer"
          >
            <span className="w-3.5 h-3.5 shrink-0 flex items-center justify-center text-muted-foreground/70 group-hover:text-foreground/90">
              {workspaceOpen ? (
                <ChevronDown className="w-3 h-3" />
              ) : (
                <ChevronRight className="w-3 h-3" />
              )}
            </span>
            <Folder className="w-3.5 h-3.5 text-[#dcb67a] shrink-0" />
            <span className="truncate font-semibold tracking-tight text-foreground/90 text-[11.5px] normal-case">
              {displayTitle}
            </span>
          </div>

          {activeFolder && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onResetToRoot && onResetToRoot();
              }}
              title="Return to Workspace Root"
              className="opacity-0 group-hover:opacity-100 flex items-center gap-1 px-1 py-0.5 rounded text-[9.5px] hover:bg-background text-muted-foreground hover:text-[hsl(var(--yr-accent))] transition-all cursor-pointer font-sans normal-case"
            >
              <ArrowLeft className="w-2.5 h-2.5" />
              <span>Root</span>
            </button>
          )}
        </div>

        {/* Tree Container */}
        {workspaceOpen && (
          <div className="flex-1 overflow-y-auto px-0 py-0.5 no-scrollbar">
            <FileTree
              username={username}
              activeFolder={activeFolder}
              fileTree={fileTree}
              activeFile={activeFile}
              onSelectFile={onSelectFile}
              onCloseFile={onCloseFile}
              onRefresh={onRefresh}
              isCreatingFile={isCreatingFile}
              setIsCreatingFile={setIsCreatingFile}
              isCreatingFolder={isCreatingFolder}
              setIsCreatingFolder={setIsCreatingFolder}
              theme={theme}
            />
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import {
  Folder,
  FolderOpen,
  FileCode,
  FileText,
  FileJson,
  Trash2,
  ChevronRight,
  ChevronDown,
  File,
  MoreVertical,
  Edit3,
  FilePlus,
  FolderPlus,
  Terminal,
  Database,
  FileSpreadsheet,
  Image,
  Layers
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator
} from './ui/dropdown-menu';
import { writeFile, deleteFile, renameFile, createDirectory } from '../services/api';

const getFileIcon = (filename) => {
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
  if (['sql'].includes(ext)) {
    return <Database className={`${iconClass} text-purple-400`} />;
  }
  if (['sh', 'bash', 'zsh', 'bat', 'cmd', 'ps1'].includes(ext)) {
    return <Terminal className={`${iconClass} text-lime-400`} />;
  }
  if (['csv', 'tsv'].includes(ext)) {
    return <FileSpreadsheet className={`${iconClass} text-emerald-500`} />;
  }
  if (['png', 'jpg', 'jpeg', 'svg', 'gif', 'webp', 'ico'].includes(ext)) {
    return <Image className={`${iconClass} text-indigo-400`} />;
  }
  if (['env', 'yaml', 'yml', 'toml', 'ini', 'cfg', 'config'].includes(ext)) {
    return <Layers className={`${iconClass} text-rose-400`} />;
  }
  return <File className={`${iconClass} text-muted-foreground/75`} />;
};

const getDefaultFileContent = (filename) => {
  return '';
};

// Build a clean hierarchical tree from flat list
function buildNestedTree(flatItems) {
  const root = { children: [] };
  const map = { "": root };

  const validItems = (flatItems || []).filter(item => {
    const name = item.name || '';
    return !name.startsWith('.y-ai') && !name.startsWith('.y-ide') && name !== '.DS_Store';
  });

  // First create directory map
  validItems.forEach(item => {
    const p = item.rel_path || item.path;
    if (item.type === 'directory') {
      map[p] = { ...item, children: [] };
    }
  });

  // Then attach items to parents
  validItems.forEach(item => {
    const p = item.rel_path || item.path;
    const parts = p.split('/');
    const parentPath = parts.slice(0, -1).join('/');
    const node = map[p] || { ...item };

    if (map[parentPath]) {
      map[parentPath].children.push(node);
    } else {
      root.children.push(node);
    }
  });

  return root.children;
}

export default function FileTree({
  username,
  activeFolder = '',
  fileTree = [],
  activeFile,
  onSelectFile,
  onCloseFile,
  onRefresh,
  isCreatingFile,
  setIsCreatingFile,
  isCreatingFolder,
  setIsCreatingFolder,
  theme = 'dark'
}) {
  const [newItemName, setNewItemName] = useState('');
  const [expandedFolders, setExpandedFolders] = useState({});
  const [selectedFolder, setSelectedFolder] = useState(null); // Target folder for creation
  const [renamingItem, setRenamingItem] = useState(null); // Item currently being renamed
  const [renameValue, setRenameValue] = useState('');

  // Auto-expand all folders by default on initial file tree load
  useEffect(() => {
    if (fileTree && fileTree.length > 0) {
      setExpandedFolders(prev => {
        const next = { ...prev };
        fileTree.forEach(item => {
          if (item.type === 'directory') {
            const p = item.rel_path || item.path;
            if (next[p] === undefined) {
              next[p] = true;
            }
          }
        });
        return next;
      });
    }
  }, [fileTree]);

  // Auto expand selected folder when creating
  useEffect(() => {
    if ((isCreatingFile || isCreatingFolder) && selectedFolder) {
      setExpandedFolders(prev => ({ ...prev, [selectedFolder]: true }));
    }
  }, [isCreatingFile, isCreatingFolder, selectedFolder]);

  const toggleFolder = (item) => {
    const p = item.rel_path || item.path;
    setExpandedFolders(prev => {
      const currentlyExpanded = prev[p] !== false;
      return { ...prev, [p]: !currentlyExpanded };
    });
  };

  const handleCreate = async (e) => {
    e?.preventDefault();
    const name = newItemName.trim();
    if (!name || !username) return;

    let targetPath = name;
    if (selectedFolder) {
      targetPath = `${selectedFolder}/${name}`;
    } else if (activeFolder) {
      targetPath = `${activeFolder}/${name}`;
    }

    try {
      if (isCreatingFolder) {
        await createDirectory(username, targetPath);
        if (setIsCreatingFolder) setIsCreatingFolder(false);
      } else {
        const initialContent = getDefaultFileContent(name);
        await writeFile(username, targetPath, initialContent);
        if (setIsCreatingFile) setIsCreatingFile(false);
        if (onSelectFile) onSelectFile(targetPath);
      }
      setNewItemName('');
      onRefresh && onRefresh();
    } catch (err) {
      alert("Error: " + err.message);
    }
  };

  const handleDeleteItem = async (filepath, isFolder, e) => {
    e?.stopPropagation();
    const typeLabel = isFolder ? 'folder and all its contents' : 'file';
    if (!confirm(`Are you sure you want to delete this ${typeLabel} (${filepath})?`)) return;

    try {
      await deleteFile(username, filepath);
      if (activeFile === filepath && onSelectFile) {
        onSelectFile(null);
      }
      if (onCloseFile) {
        onCloseFile(filepath);
      }
      if (selectedFolder === filepath) {
        setSelectedFolder(null);
      }
      onRefresh && onRefresh();
    } catch (err) {
      alert("Error deleting: " + err.message);
    }
  };

  const startRenaming = (item, e) => {
    e?.stopPropagation();
    setRenamingItem(item);
    setRenameValue(item.name);
  };

  const handleRenameSubmit = async (e) => {
    e?.preventDefault();
    if (!renamingItem || !renameValue.trim() || renameValue.trim() === renamingItem.name) {
      setRenamingItem(null);
      return;
    }

    const parts = renamingItem.path.split('/');
    parts[parts.length - 1] = renameValue.trim();
    const newPath = parts.join('/');

    try {
      await renameFile(username, renamingItem.path, newPath);
      if (activeFile === renamingItem.path && onSelectFile) {
        onSelectFile(newPath);
      }
      setRenamingItem(null);
      onRefresh && onRefresh();
    } catch (err) {
      alert("Error renaming: " + err.message);
    }
  };

  const isCreating = isCreatingFile || isCreatingFolder;
  const hierarchicalTree = buildNestedTree(fileTree);

  const renderInlineCreateInput = (depth = 0) => (
    <form 
      onSubmit={handleCreate} 
      style={{ paddingLeft: `${4 + depth * 12}px` }}
      className="h-[22px] pr-2 flex items-center w-full shrink-0"
    >
      <div className="flex items-center gap-1 px-1.5 h-full w-full rounded-[2px] bg-background border border-[hsl(var(--yr-accent))] shadow-xs">
        <span className="w-3.5 shrink-0 flex items-center justify-center">
          {isCreatingFolder ? (
            <Folder className="w-3.5 h-3.5 text-[#dcb67a] shrink-0" />
          ) : (
            <FileCode className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          )}
        </span>
        <input
          type="text"
          placeholder={isCreatingFolder ? "folder_name" : "filename.ext"}
          value={newItemName}
          onChange={(e) => setNewItemName(e.target.value)}
          autoFocus
          className="flex-1 min-w-0 bg-transparent text-[11.5px] font-mono outline-none text-foreground placeholder:text-muted-foreground/40"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              if (setIsCreatingFile) setIsCreatingFile(false);
              if (setIsCreatingFolder) setIsCreatingFolder(false);
            }
          }}
          onBlur={() => {
            if (!newItemName.trim()) {
              if (setIsCreatingFile) setIsCreatingFile(false);
              if (setIsCreatingFolder) setIsCreatingFolder(false);
            }
          }}
        />
      </div>
    </form>
  );

  const renderTree = (items, depth = 0) => {
    return items.map((item) => {
      const isSelected = activeFile === item.path;
      const isFolder = item.type === 'directory';
      const itemKey = item.rel_path || item.path;
      const isExpanded = expandedFolders[itemKey] !== false; // Default open
      const isTargetFolder = selectedFolder === item.path;
      const isCurrentlyRenaming = renamingItem && renamingItem.path === item.path;

      if (isCurrentlyRenaming) {
        return (
          <div key={item.path} style={{ paddingLeft: `${4 + depth * 12}px` }} className="pr-2 py-0.5">
            <form onSubmit={handleRenameSubmit} className="h-[22px] px-1.5 rounded-[2px] flex items-center gap-1.5 bg-background border border-[hsl(var(--yr-accent))] shadow-xs w-full">
              {isFolder ? <Folder className="w-3.5 h-3.5 text-[#dcb67a] shrink-0" /> : getFileIcon(item.name)}
              <input
                type="text"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                autoFocus
                className="flex-1 min-w-0 bg-transparent text-[11.5px] font-mono outline-none text-foreground"
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setRenamingItem(null);
                }}
                onBlur={handleRenameSubmit}
              />
            </form>
          </div>
        );
      }

      return (
        <div key={item.path} className="select-none text-[12px] font-sans">
          <div
            onClick={() => {
              if (isFolder) {
                toggleFolder(item);
                if (setSelectedFolder) setSelectedFolder(item.path);
              } else {
                onSelectFile(item.path);
              }
            }}
            style={{ paddingLeft: `${4 + depth * 12}px` }}
            className={`group h-[22px] w-full flex items-center justify-between pr-1.5 cursor-pointer transition-colors ${
              isSelected
                ? 'bg-muted/40 text-foreground font-medium border-l-2 border-[hsl(var(--yr-accent))]'
                : 'text-foreground/80 hover:bg-muted/20 hover:text-foreground'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0 flex-1 truncate">
              {/* Chevron slot (exact 14px width container for perfect column alignment) */}
              {isFolder ? (
                <span className="w-3.5 h-3.5 shrink-0 flex items-center justify-center text-muted-foreground/70 group-hover:text-foreground/90 transition-transform">
                  {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                </span>
              ) : (
                <span className="w-3.5 h-3.5 shrink-0" />
              )}

              {/* Icon slot */}
              <span className="w-3.5 h-3.5 shrink-0 flex items-center justify-center">
                {isFolder ? (
                  isExpanded ? (
                    <FolderOpen className="w-3.5 h-3.5 text-[#e5a93b] shrink-0" />
                  ) : (
                    <Folder className="w-3.5 h-3.5 text-[#dcb67a] shrink-0" />
                  )
                ) : (
                  getFileIcon(item.name)
                )}
              </span>

              {/* Name */}
              <span className="truncate tracking-tight flex-1 font-normal text-[12px]" title={item.name}>
                {item.name}
              </span>
            </div>

            {/* 3-Dots Action Menu for Folders and Files */}
            <div className="flex items-center space-x-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    onClick={(e) => e.stopPropagation()}
                    className="w-4 h-4 flex items-center justify-center rounded hover:bg-background/80 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    title="Actions"
                  >
                    <MoreVertical className="w-3 h-3" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44 text-xs bg-[hsl(var(--yr-surface))] border-border/50 shadow-xl p-1">
                  {isFolder && (
                    <>
                      <DropdownMenuItem
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedFolder(item.path);
                          setExpandedFolders(prev => ({ ...prev, [itemKey]: true }));
                          setIsCreatingFolder(false);
                          setIsCreatingFile(true);
                        }}
                        className="gap-2 cursor-pointer font-medium"
                      >
                        <FilePlus className="w-3.5 h-3.5 text-muted-foreground" />
                        <span>New File Inside...</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedFolder(item.path);
                          setExpandedFolders(prev => ({ ...prev, [itemKey]: true }));
                          setIsCreatingFile(false);
                          setIsCreatingFolder(true);
                        }}
                        className="gap-2 cursor-pointer font-medium"
                      >
                        <FolderPlus className="w-3.5 h-3.5 text-muted-foreground" />
                        <span>New Folder Inside...</span>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator className="bg-border/30" />
                    </>
                  )}
                  <DropdownMenuItem
                    onClick={(e) => startRenaming(item, e)}
                    className="gap-2 cursor-pointer font-medium"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>Rename</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={(e) => handleDeleteItem(item.path, isFolder, e)}
                    className="gap-2 cursor-pointer text-destructive focus:text-destructive font-medium"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* If creating inside this specific folder, render input here */}
          {isFolder && isExpanded && isCreating && isTargetFolder && (
            <div className="py-0.5">
              {renderInlineCreateInput(depth + 1)}
            </div>
          )}

          {/* Render children */}
          {isFolder && isExpanded && item.children && item.children.length > 0 && (
            <div className="relative">
              {renderTree(item.children, depth + 1)}
            </div>
          )}
        </div>
      );
    });
  };

  return (
    <div 
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setSelectedFolder(null);
        }
      }}
      className="flex flex-col h-full select-none overflow-hidden shrink-0"
    >
      {/* If creating at root (no folder selected), render input at top */}
      {isCreating && !selectedFolder && renderInlineCreateInput(0)}

      {/* Tree Items List */}
      <div className="flex-1 overflow-y-auto py-0.5 space-y-0 no-scrollbar">
        {hierarchicalTree && hierarchicalTree.length > 0 ? (
          renderTree(hierarchicalTree)
        ) : !isCreating ? (
          <div className="py-6 text-center text-muted-foreground/60 text-xs font-sans">
            {activeFolder ? `Folder '${activeFolder}' is empty` : 'No files in workspace'}
          </div>
        ) : null}
      </div>
    </div>
  );
}

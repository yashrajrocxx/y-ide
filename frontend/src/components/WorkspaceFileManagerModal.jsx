import React, { useState, useEffect } from 'react';
import {
  Folder,
  FolderOpen,
  FolderPlus,
  FilePlus,
  FileCode,
  FileText,
  FileJson,
  File,
  Trash2,
  Search,
  X,
  Check,
  Grid,
  List as ListIcon,
  ChevronRight,
  HardDrive,
  RefreshCw
} from 'lucide-react';
import { fetchFileTree, writeFile, deleteFile, createDirectory } from '../services/api';

const getFileIcon = (filename, isFolder = false, size = "w-4 h-4") => {
  if (isFolder) return <Folder className={`${size} text-[hsl(var(--yr-accent))] shrink-0`} />;
  const ext = filename.split('.').pop().toLowerCase();
  if (['js', 'jsx', 'mjs', 'cjs'].includes(ext)) return <FileCode className={`${size} text-yellow-500 shrink-0`} />;
  if (['ts', 'tsx'].includes(ext)) return <FileCode className={`${size} text-sky-500 shrink-0`} />;
  if (['py'].includes(ext)) return <FileCode className={`${size} text-emerald-500 shrink-0`} />;
  if (['html', 'htm'].includes(ext)) return <FileCode className={`${size} text-orange-500 shrink-0`} />;
  if (['css', 'scss'].includes(ext)) return <FileCode className={`${size} text-cyan-500 shrink-0`} />;
  if (['json'].includes(ext)) return <FileJson className={`${size} text-amber-500 shrink-0`} />;
  if (['md', 'txt'].includes(ext)) return <FileText className={`${size} text-blue-400 shrink-0`} />;
  return <File className={`${size} text-muted-foreground shrink-0`} />;
};

const formatBytes = (bytes) => {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};

export default function WorkspaceFileManagerModal({
  isOpen,
  onClose,
  username,
  onSelectFile,
  onRefreshParent
}) {
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'grid'
  const [currentPath, setCurrentPath] = useState('');
  const [allFiles, setAllFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isCreatingFile, setIsCreatingFile] = useState(false);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newItemName, setNewItemName] = useState('');

  const loadFullWorkspace = async () => {
    if (!username) return;
    try {
      setLoading(true);
      const tree = await fetchFileTree(username, "");
      setAllFiles(tree || []);
    } catch (err) {
      console.error("Error loading workspace files:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadFullWorkspace();
      setQuery('');
      setIsCreatingFile(false);
      setIsCreatingFolder(false);
      setNewItemName('');
    }
  }, [isOpen, username]);

  // Get items in currentPath directory
  const getDirectoryItems = () => {
    let items = allFiles || [];
    if (query.trim()) {
      return items.filter(f => f.path.toLowerCase().includes(query.toLowerCase()));
    }
    
    if (!currentPath) {
      return items.filter(f => !f.path.includes('/'));
    }

    return items.filter(f => {
      if (f.path.startsWith(currentPath + '/')) {
        const sub = f.path.slice(currentPath.length + 1);
        return !sub.includes('/');
      }
      return false;
    });
  };

  const items = getDirectoryItems();
  const breadcrumbParts = currentPath ? currentPath.split('/') : [];

  const handleCreate = async (e) => {
    e?.preventDefault();
    const name = newItemName.trim();
    if (!name || !username) return;

    const fullPath = currentPath ? `${currentPath}/${name}` : name;
    try {
      if (isCreatingFolder) {
        await createDirectory(username, fullPath);
        setIsCreatingFolder(false);
      } else {
        await writeFile(username, fullPath, "");
        setIsCreatingFile(false);
        onSelectFile && onSelectFile(fullPath);
      }
      setNewItemName('');
      await loadFullWorkspace();
      onRefreshParent && onRefreshParent();
    } catch (err) {
      alert("Error: " + err.message);
    }
  };

  const handleDelete = async (filepath, e) => {
    e?.stopPropagation();
    if (!confirm(`Delete ${filepath}?`)) return;
    try {
      await deleteFile(username, filepath);
      await loadFullWorkspace();
      onRefreshParent && onRefreshParent();
    } catch (err) {
      alert("Error deleting: " + err.message);
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 font-sans select-none"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl h-[80vh] max-h-[580px] bg-[hsl(var(--yr-surface))] border border-border/60 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
      >
        {/* 1. Header Toolbar */}
        <div className="h-12 px-4 border-b border-border/40 flex items-center justify-between bg-muted/20 shrink-0">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-[hsl(var(--yr-accent))]" />
            <span className="font-semibold text-sm text-foreground">File Manager</span>
            <span className="text-xs text-muted-foreground font-mono">({username})</span>
          </div>

          <div className="flex items-center gap-2">
            {/* Search Input */}
            <div className="flex items-center gap-1.5 h-7 px-2.5 rounded-lg bg-background border border-border/40 text-xs text-foreground">
              <Search className="w-3.5 h-3.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search files..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="bg-transparent outline-none text-xs w-28 sm:w-40 placeholder:text-muted-foreground/60"
              />
              {query && (
                <button onClick={() => setQuery('')} className="text-muted-foreground hover:text-foreground">
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center rounded-lg border border-border/40 p-0.5 bg-background">
              <button
                onClick={() => setViewMode('list')}
                className={`p-1 rounded ${viewMode === 'list' ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
              >
                <ListIcon className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1 rounded ${viewMode === 'grid' ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
              >
                <Grid className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 2. Actions & Navigation Bar */}
        <div className="h-10 px-4 border-b border-border/30 flex items-center justify-between bg-muted/10 shrink-0 text-xs">
          {/* Breadcrumbs */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-1">
            <button
              onClick={() => setCurrentPath('')}
              className={`hover:underline font-medium ${!currentPath ? 'text-[hsl(var(--yr-accent))] font-semibold' : 'text-muted-foreground hover:text-foreground'}`}
            >
              workspace
            </button>
            {breadcrumbParts.map((part, idx) => {
              const full = breadcrumbParts.slice(0, idx + 1).join('/');
              const isLast = idx === breadcrumbParts.length - 1;
              return (
                <React.Fragment key={full}>
                  <ChevronRight className="w-3 h-3 text-muted-foreground/40 shrink-0" />
                  <button
                    onClick={() => setCurrentPath(full)}
                    className={`hover:underline truncate max-w-[120px] ${isLast ? 'text-[hsl(var(--yr-accent))] font-semibold' : 'text-muted-foreground hover:text-foreground'}`}
                  >
                    {part}
                  </button>
                </React.Fragment>
              );
            })}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => { setIsCreatingFolder(false); setIsCreatingFile(true); }}
              className="h-7 px-2.5 rounded-lg bg-background hover:bg-muted border border-border/50 text-foreground font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
            >
              <FilePlus className="w-3.5 h-3.5 text-sky-500" />
              <span>New File</span>
            </button>

            <button
              onClick={() => { setIsCreatingFile(false); setIsCreatingFolder(true); }}
              className="h-7 px-2.5 rounded-lg bg-background hover:bg-muted border border-border/50 text-foreground font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
            >
              <FolderPlus className="w-3.5 h-3.5 text-[hsl(var(--yr-accent))]" />
              <span>New Folder</span>
            </button>

            <button
              onClick={loadFullWorkspace}
              title="Refresh Files"
              className="w-7 h-7 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 3. Inline Creator Form */}
        {(isCreatingFile || isCreatingFolder) && (
          <form onSubmit={handleCreate} className="p-3 border-b border-border/40 bg-muted/20 flex items-center gap-2">
            {isCreatingFolder ? <Folder className="w-4 h-4 text-[hsl(var(--yr-accent))]" /> : <FileCode className="w-4 h-4 text-sky-500" />}
            <input
              type="text"
              placeholder={isCreatingFolder ? "folder_name..." : "file_name.py..."}
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              autoFocus
              className="flex-1 h-7 px-2 text-xs font-mono border border-[hsl(var(--yr-accent))] rounded-lg outline-none bg-background text-foreground"
            />
            <button
              type="submit"
              className="h-7 px-3 rounded-lg bg-[hsl(var(--yr-accent))] hover:brightness-105 text-white font-medium text-xs flex items-center gap-1 shadow-2xs cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Create</span>
            </button>
            <button
              type="button"
              onClick={() => { setIsCreatingFile(false); setIsCreatingFolder(false); }}
              className="h-7 px-2.5 rounded-lg hover:bg-muted text-muted-foreground text-xs cursor-pointer"
            >
              Cancel
            </button>
          </form>
        )}

        {/* 4. Files List / Grid View */}
        <div className="flex-1 overflow-y-auto p-3 no-scrollbar">
          {items.length > 0 ? (
            viewMode === 'list' ? (
              <div className="space-y-1">
                <div className="grid grid-cols-12 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border/20">
                  <span className="col-span-7">Name</span>
                  <span className="col-span-2">Type</span>
                  <span className="col-span-2 text-right">Size</span>
                  <span className="col-span-1 text-right">Actions</span>
                </div>

                {items.map((item) => {
                  const isFolder = item.type === 'directory';
                  return (
                    <div
                      key={item.path}
                      onClick={() => {
                        if (isFolder) setCurrentPath(item.path);
                        else {
                          onSelectFile && onSelectFile(item.path);
                          onClose();
                        }
                      }}
                      className="group grid grid-cols-12 items-center px-3 py-2 rounded-xl hover:bg-[hsl(var(--yr-hover))] cursor-pointer transition-colors text-xs text-foreground/90 border border-transparent hover:border-border/30"
                    >
                      <div className="col-span-7 flex items-center gap-2 min-w-0 pr-2">
                        {getFileIcon(item.name, isFolder)}
                        <span className="truncate font-medium">{item.name}</span>
                      </div>

                      <div className="col-span-2 text-muted-foreground text-[11px] font-mono">
                        {isFolder ? 'Folder' : item.name.split('.').pop() || 'file'}
                      </div>

                      <div className="col-span-2 text-right text-muted-foreground text-[11px] font-mono">
                        {isFolder ? '—' : formatBytes(item.size)}
                      </div>

                      <div className="col-span-1 flex items-center justify-end">
                        <button
                          onClick={(e) => handleDelete(item.path, e)}
                          className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-background text-muted-foreground hover:text-destructive transition-all cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Grid View */
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {items.map((item) => {
                  const isFolder = item.type === 'directory';
                  return (
                    <div
                      key={item.path}
                      onClick={() => {
                        if (isFolder) setCurrentPath(item.path);
                        else {
                          onSelectFile && onSelectFile(item.path);
                          onClose();
                        }
                      }}
                      className="group relative p-3.5 rounded-2xl bg-card border border-border/40 hover:border-border/80 hover:bg-[hsl(var(--yr-hover))] cursor-pointer flex flex-col items-center justify-center text-center transition-all shadow-2xs"
                    >
                      <div className="mb-2">
                        {getFileIcon(item.name, isFolder, "w-8 h-8")}
                      </div>
                      <div className="w-full truncate text-xs font-medium text-foreground">
                        {item.name}
                      </div>
                      <div className="text-[10px] text-muted-foreground font-mono mt-0.5">
                        {isFolder ? 'folder' : formatBytes(item.size)}
                      </div>

                      <button
                        onClick={(e) => handleDelete(item.path, e)}
                        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1 rounded-md bg-background/80 hover:bg-background text-muted-foreground hover:text-destructive shadow-xs transition-all"
                        title="Delete"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 text-muted-foreground text-xs space-y-2">
              <FolderOpen className="w-8 h-8 opacity-40 text-[hsl(var(--yr-accent))]" />
              <p>This folder is empty.</p>
              <button
                onClick={() => setIsCreatingFile(true)}
                className="h-7 px-3 rounded-lg bg-[hsl(var(--yr-hover))] hover:bg-muted text-foreground border border-border/50 cursor-pointer"
              >
                + Create a File
              </button>
            </div>
          )}
        </div>

        {/* 5. Footer Summary Bar */}
        <div className="h-8 px-4 border-t border-border/30 bg-muted/20 flex items-center justify-between text-[11px] font-mono text-muted-foreground shrink-0">
          <span>{items.length} items</span>
          <span>Path: ~/Y-IDE/{username}/{currentPath}</span>
        </div>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { Folder, FolderPlus, Check, X, ArrowRight, HardDrive, Search, FolderTree } from 'lucide-react';
import { listFolders, createDirectory } from '../services/api';

export default function FolderProjectPickerModal({
  isOpen,
  onClose,
  username,
  currentFolder = '',
  onSelectFolder
}) {
  const [folders, setFolders] = useState([]);
  const [newFolderName, setNewFolderName] = useState('');
  const [loading, setLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [filterQuery, setFilterQuery] = useState('');

  const loadFolders = async () => {
    if (!username) return;
    try {
      setLoading(true);
      const list = await listFolders(username);
      setFolders(list || []);
    } catch (err) {
      console.error("Error loading folders:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadFolders();
      setNewFolderName('');
      setFilterQuery('');
      setIsCreating(false);
    }
  }, [isOpen, username]);

  const handleCreate = async (e) => {
    e?.preventDefault();
    const name = newFolderName.trim();
    if (!name || !username) return;
    try {
      await createDirectory(username, name);
      onSelectFolder(name);
      onClose();
    } catch (err) {
      alert("Error creating folder: " + err.message);
    }
  };

  const filteredFolders = folders.filter(f => 
    f.name.toLowerCase().includes(filterQuery.toLowerCase()) ||
    f.path.toLowerCase().includes(filterQuery.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <div 
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[hsl(var(--yr-surface))] border border-border/60 rounded-2xl shadow-2xl overflow-hidden font-sans text-xs flex flex-col"
      >
        {/* Header */}
        <div className="h-11 px-4 border-b border-border/40 flex items-center justify-between bg-muted/20">
          <div className="flex items-center gap-2">
            <FolderTree className="w-4 h-4 text-[hsl(var(--yr-accent))]" />
            <span className="font-semibold text-sm text-foreground">Open Project</span>
          </div>
          <button 
            onClick={onClose}
            className="p-1 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Input */}
        <div className="p-3 pb-1">
          <div className="flex items-center gap-2 h-8 px-2.5 rounded-lg bg-background border border-border/40 text-xs">
            <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <input
              type="text"
              placeholder="Search projects in workspace..."
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              className="flex-1 bg-transparent text-foreground placeholder:text-muted-foreground/60 outline-none text-xs"
            />
            {filterQuery && (
              <button onClick={() => setFilterQuery('')} className="text-muted-foreground hover:text-foreground">
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Folder List */}
        <div className="p-3 space-y-1.5 max-h-64 overflow-y-auto no-scrollbar">
          <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-1 mb-1">
            Projects ({username})
          </div>

          {filteredFolders.map((f) => {
            const isCurrent = f.path === currentFolder;
            const isRoot = !f.path;
            return (
              <div
                key={f.path}
                onClick={() => {
                  onSelectFolder(f.path);
                  onClose();
                }}
                className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                  isCurrent
                    ? 'bg-[hsl(var(--yr-hover))] text-foreground font-medium border-border/60 shadow-2xs'
                    : 'bg-card text-foreground/80 hover:bg-[hsl(var(--yr-hover))] border-border/30'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Folder className={`w-4 h-4 shrink-0 ${isCurrent ? 'text-[hsl(var(--yr-accent))]' : 'text-muted-foreground'}`} />
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-xs text-foreground">
                      {isRoot ? 'Root Workspace (All Projects)' : f.name || f.path}
                    </div>
                    <div className="text-[10px] text-muted-foreground font-mono truncate">
                      ~/Y-IDE/{username}/{f.path}
                    </div>
                  </div>
                </div>

                {isCurrent ? (
                  <span className="px-2 py-0.5 rounded-full bg-muted text-foreground text-[10px] font-bold">
                    Active
                  </span>
                ) : (
                  <ArrowRight className="w-3.5 h-3.5 text-muted-foreground opacity-60" />
                )}
              </div>
            );
          })}
        </div>

        {/* Create New Folder Section */}
        <div className="p-3 border-t border-border/40 bg-muted/10">
          {isCreating ? (
            <form onSubmit={handleCreate} className="flex items-center gap-1.5">
              <input
                type="text"
                placeholder="new_project_name..."
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                autoFocus
                className="flex-1 h-7 px-2.5 text-xs font-mono border border-[hsl(var(--yr-accent))] rounded-lg outline-none bg-background text-foreground"
              />
              <button
                type="submit"
                className="h-7 px-3 rounded-lg bg-[hsl(var(--yr-accent))] hover:brightness-105 text-white font-medium text-xs flex items-center gap-1 cursor-pointer shadow-2xs"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Create</span>
              </button>
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="h-7 px-2 rounded-lg hover:bg-muted text-muted-foreground text-xs cursor-pointer"
              >
                Cancel
              </button>
            </form>
          ) : (
            <button
              onClick={() => setIsCreating(true)}
              className="w-full h-8 rounded-xl bg-background hover:bg-muted border border-border/60 text-foreground text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
            >
              <FolderPlus className="w-3.5 h-3.5 text-[hsl(var(--yr-accent))]" />
              <span>Create New Project</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { Folder, FolderPlus, Check, X, ArrowRight, Clock, HardDrive } from 'lucide-react';
import { listWorkspaces, createWorkspace } from '../services/api';

export default function ProjectManagerModal({
  isOpen,
  onClose,
  currentWorkspace,
  onSwitchWorkspace
}) {
  const [workspaces, setWorkspaces] = useState([]);
  const [newProjName, setNewProjName] = useState('');
  const [loading, setLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const loadWorkspaces = async () => {
    try {
      setLoading(true);
      const list = await listWorkspaces();
      setWorkspaces(list || []);
    } catch (err) {
      console.error("Error loading workspaces:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadWorkspaces();
      setNewProjName('');
      setIsCreating(false);
    }
  }, [isOpen]);

  const handleCreate = async (e) => {
    e?.preventDefault();
    const name = newProjName.trim();
    if (!name) return;
    try {
      await createWorkspace(name);
      onSwitchWorkspace(name);
      onClose();
    } catch (err) {
      alert("Error creating project: " + err.message);
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[hsl(var(--yr-surface))] border border-border/60 rounded-2xl shadow-2xl overflow-hidden font-sans text-xs flex flex-col"
      >
        {/* Header */}
        <div className="h-11 px-4 border-b border-border/40 flex items-center justify-between bg-muted/20">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-[hsl(var(--yr-accent))]" />
            <span className="font-semibold text-sm text-foreground">Workspace Projects</span>
          </div>
          <button 
            onClick={onClose}
            className="p-1 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Project List */}
        <div className="p-3 space-y-1.5 max-h-64 overflow-y-auto no-scrollbar">
          <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-1 mb-1">
            Available Workspaces
          </div>

          {workspaces.map((ws) => {
            const isCurrent = ws.name === currentWorkspace;
            return (
              <div
                key={ws.name}
                onClick={() => {
                  onSwitchWorkspace(ws.name);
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
                    <div className="truncate font-medium text-xs text-foreground">{ws.name}</div>
                    <div className="text-[10px] text-muted-foreground font-mono truncate">{ws.path}</div>
                  </div>
                </div>

                {isCurrent ? (
                  <span className="px-2 py-0.5 rounded-full bg-[hsl(var(--yr-accent-soft))] text-[hsl(var(--yr-accent))] text-[10px] font-bold">
                    Active
                  </span>
                ) : (
                  <ArrowRight className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100" />
                )}
              </div>
            );
          })}
        </div>

        {/* Create New Project Section */}
        <div className="p-3 border-t border-border/40 bg-muted/10">
          {isCreating ? (
            <form onSubmit={handleCreate} className="flex items-center gap-1.5">
              <input
                type="text"
                placeholder="project_name..."
                value={newProjName}
                onChange={(e) => setNewProjName(e.target.value)}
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

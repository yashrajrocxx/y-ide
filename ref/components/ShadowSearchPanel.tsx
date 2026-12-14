import { useState, memo, useMemo } from 'react'
import { Globe, Database, ChevronRight, Brain, Search, Youtube, Terminal, FileText, Zap, Cpu, BookOpen, Layers } from 'lucide-react'
import { Citation } from '../lib/sessions'

const ShadowSearchPanel = memo(function ShadowSearchPanel({
  toolsUsed,
  citations,
  isDarkMode,
}: {
  toolsUsed?: string[];
  citations?: Citation[];
  isDarkMode: boolean;
}) {
  const [isOpen, setIsOpen] = useState(true);
  const isDark = isDarkMode !== false;

  const totalItems = (toolsUsed?.length || 0) + (citations?.length || 0);

  // Group toolsUsed into Memory recalls and System/Tool Executions
  const { memoryItems, actionItems } = useMemo(() => {
    const mems: string[] = [];
    const acts: string[] = [];
    if (toolsUsed) {
      toolsUsed.forEach(t => {
        if (t.startsWith('Memory')) {
          mems.push(t);
        } else {
          acts.push(t);
        }
      });
    }
    return { memoryItems: mems, actionItems: acts };
  }, [toolsUsed]);

  if ((!toolsUsed || toolsUsed.length === 0) && (!citations || citations.length === 0)) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-8 px-4 border border-dashed border-border/40 rounded-xl bg-black/[0.01] dark:bg-white/[0.01]">
        <Search size={16} strokeWidth={1.5} className="text-muted-foreground/40 mb-2 animate-pulse" />
        <span className="text-xs font-medium text-muted-foreground/80 font-sans">No background shadow search active</span>
        <span className="text-[11px] text-muted-foreground/50 mt-0.5 font-sans">Memory recall, tool executions, and web citations will appear here automatically.</span>
      </div>
    );
  }

  return (
    <div className="w-full font-sans transition-all duration-300">
      {/* Sleek Source Summary Toggle (No Border, No Duplicate Title) */}
      <div className="flex items-center justify-between gap-2 pb-1 select-none">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="group inline-flex items-center gap-2 -ml-1.5 px-1.5 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-all text-left outline-none cursor-pointer text-xs text-muted-foreground hover:text-foreground"
        >
          <span className="font-medium text-[12px] font-sans text-foreground/80 group-hover:text-foreground transition-colors">
            {totalItems} {totalItems === 1 ? 'active grounding source' : 'active grounding sources'}
          </span>
          <ChevronRight size={13} strokeWidth={1.5} className={`text-muted-foreground/60 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ml-0.5 ${isOpen ? 'rotate-90' : 'rotate-0'}`} />
        </button>
      </div>
      
      {/* Expanded Container with Unified Architectural Line */}
      <div className={`grid transition-all duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] ${isOpen ? 'grid-rows-[1fr] opacity-100 mt-1' : 'grid-rows-[0fr] opacity-0 mt-0'}`}>
        <div className="overflow-hidden">
          <div className={`ml-[7px] pl-4.5 py-1 border-l-[1.5px] ${isDark ? 'border-zinc-600/75' : 'border-zinc-300/90'} space-y-4 max-w-[640px] transition-colors`}>
            
            {/* Section 1: Live Web Citations & References */}
            {citations && citations.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider uppercase text-muted-foreground">
                  <Globe size={13} strokeWidth={1.5} className="text-muted-foreground shrink-0" />
                  <span>Web Citations & References ({citations.length})</span>
                </div>
                <div className="grid grid-cols-1 gap-0.5">
                  {citations.map((c, i) => {
                    let domain = '';
                    try { domain = new URL(c.url).hostname.replace(/^www\./, ''); } catch {}

                    return (
                      <a
                        key={i}
                        href={c.url}
                        target="_blank"
                        rel="noreferrer"
                        className="group/link flex items-center justify-between gap-2.5 py-1.5 px-2 -ml-2 rounded-lg text-xs sm:text-[12.5px] hover:bg-black/5 dark:hover:bg-white/5 transition-all no-underline text-foreground/85 hover:text-foreground"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {domain ? (
                            <img src={`https://www.google.com/s2/favicons?domain=${domain}&sz=32`} alt="" className="w-3.5 h-3.5 object-contain shrink-0 opacity-80 group-hover/link:opacity-100 transition-opacity" />
                          ) : (
                            <Globe size={13} strokeWidth={1.5} className="shrink-0 text-muted-foreground group-hover/link:text-foreground transition-colors" />
                          )}
                          <span className="truncate font-medium group-hover/link:underline decoration-foreground/30 transition-all">
                            {c.title || domain || 'Web Reference'}
                          </span>
                        </div>
                        {domain && (
                          <span className="shrink-0 text-[11px] text-muted-foreground/60 group-hover/link:text-muted-foreground transition-colors font-sans">
                            {domain}
                          </span>
                        )}
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Section 2: Neural Memory Recall */}
            {memoryItems.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider uppercase text-muted-foreground">
                  <Brain size={13} strokeWidth={1.5} className="text-muted-foreground shrink-0" />
                  <span>Neural Memory Recall ({memoryItems.length})</span>
                </div>
                <div className="flex flex-col gap-0.5">
                  {memoryItems.map((t, i) => {
                    let layer = '';
                    let score = '';
                    let content = t;
                    let IconComponent = Database;

                    const layerMatch = t.match(/\[(narrative|episodic|procedural|semantic|fact)\]/i);
                    if (layerMatch) layer = layerMatch[1].toLowerCase();
                    
                    if (layer === 'narrative') IconComponent = Brain;
                    else if (layer === 'episodic') IconComponent = Layers;
                    else if (layer === 'semantic') IconComponent = BookOpen;
                    else if (layer === 'fact') IconComponent = Database;

                    const scoreMatch = t.match(/\[score:\s*([^\]]+)\]/i);
                    if (scoreMatch) score = scoreMatch[1].trim();
                    
                    content = t.replace(/^Memory\s*(\[[^\]]+\])?:\s*(\[score:\s*[^\]]+\])?\s*/i, '').trim();

                    return (
                      <div key={i} className="group/item flex items-start gap-2.5 py-1.5 px-2 -ml-2 rounded-lg text-xs sm:text-[12.5px] hover:bg-black/5 dark:hover:bg-white/5 transition-all">
                        <IconComponent size={14} strokeWidth={1.5} className="text-muted-foreground shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0 space-y-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70 flex items-center gap-1.5">
                              <span>{layer ? `${layer} memory` : 'Neural Recall'}</span>
                              {score && (
                                <span className="opacity-75 font-mono text-[10px]">
                                  ({!isNaN(Number(score)) ? `${Math.round(Number(score) * 100)}% match` : score})
                                </span>
                              )}
                            </span>
                          </div>
                          <div className="text-foreground/90 font-normal leading-[1.5] break-words">
                            {content}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Section 3: Tool & System Executions */}
            {actionItems.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider uppercase text-muted-foreground">
                  <Cpu size={13} strokeWidth={1.5} className="text-muted-foreground shrink-0" />
                  <span>Tool & System Executions ({actionItems.length})</span>
                </div>
                <div className="flex flex-col gap-0.5">
                  {actionItems.map((t, i) => {
                    let IconComponent = Zap;
                    let typeLabel = 'System Action';

                    const lower = t.toLowerCase();
                    if (lower.includes('search') || lower.includes('query')) {
                      IconComponent = Search; typeLabel = 'Search Query';
                    } else if (lower.includes('scrape') || lower.includes('read') || lower.includes('url')) {
                      IconComponent = FileText; typeLabel = 'Web Scrape';
                    } else if (lower.includes('youtube') || lower.includes('video')) {
                      IconComponent = Youtube; typeLabel = 'Video Analysis';
                    } else if (lower.includes('shell') || lower.includes('command') || lower.includes('exec') || lower.includes('terminal')) {
                      IconComponent = Terminal; typeLabel = 'Terminal Execution';
                    }

                    return (
                      <div key={i} className="group/item flex items-start gap-2.5 py-1.5 px-2 -ml-2 rounded-lg text-xs sm:text-[12.5px] hover:bg-black/5 dark:hover:bg-white/5 transition-all">
                        <IconComponent size={14} strokeWidth={1.5} className="text-muted-foreground shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0 space-y-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70 flex items-center gap-1.5">
                              <span>{typeLabel}</span>
                            </span>
                          </div>
                          <div className="text-foreground/90 font-normal leading-[1.5] break-words">
                            {t}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  )
})

export default ShadowSearchPanel;

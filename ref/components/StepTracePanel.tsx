import React, { useState, useEffect, useRef, useMemo } from 'react'
import { Sparkles, Globe, Search, Database, ChevronDown, ChevronRight, Terminal, Youtube } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import { useAccentColor } from './DynamicLoaders'

type TraceStep = {
  type: 'think' | 'tool'
  content?: string
  name?: string
  input?: string
  result?: string
}

export function parseTraceSteps(content: string): TraceStep[] {
  content = content.replace(/<(?:\|)?think(?:ing)?(?:\|)?>/gi, '').replace(/<\/(?:\|)?think(?:\|)?>|<\|end_think\|>/gi, '')

  // Normalize edge-case XML syntax from various LLMs (e.g. DeepSeek's <tool> <name="xxx"> or <tool_call><tool name="xxx">)
  content = content.replace(/<(?:tool_call|tool)[^>]*>\s*<(?:tool\s+)?name=["']?([^"'>\s]+)["']?\s*>/gi, '<tool name="$1">')
  content = content.replace(/<(?:tool_call|tool)[^>]*>\s*<name>([^<]+)<\/name>/gi, '<tool name="$1">')
  content = content.replace(/<\/name>|<\/tool_call>/gi, '')

  // Normalize raw JSON tool schemas that might be without tags: {"name": "youtube", "arguments": ...}
  content = content.replace(/\{\s*"name"\s*:\s*"([^"]+)"\s*,\s*"(?:arguments|input|parameters)"\s*:\s*(\{.*?\}|".*?")\s*\}/gi, (match, name, args) => {
    return `<tool name="${name}">${args}</tool>`
  })

  content = content.replace(/(<tool\s+name=["']?[^"'>\s]+["']?\s*>)([\s\S]*?)(?=<tool_result|<tool|$)/gi, (match, openTag, inner) => {
    if (!inner.toLowerCase().includes('</tool>')) {
      return openTag + inner.trim() + '</tool>\n'
    }
    return match
  })

  const steps: TraceStep[] = []
  const regex = /<(tool|tool_result)\s+name=["']?([^"'>\s]+)["']?\s*>([\s\S]*?)<\/\1>/gi
  let lastIndex = 0
  let match

  while ((match = regex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      const textBetween = content.slice(lastIndex, match.index).trim()
      if (textBetween) {
        steps.push({ type: 'think', content: textBetween })
      }
    }
    const tagType = match[1].toLowerCase()
    const name = match[2]
    const body = match[3].trim()

    if (tagType === 'tool') {
      steps.push({ type: 'tool', name, input: body })
    } else if (tagType === 'tool_result') {
      if (steps.length > 0 && steps[steps.length - 1].type === 'tool' && steps[steps.length - 1].name === name && !steps[steps.length - 1].result) {
        steps[steps.length - 1].result = body
      } else {
        steps.push({ type: 'tool', name, result: body })
      }
    }
    lastIndex = regex.lastIndex
  }

  if (lastIndex < content.length) {
    const remaining = content.slice(lastIndex).trim()
    if (remaining) {
      steps.push({ type: 'think', content: remaining })
    }
  }

  return steps
}

function extractCleanInput(input?: string): string | undefined {
  if (!input) return undefined;
  const trimmed = input.trim();
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (typeof parsed === 'object' && parsed !== null) {
        if (parsed.query) return String(parsed.query);
        if (parsed.url) return String(parsed.url);
        if (parsed.command) return String(parsed.command);
        if (parsed.action) return `${parsed.action}${parsed.query ? `: ${parsed.query}` : ''}`;
      }
    } catch {
      // ignore
    }
  }
  return trimmed;
}

type ParsedResultItem = {
  title: string;
  url?: string;
  domain?: string;
};

function parseToolResultItems(resultText?: string): ParsedResultItem[] {
  if (!resultText) return [];
  const items: ParsedResultItem[] = [];
  
  // Match [1] Title \n URL: https://...
  const regex = /\[\d+\]\s+([^\n]+)\s+(?:[\s\S]*?URL:\s*(https?:\/\/[^\s\n]+))/gi;
  let match;
  while ((match = regex.exec(resultText)) !== null) {
    const title = match[1].replace(/^Title:\s*/i, '').trim();
    const url = match[2].trim();
    let domain = '';
    try {
      domain = new URL(url).hostname.replace(/^www\./, '');
    } catch {}
    if (title && url) {
      items.push({ title, url, domain });
    }
  }
  
  // If regex didn't match standard [1] Title / URL format, try finding URL lines or Markdown links
  if (items.length === 0) {
    const mdLinkRegex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
    let mdMatch;
    const foundUrls = new Set<string>();
    while ((mdMatch = mdLinkRegex.exec(resultText)) !== null) {
      const title = mdMatch[1].trim();
      const u = mdMatch[2].trim();
      if (!foundUrls.has(u) && !u.includes('img.youtube.com') && !u.includes('i.ytimg.com')) {
        foundUrls.add(u);
        let domain = '';
        try { domain = new URL(u).hostname.replace(/^www\./, ''); } catch {}
        items.push({ title: title || domain || u, url: u, domain });
      }
    }
  }
  
  return items;
}

function getToolActionInfo(name?: string, input?: string, isFinished?: boolean, resultCount?: number): { label: string, sublabel?: string, countLabel?: string } {
  const n = (name || 'tool').toLowerCase();
  const cleanInput = extractCleanInput(input);

  if (n === 'search' || n === 'google_search') {
    const queryStr = cleanInput ? cleanInput.replace(/["']/g, '') : (isFinished ? "Searched the web" : "Searching web");
    return {
      label: queryStr,
      sublabel: undefined,
      countLabel: resultCount !== undefined && resultCount > 0 ? `${resultCount} results` : undefined
    };
  }
  if (n === 'youtube' || n === 'fetch_youtube') {
    const queryStr = cleanInput ? cleanInput.replace(/["']/g, '') : (isFinished ? "Analyzed YouTube" : "Analyzing YouTube");
    return {
      label: queryStr,
      sublabel: undefined,
      countLabel: resultCount !== undefined && resultCount > 0 ? `${resultCount} videos` : undefined
    };
  }
  if (n === 'memory' || n === 'search_memory') {
    return {
      label: isFinished ? "Recalled memory" : "Searching memory",
      sublabel: cleanInput ? `"${cleanInput}"` : undefined,
      countLabel: resultCount !== undefined && resultCount > 0 ? `${resultCount} items` : undefined
    };
  }
  if (n === 'scrape' || n === 'read_url_content' || n === 'fetch_page') {
    return {
      label: isFinished ? "Read webpage" : "Reading webpage",
      sublabel: cleanInput ? cleanInput : undefined
    };
  }
  if (n === 'shell' || n === 'execute_command' || n === 'run_command' || n === 'terminal') {
    return {
      label: isFinished ? "Executed terminal command" : "Executing terminal command",
      sublabel: cleanInput ? `$ ${cleanInput}` : undefined
    };
  }

  return {
    label: isFinished ? `Used tool: ${name}` : `Using tool: ${name}`,
    sublabel: cleanInput ? cleanInput.slice(0, 40) + (cleanInput.length > 40 ? '...' : '') : undefined
  };
}

function ThinkBlock({ step, components, isActive, isDarkMode }: { step: TraceStep, components: any, isActive: boolean, isDarkMode?: boolean }) {
  const [expanded, setExpanded] = useState(isActive);
  const scrollRef = useRef<HTMLDivElement>(null);
  const accent = useAccentColor();
  const isDark = isDarkMode !== false;

  useEffect(() => {
    setExpanded(isActive);
  }, [isActive]);

  useEffect(() => {
    if (scrollRef.current && isActive && expanded) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [step.content, isActive, expanded]);

  const summaryLabel = useMemo(() => {
    if (isActive) return "Reasoning...";
    const content = (step.content || '').trim();
    if (!content) return "Thought process";
    const firstLine = content.split(/\r?\n/)[0].replace(/^[#*-\s]+/, '').trim();
    if (!firstLine || firstLine.length < 5) return "Thought process";
    return firstLine.slice(0, 75) + (firstLine.length > 75 ? '...' : '');
  }, [step.content, isActive]);

  const compactReasoningComponents = useMemo(() => ({
    ...components,
    p: ({ children }: any) => <p className="mb-2 leading-[1.55] text-[13px] text-muted-foreground font-normal font-sans">{children}</p>,
    h1: ({ children }: any) => <h1 className="text-[14px] font-semibold tracking-tight mb-1 mt-2 text-foreground/90 font-sans">{children}</h1>,
    h2: ({ children }: any) => <h2 className="text-[13.5px] font-semibold tracking-tight mb-1 mt-2 text-foreground/90 font-sans">{children}</h2>,
    h3: ({ children }: any) => <h3 className="text-[13px] font-semibold tracking-tight mb-1 mt-1.5 text-foreground/80 font-sans">{children}</h3>,
    ul: ({ children }: any) => <ul className="space-y-1 mb-2 ml-4 list-disc marker:text-muted-foreground/50">{children}</ul>,
    ol: ({ children }: any) => <ol className="space-y-1 mb-2 ml-4 list-decimal marker:text-muted-foreground/50">{children}</ol>,
    li: ({ children }: any) => <li className="pl-0.5 text-[13px] text-muted-foreground leading-[1.55]">{children}</li>,
    code: ({ className, children }: any) => (
      <code className="px-1.5 py-0.5 rounded text-[11.5px] font-mono border bg-black/5 dark:bg-white/5 border-black/10 dark:border-white/10 text-zinc-700 dark:text-zinc-300">
        {children}
      </code>
    ),
    blockquote: ({ children }: any) => (
      <blockquote className="border-l-2 border-muted/30 pl-3 py-0.5 my-2 italic text-muted-foreground/80 text-[12.5px]">
        {children}
      </blockquote>
    ),
  }), [components]);

  return (
    <div className="w-full font-sans transition-all duration-300">
      <button
        onClick={() => setExpanded(!expanded)}
        type="button"
        className={`group inline-flex items-center justify-between gap-2.5 py-1 -ml-2 px-2 rounded-lg transition-all select-none w-fit max-w-full outline-none focus:outline-none cursor-pointer text-xs sm:text-[13px] font-sans font-medium ${
          isDark ? 'hover:bg-white/5 text-muted-foreground hover:text-foreground' : 'hover:bg-black/5 text-zinc-600 hover:text-zinc-900'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles size={14} className={`shrink-0 transition-transform duration-300 ${isActive ? `animate-pulse ${accent.text} scale-110` : "opacity-75 group-hover:opacity-100 group-hover:scale-105"}`} />
          <span className="truncate tracking-normal font-medium text-xs sm:text-[13px]">{summaryLabel}</span>
        </div>
        <span className="shrink-0 opacity-40 group-hover:opacity-80 transition-opacity ml-1.5 flex items-center">
          <ChevronRight size={14} className={`transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${expanded ? 'rotate-90' : 'rotate-0'}`} />
        </span>
      </button>
      <div className={`grid transition-all duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] ${expanded ? 'grid-rows-[1fr] opacity-100 mt-1.5' : 'grid-rows-[0fr] opacity-0 mt-0'}`}>
        <div className="overflow-hidden">
          <div 
            ref={scrollRef} 
            className={`ml-[7px] pl-4.5 py-1.5 border-l-[1.5px] ${isDark ? 'border-zinc-600/75' : 'border-zinc-300/90'} max-h-[35vh] overflow-y-auto break-words text-[13px] leading-[1.55] font-sans transition-all ${
              isDark ? 'text-zinc-300/90' : 'text-zinc-700/90'
            }`}>
            <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]} components={compactReasoningComponents}>
              {step.content || ''}
            </ReactMarkdown>
          </div>
        </div>
      </div>
    </div>
  )
}

function ToolBlock({ step, isActive, toolStream, isDarkMode, isSubtask, isLastSubtask }: { step: TraceStep, isActive: boolean, toolStream?: Record<string, string[]>, isDarkMode?: boolean, isSubtask?: boolean, isLastSubtask?: boolean }) {
  const isFinished = step.result !== undefined;
  let Icon = Terminal;
  const lower = (step.name || '').toLowerCase();
  if (lower.includes('search') || lower.includes('google') || lower.includes('query')) Icon = Globe;
  if (lower.includes('youtube') || lower.includes('video')) Icon = Youtube;
  if (lower.includes('memory') || lower.includes('brain')) Icon = Database;
  if (lower.includes('scrape') || lower.includes('read') || lower.includes('fetch')) Icon = Search;
  if (lower.includes('shell') || lower.includes('command') || lower.includes('exec')) Icon = Terminal;

  const parsedItems = useMemo(() => parseToolResultItems(step.result), [step.result]);
  const toolInfo = useMemo(() => getToolActionInfo(step.name, step.input, isFinished, parsedItems.length), [step.name, step.input, isFinished, parsedItems.length]);
  
  const streamLines = toolStream?.[lower] || [];
  const displayLogs = useMemo(() => {
    if (parsedItems.length > 0) return '';
    if (step.result !== undefined) {
      if (typeof step.result === 'string') return step.result;
      try { return JSON.stringify(step.result, null, 2); } catch { return String(step.result); }
    }
    if (streamLines.length > 0) {
      return streamLines.join('');
    }
    if (step.input) {
      return `Executing tool ${step.name || 'tool'}...\nInput: ${step.input}`;
    }
    return '';
  }, [step.result, step.name, step.input, streamLines, parsedItems.length]);

  const hasLogs = parsedItems.length > 0 || !!displayLogs || isActive;
  const [expanded, setExpanded] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const accent = useAccentColor();
  const isDark = isDarkMode !== false;

  useEffect(() => {
    setExpanded(isActive);
  }, [isActive]);

  useEffect(() => {
    if (scrollRef.current && isActive && expanded) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [displayLogs, isActive, expanded]);

  return (
    <div className={`w-full font-sans transition-all duration-300 relative ${isSubtask ? 'flex items-start' : ''}`}>
      {isSubtask && (
        <div className="absolute left-[7px] top-0 bottom-0 w-[18px] pointer-events-none z-10">
          <div 
            className={`absolute left-0 top-[-4px] ${
              isLastSubtask ? 'h-[16px] border-l-[1.5px] border-b-[1.5px] rounded-bl-[10px]' : 'bottom-[-4px] border-l-[1.5px]'
            } ${isDark ? 'border-zinc-600/75' : 'border-zinc-300/90'} transition-colors`} 
            style={{ width: '11px' }}
          />
          {!isLastSubtask && (
            <div 
              className={`absolute left-0 top-[11px] h-0 border-b-[1.5px] ${isDark ? 'border-zinc-600/75' : 'border-zinc-300/90'} transition-colors`} 
              style={{ width: '11px' }}
            />
          )}
        </div>
      )}
      <div className={`${isSubtask ? 'ml-[26px] w-[calc(100%-26px)]' : 'w-full'} min-w-0`}>
        <button
          type="button"
          onClick={() => hasLogs && setExpanded(!expanded)}
          className={`group inline-flex items-center justify-between gap-3 py-1 -ml-2 px-2 rounded-lg transition-all select-none w-fit max-w-full outline-none focus:outline-none cursor-pointer text-xs sm:text-[13px] font-sans font-medium ${
            isDark ? 'hover:bg-white/5 text-muted-foreground hover:text-foreground' : 'hover:bg-black/5 text-zinc-600 hover:text-zinc-900'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Icon size={14} className={`shrink-0 transition-transform duration-300 ${isActive ? `animate-pulse ${accent.text} scale-110` : "opacity-75 group-hover:opacity-100 group-hover:scale-105"}`} />
            <span className="truncate tracking-normal font-medium text-xs sm:text-[13px]">{toolInfo.label}</span>
            {toolInfo.sublabel && (
              <span className={`truncate text-xs sm:text-[13px] font-normal max-w-[180px] sm:max-w-[320px] ${isDark ? 'text-muted-foreground/60' : 'text-zinc-400'}`}>
                {toolInfo.sublabel}
              </span>
            )}
          </div>
          {hasLogs && (
            <div className="flex items-center gap-2 shrink-0 ml-3">
              {toolInfo.countLabel && (
                <span className={`text-xs font-normal ${isDark ? 'text-zinc-500 group-hover:text-zinc-400' : 'text-zinc-400 group-hover:text-zinc-600'} transition-colors font-sans`}>
                  {toolInfo.countLabel}
                </span>
              )}
              <span className="shrink-0 opacity-40 group-hover:opacity-80 transition-opacity flex items-center">
                <ChevronRight size={14} className={`transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${expanded ? 'rotate-90' : 'rotate-0'}`} />
              </span>
            </div>
          )}
        </button>
        {hasLogs && (
          <div className={`grid transition-all duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] ${expanded ? 'grid-rows-[1fr] opacity-100 mt-1' : 'grid-rows-[0fr] opacity-0 mt-0'}`}>
            <div className="overflow-hidden">
              {parsedItems.length > 0 ? (
                <div className={`ml-[7px] pl-4.5 py-1 border-l-[1.5px] ${
                  isDark ? 'border-zinc-600/75' : 'border-zinc-300/90'
                } space-y-1.5 max-w-[620px] transition-colors`}>
                  {parsedItems.map((item, idx) => (
                    <a
                      key={idx}
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-3 py-1 group/link no-underline font-sans"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Globe size={13} className={`shrink-0 ${isDark ? 'text-zinc-400 group-hover/link:text-zinc-200' : 'text-zinc-500 group-hover/link:text-zinc-800'} transition-colors`} />
                        <span className={`truncate text-xs sm:text-[13px] font-medium ${
                          isDark ? 'text-zinc-300 group-hover/link:text-white group-hover/link:underline decoration-white/40' : 'text-zinc-700 group-hover/link:text-black group-hover/link:underline decoration-black/40'
                        } transition-all`}>
                          {item.title}
                        </span>
                      </div>
                      {item.domain && (
                        <span className={`shrink-0 text-xs ${isDark ? 'text-zinc-500 group-hover/link:text-zinc-400' : 'text-zinc-400 group-hover/link:text-zinc-600'} transition-colors font-sans`}>
                          {item.domain}
                        </span>
                      )}
                    </a>
                  ))}
                </div>
              ) : (
                <div 
                  ref={scrollRef} 
                  className={`ml-[7px] pl-4.5 py-1.5 border-l-[1.5px] ${
                    isDark ? 'border-zinc-600/75' : 'border-zinc-300/90'
                  } max-h-[25vh] overflow-y-auto break-words text-[11.5px] leading-relaxed font-mono whitespace-pre-wrap transition-all ${
                    isDark ? 'text-zinc-300' : 'text-zinc-700'
                  }`}
                >
                  {displayLogs || (
                    <span className={isDark ? 'text-zinc-500 italic font-sans' : 'text-zinc-400 italic font-sans'}>Waiting for process output...</span>
                  )}
                  {isActive && (
                    <span className="inline-block w-1.5 h-3 ml-1 bg-emerald-500 animate-pulse align-middle" />
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function StepTracePanel({ content, components, isStreaming, toolStream, isDarkMode }: { content: string, components: any, isStreaming?: boolean, toolStream?: Record<string, string[]>, isDarkMode?: boolean }) {
  const steps = useMemo(() => parseTraceSteps(content), [content]);

  if (steps.length === 0) return null;

  return (
    <div className="my-1.5 font-sans w-full min-w-0 max-w-full transition-all duration-300">
      <div className="flex flex-col gap-1 items-start w-full relative min-w-0 max-w-full">
        {steps.map((step, idx) => {
          const isThisStepActive = !!isStreaming && idx === steps.length - 1 && step.result === undefined;
          if (step.type === 'think' && step.content) {
            return <ThinkBlock key={idx} step={step} components={components} isActive={isThisStepActive} isDarkMode={isDarkMode} />;
          }
          if (step.type === 'tool') {
            const isSubtask = idx > 0;
            const isLastSubtask = idx === steps.length - 1 || steps[idx + 1].type !== 'tool';
            return (
              <ToolBlock 
                key={idx} 
                step={step} 
                isActive={isThisStepActive} 
                toolStream={toolStream} 
                isDarkMode={isDarkMode}
                isSubtask={isSubtask}
                isLastSubtask={isLastSubtask}
              />
            );
          }
          return null;
        })}
      </div>
    </div>
  );
}

import { useMemo, useState, memo, useCallback, useRef } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { vscDarkPlus, vs } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { Check, Copy, ChevronLeft, ChevronRight } from 'lucide-react'
import { StepTracePanel } from './StepTracePanel'

// Hoisted to module scope to avoid re-creating the pattern string on every call
const TRACE_PATTERN_SRC = /(?:(?:<(?:\|)?think(?:ing)?(?:\|)?>|^\s*(?:Thought|Thinking)\s+Process\b)[\s\S]*?(?:<\/(?:\|)?think(?:\|)?>|<\|end_think\|>|$))|(?:<(?:tool|tool_call|tool_result)[^>]*>[\s\S]*?(?:<\/(?:tool|tool_call|tool_result)>|$))/gi

type MarkdownContentProps = {
  content: string
  isDarkMode?: boolean
  isStreaming?: boolean
  citationLinks?: Record<string, any>
  toolStream?: Record<string, string[]>
}

function CodeBlock({
  className,
  children,
  isDarkMode,
}: {
  className?: string
  children?: React.ReactNode
  isDarkMode: boolean
}) {
  const [copied, setCopied] = useState(false)
  const code = String(children ?? '').replace(/\n$/, '')

  const language = useMemo(() => {
    const match = /language-(\w+)/.exec(className ?? '')
    return match?.[1] ?? 'code'
  }, [className])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className={`my-3 overflow-hidden rounded-xl border transition-all duration-200 w-full min-w-0 max-w-full ${
      isDarkMode ? 'border-white/10 bg-[#0c0c0c] text-slate-200' : 'border-slate-200 bg-slate-50 text-slate-800'
    }`}>
      <div className={`flex items-center justify-between px-3.5 py-1.5 ${
        isDarkMode ? 'bg-[#181818] border-white/5 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-600'
      } border-b select-none`}>
        <span className="text-xs font-sans font-medium tracking-wide lowercase">
          {language}
        </span>
        <button
          type="button"
          className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-sans transition-colors ${
            isDarkMode ? 'hover:bg-white/10 hover:text-white' : 'hover:bg-slate-200 hover:text-slate-900'
          }`}
          onClick={copy}
          aria-label="Copy code"
        >
          {copied ? (
            <>
              <Check size={13} strokeWidth={2} className="text-emerald-500" />
              <span className="text-emerald-500 font-medium">Copied!</span>
            </>
          ) : (
            <>
              <Copy size={13} strokeWidth={1.75} />
              <span>Copy code</span>
            </>
          )}
        </button>
      </div>
      <div className="w-full min-w-0 max-w-full overflow-x-auto scrollbar-thin">
        <SyntaxHighlighter
          language={language}
          style={isDarkMode ? vscDarkPlus : vs}
          PreTag="div"
          wrapLines={false}
          wrapLongLines={false}
          customStyle={{
            margin: 0,
            padding: '0.875rem 1rem',
            background: 'transparent',
            fontSize: '13px',
            lineHeight: '1.5',
            whiteSpace: 'pre',
            wordBreak: 'normal',
            overflowX: 'auto',
          }}
        >
          {code}
        </SyntaxHighlighter>
      </div>
    </div>
  )
}

function chunkTextBlocks(text: string): string[] {
  const chunks: string[] = []
  let currentChunk = ''
  let inCodeBlock = false
  let inMathBlock = false
  
  const lines = text.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (line.trim().startsWith('```')) inCodeBlock = !inCodeBlock
    if (line.trim().startsWith('$$')) inMathBlock = !inMathBlock
    
    currentChunk += line
    if (i < lines.length - 1) currentChunk += '\n'
    
    if (!inCodeBlock && !inMathBlock && line.trim() === '') {
      chunks.push(currentChunk)
      currentChunk = ''
    }
  }
  if (currentChunk) chunks.push(currentChunk)
  return chunks
}

function splitThinkBlocks(content: string) {
  const sections: Array<{ type: 'text' | 'think'; value: string }> = []
  const tracePattern = new RegExp(TRACE_PATTERN_SRC.source, TRACE_PATTERN_SRC.flags)
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = tracePattern.exec(content)) !== null) {
    if (match.index > lastIndex) {
      const textVal = content.slice(lastIndex, match.index)
      if (textVal.trim() === '' && sections.length > 0 && sections[sections.length - 1].type === 'think') {
         sections[sections.length - 1].value += textVal
      } else {
         sections.push({ type: 'text', value: textVal })
      }
    }
    
    if (sections.length > 0 && sections[sections.length - 1].type === 'think') {
       sections[sections.length - 1].value += match[0]
    } else {
       sections.push({ type: 'think', value: match[0] })
    }
    
    lastIndex = match.index + match[0].length
  }

  if (lastIndex < content.length) {
    sections.push({ type: 'text', value: content.slice(lastIndex) })
  }

  if (sections.length === 0) sections.push({ type: 'text', value: content })

  let lastThinkIdx = -1
  for (let i = sections.length - 1; i >= 0; i--) {
    if (sections[i].type === 'think') {
      lastThinkIdx = i
      break
    }
  }
  if (lastThinkIdx !== -1) {
    for (let i = 0; i < lastThinkIdx; i++) {
      if (sections[i].type === 'text') {
        sections[i].type = 'think'
      }
    }
  }

  const mergedSections: Array<{ type: 'text' | 'think'; value: string }> = []
  for (const sec of sections) {
    if (mergedSections.length > 0 && mergedSections[mergedSections.length - 1].type === sec.type) {
      mergedSections[mergedSections.length - 1].value += '\n\n' + sec.value
    } else {
      mergedSections.push({ ...sec })
    }
  }

  const finalSections: Array<{ type: 'text' | 'think'; value: string }> = []
  for (const sec of mergedSections) {
    if (sec.type === 'think') {
      finalSections.push(sec)
    } else {
      const chunks = chunkTextBlocks(sec.value)
      for (const c of chunks) {
        finalSections.push({ type: 'text', value: c })
      }
    }
  }

  return finalSections
}

import { createPortal } from 'react-dom'

function InlineCitation({ numbers, citationLinks, isDarkMode }: { numbers: string[], citationLinks: Record<string, any>, isDarkMode: boolean }) {
  const [isOpen, setIsOpen] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [rect, setRect] = useState<DOMRect | null>(null)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  const citations = numbers.map(n => citationLinks[n]).filter(Boolean)
  if (citations.length === 0) return null
  const primary = citations[0]
  
  let domain = 'Web'
  try { domain = new URL(primary.url).hostname.replace(/^www\./, '') } catch {}
  const domainName = domain.split('.')[0]
  
  const currentCite = citations[currentIndex]
  let currentDomain = 'Web'
  try { currentDomain = new URL(currentCite?.url || '').hostname.replace(/^www\./, '') } catch {}
  const currentDomainName = currentDomain.split('.')[0]

  const handleMouseEnter = (e?: React.MouseEvent) => {
    if (e) setRect(e.currentTarget.getBoundingClientRect())
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    setIsOpen(true)
  }

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => setIsOpen(false), 50)
  }

  return (
    <span 
      className="relative inline-flex items-center mx-1 align-middle translate-y-[-1px] group z-20" 
      onMouseEnter={handleMouseEnter} 
      onMouseLeave={handleMouseLeave}
    >
      <a 
        href={primary.url} 
        target="_blank" 
        rel="noreferrer" 
        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border border-border/50 bg-muted/40 text-muted-foreground hover:bg-muted/80 hover:text-foreground transition-all no-underline shadow-sm"
      >
        <img src={`https://www.google.com/s2/favicons?domain=${domain}&sz=32`} alt="" className="w-3.5 h-3.5 rounded-sm opacity-90" />
        <span className="capitalize tracking-tight leading-none">{domainName}</span>
        {citations.length > 1 && <span className="opacity-60 font-mono text-[9px] leading-none">+{citations.length - 1}</span>}
      </a>

      {isOpen && rect && createPortal(
        <div 
          className="fixed z-[9999] pointer-events-auto"
          style={{
            top: rect.top,
            left: rect.left + (rect.width / 2),
            transform: 'translate(-50%, -100%)',
            paddingBottom: '8px'
          }}
          onMouseEnter={() => handleMouseEnter()}
          onMouseLeave={handleMouseLeave}
        >
          <div className="w-72 rounded-xl border border-border shadow-2xl p-3 bg-popover text-popover-foreground animate-in fade-in zoom-in-95 slide-in-from-bottom-2 duration-150 ease-out origin-bottom">
            {citations.length > 1 && (
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-border/50">
              <div className="flex items-center gap-1">
                <button onClick={(e) => { e.preventDefault(); setCurrentIndex((prev) => (prev > 0 ? prev - 1 : citations.length - 1)) }} className="p-1 rounded transition-colors hover:bg-accent hover:text-accent-foreground text-muted-foreground"><ChevronLeft size={14}/></button>
                <button onClick={(e) => { e.preventDefault(); setCurrentIndex((prev) => (prev < citations.length - 1 ? prev + 1 : 0)) }} className="p-1 rounded transition-colors hover:bg-accent hover:text-accent-foreground text-muted-foreground"><ChevronRight size={14}/></button>
              </div>
              <div className="text-[10px] text-muted-foreground font-mono">{currentIndex + 1} / {citations.length}</div>
            </div>
          )}
          <a href={currentCite.url} target="_blank" rel="noreferrer" className="flex flex-col gap-2 no-underline group/link">
            <div className="flex items-center gap-2">
              <img src={`https://www.google.com/s2/favicons?domain=${currentDomain}&sz=32`} alt="" className="w-4 h-4 rounded-sm" />
              <span className="text-[11px] font-medium text-muted-foreground capitalize">{currentDomainName}</span>
            </div>
            <div className="text-[13px] font-semibold leading-relaxed line-clamp-2 transition-colors text-foreground/90 group-hover/link:text-primary">
              {currentCite.title || currentCite.url}
            </div>
            {currentCite.snippet && (
              <div className="text-[11px] line-clamp-3 leading-relaxed text-muted-foreground/70">
                {currentCite.snippet}
              </div>
            )}
          </a>
          </div>
        </div>,
        document.body
      )}
    </span>
  )
}

function YouTubeChannelBadge({ href, handle, children, isDarkMode }: { href: string; handle: string; children: React.ReactNode; isDarkMode?: boolean }) {
  const [imgError, setImgError] = useState(false);
  const avatarUrl = handle ? `https://unavatar.io/youtube/${encodeURIComponent(handle)}` : '';

  return (
    <a 
      href={href} 
      target="_blank" 
      rel="noreferrer" 
      className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-full font-medium transition-all no-underline text-[0.95em] border shadow-2xs group my-0.5 ${
        isDarkMode 
          ? 'bg-red-500/10 hover:bg-red-500/20 text-red-400 border-red-500/20' 
          : 'bg-red-50 hover:bg-red-100 text-red-600 border-red-200'
      }`}
    >
      {avatarUrl && !imgError ? (
        <img 
          src={avatarUrl} 
          alt="" 
          className="w-4 h-4 rounded-full object-cover shrink-0 border border-current/20 bg-black/5 dark:bg-white/5" 
          onError={() => setImgError(true)} 
        />
      ) : (
        <svg className="w-3.5 h-3.5 shrink-0 text-red-500" fill="currentColor" viewBox="0 0 24 24">
          <path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z"/>
        </svg>
      )}
      <span className="truncate max-w-[180px] sm:max-w-[240px] group-hover:underline underline-offset-2">
        {children}
      </span>
      <svg className="w-3 h-3 opacity-50 group-hover:opacity-100 transition-opacity shrink-0 -ml-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
      </svg>
    </a>
  );
}

function YouTubeThumbnailCard({ videoId, href, title, isDarkMode }: { videoId: string, href: string, title?: string, isDarkMode?: boolean }) {
  const [imgSrc, setImgSrc] = useState(`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`);
  const [errorStage, setErrorStage] = useState(0);

  const handleError = () => {
    if (errorStage === 0) {
      setImgSrc(`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`);
      setErrorStage(1);
    } else if (errorStage === 1) {
      setImgSrc(`https://img.youtube.com/vi/${videoId}/0.jpg`);
      setErrorStage(2);
    } else if (errorStage === 2) {
      setImgSrc(`https://i.ytimg.com/vi/${videoId}/default.jpg`);
      setErrorStage(3);
    }
  };

  return (
    <a href={href} target="_blank" rel="noreferrer" className={`block my-3 w-full max-w-[320px] rounded-xl overflow-hidden border ${isDarkMode ? 'border-white/10 bg-white/5 hover:bg-white/10' : 'border-slate-200 bg-white hover:bg-slate-50'} shadow-sm hover:shadow-md transition-all group no-underline`}>
       <div className="relative aspect-video w-full overflow-hidden bg-black/80">
          <img 
            src={imgSrc} 
            alt={title || "YouTube Video Thumbnail"} 
            onError={handleError}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 opacity-95 group-hover:opacity-100" 
          />
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-transparent transition-colors">
             <div className="w-10 h-10 bg-red-600 rounded-full flex items-center justify-center shadow-lg group-hover:bg-red-500 group-hover:scale-110 transition-all">
                <svg className="w-5 h-5 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
             </div>
          </div>
       </div>
       <div className={`p-2.5 text-xs font-medium ${isDarkMode ? 'text-white/90' : 'text-slate-800'} flex items-center gap-2`}>
          <svg className="w-4 h-4 text-red-500 shrink-0" fill="currentColor" viewBox="0 0 24 24"><path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z"/></svg>
          <span className="truncate font-semibold">{title || `Watch on YouTube • ${videoId}`}</span>
       </div>
    </a>
  );
}

const cleanMarkdownContent = (text: string): string => {
  if (!text) return '';
  return text
    // Fix line breaks between ] and ( in links/images: e.g. ] \n (https://...) -> ](https://...)
    .replace(/\]\s+(\r?\n)+\s*\(/g, '](')
    // Fix line breaks or whitespace after ( in URLs: e.g. ](\n  https://...) -> ](https://...)
    .replace(/\]\(\s*(\r?\n|\s)+\s*(https?:\/\/[^)\s]+)\s*\)/g, ']($2)')
    // Fix split image syntax: e.g. ![\n [Title](url) -> [![Title](url)
    .replace(/!\s*\[\s*(\r?\n|\s)+\s*\[/g, '[![');
};

const MemoizedMarkdownBlock = memo(function MemoizedMarkdownBlock({ content, components }: { content: string, components: any }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]} components={components}>
      {content}
    </ReactMarkdown>
  )
})

const MarkdownContent = memo(function MarkdownContent({ content, isDarkMode = true, isStreaming, citationLinks = {}, toolStream }: MarkdownContentProps) {
  const cleanedContent = useMemo(() => cleanMarkdownContent(content), [content])
  const sections = useMemo(() => splitThinkBlocks(cleanedContent), [cleanedContent])

  const processTextNodes = useCallback((children: any): any => {
    const processNode = (node: any): any => {
      if (typeof node === 'string') {
        const parts = node.split(/(\[(?:\d+(?:,\s*)*)+\])/g)
        if (parts.length === 1) return node;
        return parts.map((part, i) => {
          const match = part.match(/^\[((?:\d+(?:,\s*)*)+)\]$/)
          if (match) {
            const numbers = match[1].split(',').map(n => n.trim())
            const validNumbers = numbers.filter(n => citationLinks[n])
            if (validNumbers.length > 0) {
              return <InlineCitation key={`cite-${i}`} numbers={validNumbers} citationLinks={citationLinks} isDarkMode={isDarkMode} />
            }
          }
          return part
        })
      }
      return node
    }

    if (Array.isArray(children)) {
      return children.map((child, idx) => {
        return <span key={idx}>{processNode(child)}</span>
      })
    }
    return processNode(children)
  }, [citationLinks])

  const components: any = useMemo(() => ({
    p: ({ children }: any) => <p className="mb-3.5 leading-[1.65] text-[15px] text-foreground/90 font-normal">{processTextNodes(children)}</p>,
    h1: ({ children }: any) => <h1 className="text-xl md:text-2xl font-bold tracking-tight mb-3 mt-6 text-foreground font-sans">{children}</h1>,
    h2: ({ children }: any) => <h2 className="text-lg md:text-xl font-semibold tracking-tight mb-2.5 mt-5 text-foreground font-sans">{children}</h2>,
    h3: ({ children }: any) => <h3 className="text-base md:text-lg font-semibold tracking-tight mb-2 mt-4 text-foreground/90 font-sans">{children}</h3>,
    ul: ({ children }: any) => <ul className="space-y-1.5 mb-3.5 ml-4.5 list-disc marker:text-muted-foreground/60">{children}</ul>,
    ol: ({ children }: any) => <ol className="space-y-1.5 mb-3.5 ml-4.5 list-decimal marker:text-muted-foreground/60">{children}</ol>,
    li: ({ children }: any) => <li className="pl-0.5 text-[15px] text-foreground/90 leading-[1.65]">{processTextNodes(children)}</li>,
    table: ({ children }: any) => (
      <div className="overflow-x-auto my-4 w-full">
        <table className="w-full text-[14px] text-left border-collapse">{children}</table>
      </div>
    ),
    thead: ({ children }: any) => <thead className="border-b border-border/80 dark:border-white/20">{children}</thead>,
    th: ({ children }: any) => <th className="py-2.5 pr-5 font-semibold text-foreground text-left align-bottom">{children}</th>,
    td: ({ children }: any) => <td className="py-2.5 pr-5 border-b border-border/40 dark:border-white/10 text-foreground/90 align-top leading-relaxed">{processTextNodes(children)}</td>,
    blockquote: ({ children }: any) => (
      <blockquote className="border-l-[3px] border-muted/30 pl-4 py-1 my-5 italic opacity-80 bg-gradient-to-r from-muted/10 to-transparent rounded-r-lg">
        {children}
      </blockquote>
    ),
    code: ({ className, children, ...props }: any) => {
      const isBlock = Boolean(className?.includes('language-'))
      return isBlock ? (
        <CodeBlock className={className} isDarkMode={isDarkMode}>
          {children}
        </CodeBlock>
      ) : (
        <code className={`px-2 py-0.5 rounded-full text-xs font-medium border font-sans ${isDarkMode ? 'bg-white/10 border-white/15 text-gray-200' : 'bg-gray-100 border-gray-200 text-gray-700'}`} {...props}>
          {children}
        </code>
      )
    },
    img: ({ src, alt }: any) => {
      const isYoutubeThumb = src && (src.includes('img.youtube.com/vi/') || src.includes('i.ytimg.com/vi/'));
      if (isYoutubeThumb) {
        let videoId = '';
        try {
          videoId = src.split('/vi/')[1].split('/')[0];
        } catch {}
        if (videoId) {
          return <YouTubeThumbnailCard videoId={videoId} href={`https://www.youtube.com/watch?v=${videoId}`} title={alt} isDarkMode={isDarkMode} />;
        }
      }
      return <img src={src} alt={alt} className="max-w-full rounded-xl my-4 border border-border/40 shadow-sm" />;
    },
    a: ({ children, href, node }: any) => {
      const isYoutube = href && (href.includes('youtube.com/watch') || href.includes('youtu.be/'));
      if (isYoutube) {
        let videoId = '';
        try {
           if (href.includes('youtu.be/')) {
              videoId = href.split('youtu.be/')[1].split('?')[0];
           } else {
              videoId = new URL(href).searchParams.get('v') || '';
           }
        } catch {}

        if (videoId) {
           const hasImage = node?.children?.some((child: any) => child.tagName === 'img' || child.type === 'image');

           if (hasImage) {
              const imgNode = node?.children?.find((child: any) => child.tagName === 'img' || child.type === 'image');
              const titleText = imgNode?.properties?.alt || imgNode?.alt || '';
              return <YouTubeThumbnailCard videoId={videoId} href={href} title={titleText} isDarkMode={isDarkMode} />;
           }

            return (
              <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-red-500/10 text-red-600 hover:bg-red-500/20 transition-colors no-underline font-medium text-[0.95em]">
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z"/></svg>
                {children}
              </a>
            )
        }
      }

      const isYoutubeChannel = href && !href.includes('img.youtube.com') && !href.includes('i.ytimg.com') && (
        href.includes('youtube.com/@') || 
        href.includes('youtube.com/channel/') || 
        href.includes('youtube.com/c/') || 
        href.includes('youtube.com/user/') || 
        (href.includes('youtube.com') && !href.includes('/watch') && !href.includes('/results') && !href.includes('/playlist') && !href.includes('/embed') && !href.includes('/shorts'))
      );

      if (isYoutubeChannel) {
        let channelHandle = '';
        try {
          if (href.includes('/@')) {
             channelHandle = href.split('/@')[1].split('/')[0].split('?')[0];
             if (!channelHandle.startsWith('@')) channelHandle = '@' + channelHandle;
          } else if (href.includes('/c/')) {
             channelHandle = href.split('/c/')[1].split('/')[0].split('?')[0];
          } else if (href.includes('/user/')) {
             channelHandle = href.split('/user/')[1].split('/')[0].split('?')[0];
          } else if (href.includes('/channel/')) {
             channelHandle = href.split('/channel/')[1].split('/')[0].split('?')[0];
          } else {
             const parts = new URL(href).pathname.split('/').filter(Boolean);
             if (parts.length > 0) channelHandle = parts[parts.length - 1];
          }
        } catch {}

        if (!channelHandle) {
           let textContent = '';
           try {
             if (typeof children === 'string') textContent = children;
             else if (Array.isArray(children)) textContent = children.map((c: any) => typeof c === 'string' ? c : '').join('');
           } catch {}
           if (textContent) channelHandle = '@' + textContent.trim().replace(/\s+/g, '').toLowerCase();
        }

        return <YouTubeChannelBadge href={href} handle={channelHandle} isDarkMode={isDarkMode}>{children}</YouTubeChannelBadge>;
      }

      return (
        <a href={href} target="_blank" rel="noreferrer" className="text-blue-500 hover:underline decoration-2 underline-offset-4">
          {children}
        </a>
      )
    },
  }), [isDarkMode, processTextNodes])

  return (
    <div className="markdown-container selection:bg-blue-500/20 w-full min-w-0 max-w-full">
      <div className="space-y-3 w-full min-w-0 max-w-full">
        {sections.map((section, index) =>
          section.type === 'think' ? (
            <StepTracePanel 
              key={`think-${index}`} 
              content={section.value} 
              isStreaming={isStreaming} 
              components={components}
              toolStream={toolStream}
              isDarkMode={isDarkMode}
            />
          ) : (
            <MemoizedMarkdownBlock key={`text-${index}`} content={section.value} components={components} />
          ),
        )}
      </div>
    </div>
  )
})

export default MarkdownContent;

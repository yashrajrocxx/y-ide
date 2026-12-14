import { useState, memo, useMemo } from 'react'
import { Check, Copy, X } from 'lucide-react'
import MarkdownContent from './MarkdownContent'
import { ChatMessage, Citation } from '../lib/sessions'
import { NeuralConnectPill, useAccentColor } from './DynamicLoaders'

const citationLinkMap = (citations: Citation[] | undefined) =>
  (citations ?? []).reduce<Record<string, string>>((acc, citation) => {
    acc[String(citation.id)] = citation.url
    return acc
  }, {})

function isConfirmationRequest(content: string): boolean {
  if (!content) return false;
  const lower = content.toLowerCase();
  const confirmationKeywords = [
    'please confirm',
    'do you confirm',
    'type "yes"',
    "type 'yes'",
    'type yes',
    'do you want to proceed',
    'confirm to proceed',
    'safety check required',
    'system warning:',
    'to proceed, please',
    'are you sure you want to proceed',
    'explicit human confirmation',
    'confirm your decision'
  ];
  return confirmationKeywords.some(kw => lower.includes(kw));
}

const ChatMessageBubble = memo(function ChatMessageBubble({
  msg,
  isDarkMode,
  isStreaming,
  sessionCitations = {},
  isLatest,
  onSend,
}: {
  msg: ChatMessage;
  isDarkMode: boolean;
  isStreaming?: boolean;
  sessionCitations?: Record<string, any>;
  isLatest?: boolean;
  onSend?: (text: string) => void;
}) {
  const isUser = msg.role === 'user';
  const accent = useAccentColor();
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(msg.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const getBubbleClasses = () => {
    if (!isUser) return ''
    return accent.userMsg;
  }

  const citationLinks = useMemo(() => {
    const links: Record<string, any> = { ...sessionCitations }
    if (msg.citations) {
      msg.citations.forEach(c => {
        links[c.id.toString()] = c
      })
    }
    return links
  }, [msg.citations, sessionCitations])

  return (
    <div className={`flex w-full mb-8 last:mb-0 group ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex flex-col gap-2 max-w-[90%] md:max-w-[85%] min-w-0 ${isUser ? 'items-end' : 'w-full items-start'}`}>
        
        {/* Content */}
        <div className={`text-[15px] leading-relaxed min-w-0 max-w-full break-words ${isUser ? `w-fit px-5 py-3.5 rounded-3xl ${getBubbleClasses()}` : 'w-full text-foreground'}`}>
          {msg.role === 'user' ? (
            <div className="font-medium whitespace-pre-wrap break-words">
               {(() => {
                 if (msg.content.startsWith('/')) {
                   const spaceIdx = msg.content.indexOf(' ')
                   if (spaceIdx !== -1) {
                     const cmd = msg.content.slice(0, spaceIdx)
                     const rest = msg.content.slice(spaceIdx)
                     return <><span className="text-muted-foreground/70">{cmd}</span>{rest}</>
                   }
                   return <span className="text-muted-foreground/70">{msg.content}</span>
                 }
                 return msg.content
               })()}
            </div>
          ) : (
            <div className="space-y-2 w-full min-w-0 max-w-full">
              {msg.content !== '__stream__' && (
                <MarkdownContent 
                  content={msg.content} 
                  isDarkMode={isDarkMode} 
                  isStreaming={isStreaming}
                  citationLinks={citationLinks}
                  toolStream={msg.toolStream}
                />
              )}

              {/* Connecting State */}
              {isStreaming && msg.content === '__stream__' && (
                <div className="flex items-center my-0.5">
                   <NeuralConnectPill />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action Bar (Metadata & Copy) */}
        {!isStreaming && msg.content !== '__stream__' && (
          <div className={`flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity ${isUser ? 'mr-1' : 'ml-1'}`}>
            {!isUser && msg.provider && msg.model && (
              <div className="text-[11px] text-muted-foreground font-bold uppercase tracking-widest flex items-center gap-1.5 px-2 py-1 bg-muted/30 rounded-md border border-border/50">
                <span className="opacity-70">{msg.provider}</span>
                <span className="opacity-40">•</span>
                <span className="truncate max-w-[150px]">{msg.model}</span>
              </div>
            )}
            <button 
              onClick={handleCopy}
              className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors"
              title="Copy message"
            >
              {copied ? <Check size={14} strokeWidth={2} className="text-emerald-500" /> : <Copy size={14} strokeWidth={1.5} />}
            </button>
          </div>
        )}

        {/* Dynamic Proceed / Abort Action Box */}
        {!isUser && !isStreaming && isLatest && isConfirmationRequest(msg.content) && onSend && (
          <div className="mt-2 p-3.5 rounded-2xl border border-amber-500/30 bg-amber-500/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2 duration-300 w-full">
            <div className="flex items-center gap-2.5 text-xs sm:text-[13px] font-medium text-amber-600 dark:text-amber-400">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping shrink-0" />
              <span>Jarvis Safety Check: System modification requires confirmation.</span>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                onClick={() => onSend("Yes, proceed with the proposed action autonomously.")}
                type="button"
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer active:scale-95"
              >
                <Check size={14} />
                Proceed
              </button>
              <button
                onClick={() => onSend("Abort and cancel this proposed operation.")}
                type="button"
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-600/10 hover:bg-rose-600/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 text-xs font-semibold transition-all cursor-pointer active:scale-95"
              >
                <X size={14} />
                Abort
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
})

export default ChatMessageBubble;

import { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import { X, ArrowUp, ArrowDown, ImageIcon, Paperclip, FileText, ChevronDown, Search, Network, RefreshCcw as Loader2, Sparkles } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import ShadowSearchPanel from '../components/ShadowSearchPanel'
import ChatMessageBubble from '../components/ChatMessageBubble'
import { ErrorBoundary } from '../components/ErrorBoundary'
import { useChatStream } from '../lib/useChatStream'
import { useAccentColor } from '../components/DynamicLoaders'
import { Button } from '@/components/ui/button'
import {
  ChatMessage,
  ChatTier,
  createSessionTitle,
  loadSession,
  saveSession,
} from '../lib/sessions'

type ChatPageProps = {
  sessionId: string
  onNewSession: () => void
  onSelectSession: (id: string) => void
  onSessionSaved: () => void
  onToggleMobileNav: () => void
  hasStarted: boolean
  onHasStartedChange: (value: boolean) => void
  theme?: 'dark' | 'light'
}

const starterMessages: ChatMessage[] = [
  {
    role: 'assistant',
    content: 'Ask me to explain the workspace, research a topic, or summarize recent results. I will keep citations clickable at the end of the answer.',
  },
]

const allTiers: ChatTier[] = ['fast', 'mid', 'long', 'reasoning']

const AVAILABLE_TOOLS = [
  { name: 'search', desc: 'Search the live web' },
  { name: 'scrape', desc: 'Extract webpage text' },
  { name: 'youtube', desc: 'YouTube Videos & Transcripts' },
  { name: 'shell', desc: 'Run OS commands & install tools' },
]

export default function ChatPage({
  sessionId,
  hasStarted,
  onHasStartedChange,
  theme = 'dark',
}: ChatPageProps) {
  const accent = useAccentColor()
  const [messages, setMessages] = useState<ChatMessage[]>(starterMessages)
  const [prompt, setPrompt] = useState('')
  const [showScrollToBottom, setShowScrollToBottom] = useState(false)
  const [sessionTitle, setSessionTitle] = useState('New Session')
  const [activeTier, setActiveTier] = useState<ChatTier>('mid')
  const [isReasoningActive, setIsReasoningActive] = useState(false)
  const [attachedFiles, setAttachedFiles] = useState<File[]>([])
  const [showTierDropdown, setShowTierDropdown] = useState(false)
  const [showOptions, setShowOptions] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const [showToolsPopup, setShowToolsPopup] = useState(false)
  const [toolsFilter, setToolsFilter] = useState('')


  const filteredTools = AVAILABLE_TOOLS.filter(t => t.name.startsWith(toolsFilter))

  const isDarkMode = theme === 'dark'

  const sessionCitations = useMemo(() => {
    const map: Record<string, any> = {}
    messages.forEach(m => {
      if (m.citations) {
        m.citations.forEach(c => {
          map[c.id.toString()] = c
        })
      }
    })
    return map
  }, [messages])

  const { streaming, toolsUsed, submitStream } = useChatStream({
    sessionId,
    sessionTitle,
    activeTier,
    isReasoningActive,
    messages,
    setMessages,
    setSessionTitle,
    saveSession,
    createSessionTitle,
  })

  const scrollRef = useRef<HTMLDivElement | null>(null)
  const followLatestRef = useRef(true)
  const isProgrammaticScrollRef = useRef(false)
  const chatEndRef = useRef<HTMLDivElement | null>(null)
  const imageInputRef = useRef<HTMLInputElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const searchInputRef = useRef<HTMLTextAreaElement | null>(null)

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    isProgrammaticScrollRef.current = true;
    if (scrollRef.current && behavior === 'auto') {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    } else {
      chatEndRef.current?.scrollIntoView({ behavior });
    }
    setTimeout(() => {
      isProgrammaticScrollRef.current = false;
    }, 150);
  }, [])

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget
    const distanceToBottom = target.scrollHeight - target.scrollTop - target.clientHeight
    const isAtBottom = distanceToBottom < 150
    if (isAtBottom) {
      followLatestRef.current = true
      setShowScrollToBottom(false)
    } else if (!isProgrammaticScrollRef.current) {
      followLatestRef.current = false
      setShowScrollToBottom(true)
    }
  }, [])

  useEffect(() => {
    if (followLatestRef.current) {
      scrollToBottom(streaming ? 'auto' : 'smooth')
    }
  }, [messages, streaming])

  useEffect(() => {
    let mounted = true
    loadSession(sessionId).then(session => {
      if (!mounted) return
      if (session && session.messages?.length > 0) {
        setMessages(session.messages)
        setSessionTitle(session.title || 'New Session')
        if (session.activeTier) setActiveTier(session.activeTier)
        if (session.reasoningActive !== undefined) setIsReasoningActive(session.reasoningActive)
        onHasStartedChange(true)
      } else {
        setMessages(starterMessages)
        setSessionTitle('New Session')
        onHasStartedChange(false)
      }
    })
    return () => { mounted = false }
  }, [sessionId])

  const submit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault()
    if ((!prompt.trim() && attachedFiles.length === 0) || streaming) return

    const userText = prompt.trim() || (attachedFiles.length > 0 ? "Analyzed files" : "")
    setPrompt('')
    if (searchInputRef.current) {
      searchInputRef.current.style.height = '36px'
    }
    onHasStartedChange(true)
    setAttachedFiles([])
    followLatestRef.current = true

    await submitStream(userText)
  }, [prompt, attachedFiles, streaming, onHasStartedChange, submitStream])

  return (
    <div className="flex-1 flex font-sans bg-background text-foreground relative overflow-hidden h-full">
      {/* Main Center Canvas: Chat Stream + Input */}
      <main className="flex-1 flex flex-col min-w-0 h-full relative">

        {/* Messages Area */}
        {hasStarted && (
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            onWheel={(e) => {
              if (e.deltaY < -5 && scrollRef.current) {
                const target = scrollRef.current;
                const distanceToBottom = target.scrollHeight - target.scrollTop - target.clientHeight;
                if (distanceToBottom >= 150) {
                  followLatestRef.current = false;
                  setShowScrollToBottom(true);
                }
              }
            }}
            onTouchMove={() => {
              if (scrollRef.current) {
                const target = scrollRef.current;
                const distanceToBottom = target.scrollHeight - target.scrollTop - target.clientHeight;
                if (distanceToBottom >= 150) {
                  followLatestRef.current = false;
                  setShowScrollToBottom(true);
                }
              }
            }}
            className="flex-1 overflow-y-auto no-scrollbar px-4 md:px-8 pt-10 pb-40 md:pb-44"
          >
            <div className="w-full max-w-3xl mx-auto flex flex-col gap-8 pb-10">
              <AnimatePresence initial={false}>
                {messages.map((msg, idx) => (
                  <motion.div
                    key={idx}
                    initial={msg.role === 'user'
                      ? { opacity: 0, y: 40, scale: 0.94 }
                      : { opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={msg.role === 'user'
                      ? { duration: 0.38, ease: [0.16, 1, 0.3, 1] }
                      : { duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    className="w-full will-change-transform"
                  >
                    <ErrorBoundary>
                      <ChatMessageBubble
                        msg={msg}
                        isDarkMode={isDarkMode}
                        isStreaming={streaming && idx === messages.length - 1}
                        sessionCitations={sessionCitations}
                        isLatest={idx === messages.length - 1}
                        onSend={(text) => {
                          onHasStartedChange(true);
                          followLatestRef.current = true;
                          submitStream(text);
                        }}
                      />
                    </ErrorBoundary>
                  </motion.div>
                ))}
              </AnimatePresence>
              <div ref={chatEndRef} className="h-4" />
            </div>
          </div>
        )}

        {/* Floating Scroll to Bottom Button */}
        {showScrollToBottom && hasStarted && (
          <div className="absolute bottom-28 md:bottom-28 right-6 md:right-10 z-[50]">
            <Button
              size="icon"
              onClick={() => {
                followLatestRef.current = true
                setShowScrollToBottom(false)
                scrollToBottom('smooth')
              }}
              className="rounded-full shadow-lg h-10 w-10 bg-background/95 border border-border/60 text-foreground hover:bg-muted transition-colors"
            >
              <ArrowDown size={18} strokeWidth={1.5} />
            </Button>
          </div>
        )}

        {/* Input & Empty State Wrapper */}
        <div className={`w-full flex flex-col items-center px-4 transition-all duration-500 ease-in-out ${hasStarted
            ? 'absolute bottom-0 left-0 right-0 z-40 pointer-events-none bg-gradient-to-t from-background from-35% via-background/85 via-80% to-transparent pt-2 pb-4 md:pb-5'
            : 'flex-1 justify-center pb-4 md:pb-6'
          }`}>
          <AnimatePresence>
            {!hasStarted && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, y: -20, filter: "blur(4px)", transition: { duration: 0.2 } }}
                className="flex flex-col items-center text-center mb-10 px-4"
              >
                <img src="/LOGO.svg" alt="AI Logo" className="w-39 h-39 object-contain mb-10 drop-shadow-md transition-transform hover:scale-105 duration-500 dark:invert dark:brightness-110" />
                <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl text-foreground mb-4">
                  What's on your mind?
                </h1>
                <p className="text-sm md:text-base text-muted-foreground leading-relaxed max-w-md">
                  Seamlessly search, research, and ideate with full multi-layer memory context.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.form
            transition={{ type: "tween", ease: "easeOut", duration: 0.3 }}
            onSubmit={submit}
            className={`w-full max-w-3xl relative rounded-[32px] transition-all duration-300 z-40 pointer-events-auto ${isDarkMode
                ? 'bg-[#18181b]/85 border border-white/[0.10] shadow-2xl shadow-black/50'
                : 'bg-white/85 border border-black/[0.08] shadow-xl shadow-black/5'
              } ${isFocused
                ? isDarkMode ? 'bg-[#18181b]/95 border-white/[0.22] shadow-black/70 scale-[1.002]' : 'bg-white/95 border-black/[0.16] shadow-black/10 scale-[1.002]'
                : 'hover:border-black/15 dark:hover:border-white/16'
              }`}
          >
            {attachedFiles.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 px-4 pt-3 pb-1">
                {attachedFiles.map((f, idx) => (
                  <div key={idx} className="flex items-center gap-2 bg-muted rounded-full px-3 py-1 text-xs font-medium">
                    <span className="truncate max-w-[150px]">{f.name}</span>
                    <button
                      type="button"
                      onClick={() => setAttachedFiles(p => p.filter((_, i) => i !== idx))}
                      className="hover:bg-background rounded-full p-0.5 transition-colors text-muted-foreground hover:text-foreground"
                    >
                      <X size={12} strokeWidth={1.5} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-end gap-2 p-2">
              <div className="relative">
                <Button size="icon" variant="ghost" type="button" onClick={() => setShowOptions(!showOptions)} className="rounded-full h-10 w-10 text-muted-foreground hover:text-foreground transition-colors">
                  <Paperclip size={20} strokeWidth={1.5} />
                </Button>
                {showOptions && (
                  <>
                    <div className="fixed inset-0 z-[190]" onClick={() => setShowOptions(false)} />
                    <div className="absolute bottom-full left-0 mb-2 flex flex-col gap-1 rounded-2xl border bg-popover p-2 shadow-xl z-[200] min-w-[200px]">
                      <Button variant="ghost" className="justify-start text-[13px] font-semibold rounded-xl" onClick={() => { imageInputRef.current?.click(); setShowOptions(false); }}>
                        <ImageIcon size={16} strokeWidth={2} className="mr-2 text-muted-foreground" /> Upload images
                      </Button>
                      <Button variant="ghost" className="justify-start text-[13px] font-semibold rounded-xl" onClick={() => { fileInputRef.current?.click(); setShowOptions(false); }}>
                        <FileText size={16} strokeWidth={2} className="mr-2 text-muted-foreground" /> Attach files
                      </Button>
                    </div>
                  </>
                )}
              </div>

              {/* Tool Popup */}
              <AnimatePresence>
                {showToolsPopup && filteredTools.length > 0 && (
                  <motion.div
                    key="tools-backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[190]"
                    onClick={() => setShowToolsPopup(false)}
                  />
                )}
                {showToolsPopup && filteredTools.length > 0 && (
                  <motion.div
                    key="tools-popup"
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute bottom-full left-14 mb-2 flex flex-col gap-1 rounded-2xl border bg-popover p-2 shadow-xl z-[200] min-w-[220px]"
                  >
                    <div className="px-2 py-1 text-xs font-semibold text-muted-foreground uppercase tracking-widest">Available Tools</div>
                    {filteredTools.map(t => (
                      <Button
                        key={t.name}
                        variant="ghost"
                        className="justify-start text-[13px] font-semibold px-2.5 py-1.5 h-auto flex flex-col items-start gap-0.5 rounded-xl"
                        onClick={() => {
                          setPrompt(`/${t.name} `)
                          setShowToolsPopup(false)
                          searchInputRef.current?.focus()
                        }}
                      >
                        <div className="font-semibold text-foreground">/{t.name}</div>
                        <div className="text-[11px] text-muted-foreground">{t.desc}</div>
                      </Button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="relative flex-1 flex">
                {/* Background Overlay for Highlighting */}
                <div
                  id="prompt-overlay"
                  className="absolute inset-0 px-2 py-2.5 text-sm md:text-base pointer-events-none whitespace-pre-wrap break-words overflow-hidden text-foreground"
                >
                  {prompt.startsWith('/') ? (
                    prompt.indexOf(' ') !== -1 ? (
                      <>
                        <span className="relative text-muted-foreground">
                          <span className="absolute -inset-y-[2px] -inset-x-1.5 bg-muted/60 rounded-md border border-border/50"></span>
                          <span className="relative z-10">{prompt.slice(0, prompt.indexOf(' '))}</span>
                        </span>
                        {prompt.slice(prompt.indexOf(' '))}
                      </>
                    ) : (
                      <span className="relative text-muted-foreground">
                        <span className="absolute -inset-y-[2px] -inset-x-1.5 bg-muted/60 rounded-md border border-border/50"></span>
                        <span className="relative z-10">{prompt}</span>
                      </span>
                    )
                  ) : (
                    prompt
                  )}
                  {prompt.endsWith('\n') && <br />}
                </div>

                {/* Transparent Textarea */}
                <textarea
                  ref={searchInputRef}
                  rows={1}
                  className="w-full bg-transparent px-2 py-2.5 text-sm md:text-base outline-none resize-none no-scrollbar overflow-hidden min-h-[40px] max-h-40 placeholder:text-muted-foreground text-transparent caret-foreground relative z-10"
                  onChange={e => {
                    const val = e.target.value
                    setPrompt(val)
                    e.target.style.height = 'auto'
                    e.target.style.height = `${e.target.scrollHeight}px`

                    if (val.startsWith('/') && !val.includes(' ')) {
                      setShowToolsPopup(true)
                      setToolsFilter(val.slice(1).toLowerCase())
                    } else {
                      setShowToolsPopup(false)
                    }
                  }}
                  onScroll={(e) => {
                    const overlay = document.getElementById('prompt-overlay')
                    if (overlay) overlay.scrollTop = e.currentTarget.scrollTop
                  }}
                  onKeyDown={e => {
                    if (showToolsPopup && filteredTools.length > 0) {
                      if (e.key === 'Enter' || e.key === 'Tab') {
                        e.preventDefault()
                        setPrompt(`/${filteredTools[0].name} `)
                        setShowToolsPopup(false)
                        return
                      }
                    }
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      submit(e)
                    }
                  }}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                  placeholder="Message yresearch..."
                  value={prompt}
                />
              </div>

              <div className="flex items-center gap-1 pr-1 pb-1">
                <Button
                  size="icon"
                  variant={isReasoningActive ? 'secondary' : 'ghost'}
                  className={`rounded-full h-9 w-9 transition-colors ${!isReasoningActive && 'text-muted-foreground hover:text-foreground'}`}
                  onClick={() => setIsReasoningActive(!isReasoningActive)}
                  type="button"
                >
                  <Network size={20} strokeWidth={1.5} />
                </Button>

                <div className="relative hidden sm:block">
                  <Button
                    variant="ghost"
                    className="rounded-full h-9 px-3.5 text-muted-foreground hover:text-foreground"
                    onClick={() => setShowTierDropdown(!showTierDropdown)}
                    type="button"
                  >
                    <span className="text-[11px] font-bold uppercase tracking-widest mr-1">{activeTier}</span>
                    <ChevronDown size={14} strokeWidth={1.5} className={`transition-transform duration-200 ${showTierDropdown ? 'rotate-180' : ''}`} />
                  </Button>
                  {showTierDropdown && (
                    <>
                      <div className="fixed inset-0 z-[190]" onClick={() => setShowTierDropdown(false)} />
                      <div className="absolute bottom-full right-0 mb-2 flex flex-col gap-1 rounded-2xl border bg-popover p-2 shadow-xl z-[200] min-w-[120px]">
                        {allTiers.map(t => (
                          <Button
                            key={t}
                            variant={activeTier === t ? 'secondary' : 'ghost'}
                            className="justify-start text-sm capitalize h-9 rounded-xl"
                            onClick={() => { setActiveTier(t); setShowTierDropdown(false); }}
                          >
                            {t}
                          </Button>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                <Button
                  type="submit"
                  size="icon"
                  disabled={(!prompt.trim() && attachedFiles.length === 0) || streaming}
                  className={`rounded-full h-9 w-9 ml-1 transition-all shadow-sm disabled:opacity-50 ${accent.bg}`}
                >
                  {streaming ? <Loader2 size={16} strokeWidth={1.5} className="animate-spin" /> : <ArrowUp size={18} strokeWidth={1.5} />}
                </Button>
              </div>
            </div>
            <input ref={imageInputRef} type="file" accept="image/*" multiple className="hidden" onChange={e => e.target.files && setAttachedFiles(p => [...p, ...Array.from(e.target.files!)])} />
            <input ref={fileInputRef} type="file" multiple className="hidden" onChange={e => e.target.files && setAttachedFiles(p => [...p, ...Array.from(e.target.files!)])} />
          </motion.form>
          <div className="text-center mt-3 text-[11px] text-muted-foreground hidden sm:block">
            AI models can make mistakes. Consider verifying important information.
          </div>
        </div>
      </main>

      {/* Right Canvas: Shadow Search Sidebar */}
      {hasStarted && messages.some(m => m.role === 'assistant') && (
        <aside className="hidden lg:flex w-[320px] xl:w-[380px] flex-shrink-0 border-l bg-background/50 flex-col overflow-hidden relative z-10">
          <div className="flex items-center gap-2 px-6 py-4 border-b border-border/40 bg-background/95 backdrop-blur z-20">
            <Search size={15} strokeWidth={1.5} className="text-muted-foreground shrink-0" />
            <h2 className="text-xs font-semibold tracking-tight text-foreground/90 font-sans">
              Shadow Search
            </h2>
          </div>

          <div className="flex-1 overflow-y-auto no-scrollbar px-6 pt-4 pb-12">
            {(() => {
              const lastAssistant = [...messages].reverse().find(m => m.role === 'assistant')
              if (!lastAssistant) return (
                <div className="text-sm text-muted-foreground text-center py-10 border border-dashed rounded-xl">
                  Awaiting initialization...
                </div>
              )

              return (
                <ShadowSearchPanel
                  toolsUsed={lastAssistant.toolsUsed}
                  citations={lastAssistant.citations}
                  isDarkMode={isDarkMode}
                />
              )
            })()}
          </div>
        </aside>
      )}
    </div>
  )
}

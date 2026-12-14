import { useEffect, useState, useMemo } from 'react'
import { MessageSquare as ChatCircleText, Layers as Stack, Settings2 as GearSix, MessageCircle, Plus, Search as MagnifyingGlass, X, Moon as MoonStars, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { loadSessionSummaries, deleteSession, ChatSessionSummary } from '../lib/sessions'

type PageKey = 'chat' | 'memory' | 'settings'

type SidebarProps = {
  page: PageKey
  setPage: (page: PageKey) => void
  activeSessionId: string
  onNewChat: () => void
  onSelectSession: (id: string) => void
  theme: 'dark' | 'light'
  setTheme: (theme: 'dark' | 'light') => void
  isMobileOpen: boolean
  setIsMobileOpen: (open: boolean) => void
  isMinimized?: boolean
  setIsMinimized?: (min: boolean) => void
}

export default function Sidebar({
  page,
  setPage,
  activeSessionId,
  onNewChat,
  onSelectSession,
  theme,
  setTheme,
  isMobileOpen,
  setIsMobileOpen,
  isMinimized = false,
  setIsMinimized
}: SidebarProps) {
  const [sessionSummaries, setSessionSummaries] = useState<ChatSessionSummary[]>([])
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    loadSessionSummaries().then(setSessionSummaries)
    const handleUpdate = () => loadSessionSummaries().then(setSessionSummaries)
    window.addEventListener('yresearch:sessions-updated', handleUpdate)
    return () => window.removeEventListener('yresearch:sessions-updated', handleUpdate)
  }, [])

  const navItems = [
    { key: 'chat' as PageKey, label: 'Chat', icon: MessageCircle },
    { key: 'memory' as PageKey, label: 'Memory', icon: Stack },
    { key: 'settings' as PageKey, label: 'Settings', icon: GearSix },
  ]

  const filteredSessions = useMemo(() => {
    return sessionSummaries.filter(s => 
      s.title.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }, [sessionSummaries, searchQuery])

  const content = (
    <div className={`flex h-full flex-col bg-background border-r border-border transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden ${isMinimized ? 'w-[64px]' : 'w-[280px]'}`}>
      
      {/* Brand & Theme */}
      <div className="h-16 flex items-center w-[280px] border-b border-border/50 relative flex-shrink-0 px-3">
        <div className="w-10 h-full flex items-center justify-center flex-shrink-0 relative z-10">
          <img 
            src="/LOGO.svg" 
            alt="Logo" 
            className={`w-20 h-20 object-contain absolute transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] dark:invert dark:brightness-110 ${isMinimized ? 'opacity-100 scale-100' : 'opacity-0 scale-50 pointer-events-none'}`} 
          />
        </div>
        
        <span className={`font-extrabold tracking-tight text-lg absolute left-5 whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${isMinimized ? 'opacity-0 -translate-x-4 pointer-events-none' : 'opacity-100 translate-x-0'}`}>
          yresearch.
        </span>

        <div className={`absolute right-4 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${isMinimized ? 'opacity-0 translate-x-4 pointer-events-none' : 'opacity-100 translate-x-0'}`}>
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation()
              setTheme(theme === 'dark' ? 'light' : 'dark')
            }}
            className="h-9 w-9 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted/50 transition-colors"
          >
            {theme === 'dark' ? <Sun size={18} strokeWidth={1.5} /> : <MoonStars size={18} strokeWidth={1.5} />}
          </Button>
        </div>
      </div>

      {/* Global Navigation */}
      <div className="p-3 w-[280px] space-y-1">
        {navItems.map(({ key, label, icon: Icon }) => {
          const active = page === key
          return (
            <Button
              key={key}
              onClick={() => { 
                setPage(key); 
                setIsMobileOpen(false); 
              }}
              variant={active ? 'secondary' : 'ghost'}
              title={isMinimized ? label : undefined}
              className={`w-full justify-start h-10 px-0 overflow-hidden relative rounded-xl transition-colors ${active ? 'bg-muted/60 text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground hover:bg-muted/30'}`}
            >
              <div className="w-10 h-full flex items-center justify-center flex-shrink-0">
                <Icon size={16} strokeWidth={active ? 2 : 1.5} className={active ? 'text-primary' : ''} />
              </div>
              <span className={`text-[13px] font-semibold ml-3 whitespace-nowrap transition-opacity duration-300 ${isMinimized ? 'opacity-0' : 'opacity-100'}`}>
                {label}
              </span>
            </Button>
          )
        })}
      </div>

      {/* Sessions Section */}
      <div className="flex-1 flex flex-col min-h-0 pt-2 px-3 w-[280px]">
        <div className="flex items-center relative h-8 mb-2">
          <div className="w-10 h-full flex items-center justify-center flex-shrink-0 absolute left-0">
             <Button 
                size="icon" 
                variant="ghost"
                title="New Chat"
                onClick={() => { 
                  onNewChat(); 
                  setIsMobileOpen(false); 
                }} 
                className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
              >
                <Plus size={16} strokeWidth={1.5} />
              </Button>
          </div>
          <span className={`text-[11px] font-bold uppercase tracking-widest text-muted-foreground whitespace-nowrap absolute left-[44px] transition-all duration-300 ${isMinimized ? 'opacity-0 -translate-x-2' : 'opacity-100 translate-x-0'}`}>
            Sessions
          </span>
        </div>

        <div className={`flex flex-col min-h-0 w-full transition-all duration-300 ${isMinimized ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
          <div className="relative mb-4 mt-2">
            <MagnifyingGlass size={14} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/60" />
            <input 
              type="text"
              placeholder="Search..." 
              className="w-full bg-muted/30 border border-transparent focus:border-border rounded-xl py-2 pl-9 pr-3 text-[13px] font-medium outline-none transition-all placeholder:text-muted-foreground/60"
              value={searchQuery} 
              onChange={e => setSearchQuery(e.target.value)} 
            />
          </div>

          <ScrollArea className="flex-1 -mx-2 px-2">
            <div className="flex flex-col gap-1 pb-6 px-1">
              {filteredSessions.map(s => (
                <div key={s.id} className="relative group w-full" title={s.title}>
                  <button 
                    onClick={() => { 
                      onSelectSession(s.id); 
                      setIsMobileOpen(false); 
                    }} 
                    className={`flex w-full items-center gap-2 rounded-xl py-2 transition-colors text-[13px] px-3 text-left ${
                      page === 'chat' && activeSessionId === s.id 
                        ? 'bg-muted/60 text-foreground font-semibold shadow-sm' 
                        : 'text-muted-foreground font-medium hover:bg-muted/30 hover:text-foreground'
                    }`}
                  >
                    <ChatCircleText size={14} strokeWidth={page === 'chat' && activeSessionId === s.id ? 2 : 1.5} className="flex-shrink-0 opacity-70" />
                    <span className="truncate flex-1">{s.title}</span>
                  </button>
                  <button 
                    type="button"
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      deleteSession(s.id).then(() => {
                        if (activeSessionId === s.id) onNewChat();
                        loadSessionSummaries().then(setSessionSummaries);
                      }); 
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 h-6 w-6 flex items-center justify-center rounded-md opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
                  >
                    <X size={12} strokeWidth={1.5} />
                  </button>
                </div>
              ))}
              {filteredSessions.length === 0 && (
                <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground opacity-50">
                  <span className="text-[13px] font-medium">No sessions found</span>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Sidebar (Collapsible) */}
      <aside 
        className={`hidden md:flex flex-col flex-shrink-0 h-full bg-background relative z-20 cursor-pointer ${isMinimized ? 'hover:bg-muted/10' : ''}`} 
        onClick={() => {
          if (isMinimized && setIsMinimized) setIsMinimized(false)
        }}
      >
        {content}
      </aside>

      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 z-[100] bg-background/80 backdrop-blur-sm md:hidden"
          onClick={() => setIsMobileOpen(false)}
        >
          <div 
            className="fixed inset-y-0 left-0 w-3/4 max-w-[300px] bg-background border-r shadow-2xl animate-in slide-in-from-left"
            onClick={e => e.stopPropagation()}
          >
            {content}
          </div>
        </div>
      )}
    </>
  )
}

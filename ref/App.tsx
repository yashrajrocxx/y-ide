import { lazy, Suspense, useEffect, useState } from 'react'
import ChatPage from './pages/ChatPage'
const MemoryPage = lazy(() => import('./pages/MemoryPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
import Sidebar from './components/Sidebar'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu as List } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Toaster } from 'sonner'

type PageKey = 'chat' | 'memory' | 'settings'

export default function App() {
  const [activeSessionId, setActiveSessionId] = useState(() => String(Date.now()))
  const [page, setPage] = useState<PageKey>('chat')
  const [hasChatStarted, setHasChatStarted] = useState(false)
  const [theme, setTheme] = useState<'dark' | 'light'>(() => (localStorage.getItem('yresearch.theme') as 'dark' | 'light' | null) ?? 'dark')
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false)
  const [isSidebarMinimized, setIsSidebarMinimized] = useState(() => (localStorage.getItem('yresearch.sidebarMinimized') === 'true'))

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.className = theme // For Tailwind v4/shadcn dark mode
    document.documentElement.style.colorScheme = theme
    localStorage.setItem('yresearch.theme', theme)
  }, [theme])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd/Ctrl + K to open new chat
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        openNewChat()
      }
      // Cmd/Ctrl + / to focus input
      if ((e.metaKey || e.ctrlKey) && e.key === '/') {
        e.preventDefault()
        const chatInput = document.querySelector('textarea')
        if (chatInput) chatInput.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const openNewChat = () => {
    setActiveSessionId(String(Date.now()))
    setHasChatStarted(false)
    setPage('chat')
  }

  const selectSession = (id: string) => {
    setActiveSessionId(id)
    setPage('chat')
  }

  return (
    <div className="h-screen w-screen bg-background text-foreground flex font-sans transition-colors duration-300 overflow-hidden selection:bg-primary/20">
      
      <Sidebar 
        page={page}
        setPage={setPage}
        activeSessionId={activeSessionId}
        onNewChat={openNewChat}
        onSelectSession={selectSession}
        theme={theme}
        setTheme={setTheme}
        isMobileOpen={isMobileNavOpen}
        setIsMobileOpen={setIsMobileNavOpen}
        isMinimized={isSidebarMinimized}
        setIsMinimized={(val) => {
          setIsSidebarMinimized(val)
          localStorage.setItem('yresearch.sidebarMinimized', String(val))
        }}
      />

      {/* Main Content Area */}
      <main 
        className="flex-1 flex flex-col relative min-w-0 h-full overflow-hidden"
        onPointerDownCapture={() => {
          if (!isSidebarMinimized && window.innerWidth >= 768) {
            setIsSidebarMinimized(true)
            localStorage.setItem('yresearch.sidebarMinimized', 'true')
          }
        }}
      >
        <div className="md:hidden absolute top-3 left-3 z-50">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsMobileNavOpen(true)}
            className="h-10 w-10 bg-background/50 backdrop-blur rounded-full border shadow-sm"
          >
            <List size={18} strokeWidth={1.5} />
          </Button>
        </div>

        <AnimatePresence mode="wait">

          {page === 'chat' && (
            <motion.div
              key="chat"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="flex-1 flex flex-col h-full"
            >
              <ChatPage
                sessionId={activeSessionId}
                onNewSession={openNewChat}
                onSelectSession={selectSession}
                onSessionSaved={() => undefined}
                onToggleMobileNav={() => setIsMobileNavOpen(true)}
                hasStarted={hasChatStarted}
                onHasStartedChange={setHasChatStarted}
                theme={theme}
              />
            </motion.div>
          )}

          <Suspense fallback={<div className="flex-1 flex items-center justify-center"><div className="animate-pulse text-muted-foreground text-sm">Loading...</div></div>}>
            {page === 'memory' && (
              <motion.div
                key="memory"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="flex-1 flex flex-col h-full"
              >
                <MemoryPage theme={theme} />
              </motion.div>
            )}

            {page === 'settings' && (
              <motion.div
                key="settings"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="flex-1 flex flex-col h-full"
              >
                <SettingsPage theme={theme} />
              </motion.div>
            )}
          </Suspense>
        </AnimatePresence>
      </main>
      <Toaster theme={theme} position="bottom-right" className="font-sans" />
    </div>
  )
}

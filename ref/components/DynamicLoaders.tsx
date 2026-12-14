import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Sparkles, Globe, Database, Youtube, Terminal, Cpu, Loader2, ChevronDown, ChevronRight } from 'lucide-react'

export function useAccentColor() {
  const [accent, setAccent] = useState(() => localStorage.getItem('yresearch.userBubbleColor') || 'neutral')

  useEffect(() => {
    const handleThemeUpdate = () => {
      setAccent(localStorage.getItem('yresearch.userBubbleColor') || 'neutral')
    }
    window.addEventListener('yresearch:theme-updated', handleThemeUpdate)
    return () => window.removeEventListener('yresearch:theme-updated', handleThemeUpdate)
  }, [])

  const getAccentClass = () => {
    switch (accent) {
      case 'blue': return {
        bg: 'bg-blue-100 hover:bg-blue-200 text-blue-900 dark:bg-blue-500/20 dark:hover:bg-blue-500/30 dark:text-blue-200 border border-blue-500/30 shadow-sm',
        userMsg: 'bg-blue-100 text-blue-900 dark:bg-blue-500/15 dark:text-blue-200',
        subtle: 'bg-blue-500/10 border-blue-500/30 text-blue-600 dark:text-blue-400',
        dot: 'bg-blue-500',
        ping: 'bg-blue-400',
        text: 'text-blue-500 dark:text-blue-400'
      }
      case 'purple': return {
        bg: 'bg-purple-100 hover:bg-purple-200 text-purple-900 dark:bg-purple-500/20 dark:hover:bg-purple-500/30 dark:text-purple-200 border border-purple-500/30 shadow-sm',
        userMsg: 'bg-purple-100 text-purple-900 dark:bg-purple-500/15 dark:text-purple-200',
        subtle: 'bg-purple-500/10 border-purple-500/30 text-purple-600 dark:text-purple-400',
        dot: 'bg-purple-500',
        ping: 'bg-purple-400',
        text: 'text-purple-500 dark:text-purple-400'
      }
      case 'emerald': return {
        bg: 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900 dark:bg-emerald-500/20 dark:hover:bg-emerald-500/30 dark:text-emerald-200 border border-emerald-500/30 shadow-sm',
        userMsg: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-200',
        subtle: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400',
        dot: 'bg-emerald-500',
        ping: 'bg-emerald-400',
        text: 'text-emerald-500 dark:text-emerald-400'
      }
      case 'rose': return {
        bg: 'bg-rose-100 hover:bg-rose-200 text-rose-900 dark:bg-rose-500/20 dark:hover:bg-rose-500/30 dark:text-rose-200 border border-rose-500/30 shadow-sm',
        userMsg: 'bg-rose-100 text-rose-900 dark:bg-rose-500/15 dark:text-rose-200',
        subtle: 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400',
        dot: 'bg-rose-500',
        ping: 'bg-rose-400',
        text: 'text-rose-500 dark:text-rose-400'
      }
      case 'amber': return {
        bg: 'bg-amber-100 hover:bg-amber-200 text-amber-900 dark:bg-amber-500/20 dark:hover:bg-amber-500/30 dark:text-amber-200 border border-amber-500/30 shadow-sm',
        userMsg: 'bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-200',
        subtle: 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400',
        dot: 'bg-amber-500',
        ping: 'bg-amber-400',
        text: 'text-amber-500 dark:text-amber-400'
      }
      default: return {
        bg: 'bg-muted hover:bg-muted/80 text-foreground border border-border/40 shadow-sm',
        userMsg: 'bg-muted/80 text-foreground dark:bg-muted/50 dark:text-foreground',
        subtle: 'bg-foreground/10 border-foreground/20 text-foreground',
        dot: 'bg-foreground',
        ping: 'bg-foreground/70',
        text: 'text-foreground'
      }
    }
  }

  return { accent, ...getAccentClass() }
}

export function NeuralConnectPill() {
  const accent = useAccentColor()
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="inline-flex items-center gap-2.5 py-0.5 text-xs sm:text-[13px] font-sans select-none"
    >
      <Loader2 size={13} className={`animate-spin shrink-0 ${accent.text}`} />
      <span className="text-foreground/85 font-medium tracking-normal animate-pulse">
        Synthesizing response...
      </span>
    </motion.div>
  )
}

export function StepAccordionHeader({ 
  isActive, 
  isExpanded, 
  onClick, 
  icon: Icon, 
  label, 
  sublabel,
  disabled 
}: { 
  isActive: boolean
  isExpanded: boolean
  onClick: () => void
  icon: any
  label: string
  sublabel?: string
  disabled?: boolean
}) {
  const accent = useAccentColor()
  
  return (
    <button 
      onClick={onClick} 
      disabled={disabled}
      type="button"
      className="group flex items-center justify-between gap-2.5 py-1 -ml-2 px-2 rounded-lg text-xs sm:text-[13px] font-sans font-medium text-muted-foreground hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5 transition-all select-none w-fit max-w-full outline-none focus:outline-none cursor-pointer"
    >
      <div className="flex items-center gap-2 min-w-0">
        <Icon size={14} className={`shrink-0 ${isActive ? `animate-pulse ${accent.text}` : "opacity-75 group-hover:opacity-100"}`} />
        <span className={`truncate tracking-normal font-medium ${isActive ? 'text-foreground font-semibold' : 'text-foreground/85'}`}>{label}</span>
        {sublabel && (
          <span className="truncate text-xs text-muted-foreground/70 max-w-[180px] sm:max-w-[280px] font-sans font-normal">
            {sublabel}
          </span>
        )}
      </div>
      {!disabled && (
        <span className="shrink-0 opacity-40 group-hover:opacity-80 transition-opacity ml-1.5 flex items-center">
          {isExpanded ? <ChevronDown size={14} className="transition-transform duration-200" /> : <ChevronRight size={14} className="transition-transform duration-200" />}
        </span>
      )}
    </button>
  )
}

export function ReasoningBadge({ isActive }: { isActive: boolean }) {
  return (
    <StepAccordionHeader 
      isActive={isActive} 
      isExpanded={false} 
      onClick={() => {}} 
      icon={Sparkles} 
      label={isActive ? "Reasoning..." : "Thought process"} 
      disabled={true}
    />
  )
}

export function ToolExecutionBadge({ name, actionText, isActive }: { name: string, actionText: string, isActive: boolean }) {
  let Icon = Terminal
  const lower = name?.toLowerCase() || ''
  if (lower === 'search') Icon = Globe
  else if (lower === 'scrape') Icon = Cpu
  else if (lower === 'memory') Icon = Database
  else if (lower === 'youtube') Icon = Youtube

  return (
    <StepAccordionHeader 
      isActive={isActive} 
      isExpanded={false} 
      onClick={() => {}} 
      icon={Icon} 
      label={actionText} 
      disabled={true}
    />
  )
}

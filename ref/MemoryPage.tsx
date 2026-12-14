import { useEffect, useMemo, useState } from 'react'
import { Database, Search as MagnifyingGlass, RefreshCcw as ArrowsClockwise, Activity, Layers, ArrowUpRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { fetchJson } from '../lib/api'
import { motion, Variants } from 'framer-motion'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid } from 'recharts'

type Stats = Record<string, number>

type MemoryRow = {
  id: number
  content: string
  layer: string
  strength?: number
  version?: number
  created_at?: number
  last_accessed?: number
  metadata?: string
  kind?: string
  active?: number
}

const layerOrder = ['episodic', 'semantic', 'narrative', 'procedural', 'associative', 'temporal', 'environmental', 'versioned', 'archive']

const layerColors: Record<string, string> = {
  episodic: 'bg-blue-500/10 text-blue-500 border-blue-500/30',
  semantic: 'bg-purple-500/10 text-purple-500 border-purple-500/30',
  narrative: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30',
  procedural: 'bg-amber-500/10 text-amber-500 border-amber-500/30',
  associative: 'bg-rose-500/10 text-rose-500 border-rose-500/30',
  temporal: 'bg-indigo-500/10 text-indigo-500 border-indigo-500/30',
  environmental: 'bg-cyan-500/10 text-cyan-500 border-cyan-500/30',
  versioned: 'bg-slate-500/10 text-slate-500 border-slate-500/30',
  archive: 'bg-zinc-500/10 text-zinc-500 border-zinc-500/30',
}

const layerHexColors: Record<string, string> = {
  episodic: '#3b82f6',
  semantic: '#a855f7',
  narrative: '#10b981',
  procedural: '#f59e0b',
  associative: '#f43f5e',
  temporal: '#6366f1',
  environmental: '#06b6d4',
  versioned: '#64748b',
  archive: '#71717a',
}

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.04 }
  }
}

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { type: "tween", ease: "easeOut", duration: 0.4 } }
}

export default function MemoryPage({ theme = 'dark' }: { theme?: 'dark' | 'light' }) {
  const [stats, setStats] = useState<Stats>({})
  const [rows, setRows] = useState<MemoryRow[]>([])
  const [offset, setOffset] = useState(0)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')

  const load = async (nextOffset = 0, append = false) => {
    setLoading(true)
    try {
      const [statsPayload, memoryPayload] = await Promise.all([
        fetchJson<Stats>('/stats'),
        fetchJson<MemoryRow[]>(`/memory?limit=24&offset=${nextOffset}`),
      ])
      setStats(statsPayload)
      setRows((current) => (append ? [...current, ...memoryPayload] : memoryPayload))
      setOffset(nextOffset)
    } catch {
      if (!append) setRows([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load(0, false)
  }, [])

  const visibleRows = useMemo(() => {
    let filtered = rows
    if (filter !== 'all') {
      filtered = filtered.filter(n => n.layer === filter)
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      filtered = filtered.filter(n => n.content.toLowerCase().includes(q) || String(n.id).includes(q))
    }
    return filtered
  }, [rows, filter, searchQuery])

  const chartData = useMemo(() => {
    return layerOrder.map(layer => ({
      name: layer.charAt(0).toUpperCase() + layer.slice(1),
      count: stats[layer] || 0,
      layer: layer,
    }))
  }, [stats])

  const totalNodes = useMemo(() => Object.values(stats).reduce((a, b) => a + b, 0), [stats])
  
  const dominantLayer = useMemo(() => {
    if (Object.keys(stats).length === 0) return 'None'
    let max = 0
    let dominant = 'None'
    for (const [layer, count] of Object.entries(stats)) {
      if (count > max && layerOrder.includes(layer)) {
        max = count
        dominant = layer
      }
    }
    return dominant.charAt(0).toUpperCase() + dominant.slice(1)
  }, [stats])

  return (
    <div className="h-full w-full overflow-y-auto scroll-smooth bg-background text-foreground font-sans">
      <motion.section 
        initial="hidden"
        animate="show"
        variants={containerVariants}
        className="px-4 pb-24 pt-14 md:pt-16 md:px-8"
      >
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
          
          <motion.div variants={itemVariants} className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between px-2 border-b border-border/40 pb-6">
            <div className="max-w-2xl">
              <h1 className="text-2xl font-bold tracking-tight md:text-3xl text-foreground">
                Memory Analytics
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Semantic graph distribution and node evolution.
              </p>
            </div>

            <Button onClick={() => void load(0, false)} variant="ghost" className="gap-2 rounded-lg h-9 px-4 text-xs font-semibold transition-all hover:bg-muted/30 w-fit">
              <ArrowsClockwise size={14} strokeWidth={2} />
              Refresh
            </Button>
          </motion.div>

          {/* Aggregated Stats & Chart */}
          <motion.div variants={containerVariants} className="grid gap-6 grid-cols-1 lg:grid-cols-4 px-2 mt-4">
             {/* Left Column: KPI Cards */}
             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4 lg:col-span-1">
                <motion.div variants={itemVariants} className="p-5 rounded-2xl border border-border/40 bg-background/50 shadow-sm flex flex-col justify-center gap-1 group">
                   <div className="flex items-center gap-2 text-muted-foreground">
                     <Layers size={14} strokeWidth={2} className="text-primary" />
                     <span className="font-semibold text-xs uppercase tracking-widest">Total Nodes</span>
                   </div>
                   <div className="mt-2 text-3xl font-extrabold tracking-tight text-foreground">{loading ? '...' : totalNodes}</div>
                </motion.div>

                <motion.div variants={itemVariants} className="p-5 rounded-2xl border border-border/40 bg-background/50 shadow-sm flex flex-col justify-center gap-1 group">
                   <div className="flex items-center gap-2 text-muted-foreground">
                     <Activity size={14} strokeWidth={2} className="text-emerald-500" />
                     <span className="font-semibold text-xs uppercase tracking-widest">Dominant</span>
                   </div>
                   <div className="mt-2 text-xl font-extrabold tracking-tight text-foreground">{loading ? '...' : dominantLayer}</div>
                </motion.div>
             </div>

             {/* Right Column: Recharts Visualization */}
             <motion.div variants={itemVariants} className="p-5 rounded-2xl border border-border/40 bg-background/50 shadow-sm lg:col-span-3 flex flex-col h-[220px]">
                <div className="font-semibold text-[11px] uppercase tracking-widest text-muted-foreground mb-4 flex items-center gap-2">
                  Distribution <ArrowUpRight size={14} />
                </div>
                <div className="flex-1 w-full -ml-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                      <XAxis 
                        dataKey="name" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fontSize: 9, fill: 'currentColor', opacity: 0.5 }} 
                        dy={5}
                        interval="preserveStartEnd"
                      />
                      <YAxis hide={true} />
                      <Tooltip 
                        cursor={{ fill: 'currentColor', opacity: 0.03 }}
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="bg-popover border border-border shadow-md rounded-md px-3 py-1.5 text-[11px] font-bold text-popover-foreground flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: payload[0].payload.layer ? layerHexColors[payload[0].payload.layer as string] : '#8884d8' }} />
                                {payload[0].payload.name}: {payload[0].value}
                              </div>
                            )
                          }
                          return null
                        }}
                      />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={32} animationDuration={1000}>
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={layerHexColors[entry.layer] || '#8884d8'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
             </motion.div>
          </motion.div>

          {/* Detailed Data Table */}
          <motion.div variants={itemVariants} className="mt-6 mx-2">
             <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 p-4 border-b border-border/40">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar w-full xl:w-auto pb-2 xl:pb-0">
                  <Button 
                    size="sm" 
                    variant={filter === 'all' ? 'secondary' : 'ghost'} 
                    onClick={() => setFilter('all')}
                    className="rounded-full px-4 text-[12px] font-semibold tracking-wide transition-all h-8 shrink-0"
                  >
                    All
                  </Button>
                  {layerOrder.map(l => (
                    <Button 
                      key={l} 
                      size="sm" 
                      variant={filter === l ? 'secondary' : 'ghost'} 
                      onClick={() => setFilter(l)} 
                      className={`capitalize rounded-full px-4 text-[12px] font-semibold tracking-wide transition-all h-8 shrink-0 ${filter === l ? layerColors[l].split(' ')[0] + ' text-' + layerColors[l].split(' ')[1].split('-')[1] + '-600' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      {l}
                    </Button>
                  ))}
                </div>
                <div className="w-full xl:w-80 relative group shrink-0">
                  <MagnifyingGlass size={16} strokeWidth={2} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground/60 transition-colors group-hover:text-foreground" />
                  <Input 
                    type="text" 
                    placeholder="Search memories..."
                    className="pl-11 h-10 rounded-full bg-muted/20 border-border/40 focus-visible:ring-1 focus-visible:ring-primary/20 transition-all shadow-none text-sm"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                  />
                </div>
             </div>
             
             <div className="overflow-x-auto">
               <Table className="min-w-[800px]">
                 <TableHeader className="bg-transparent">
                   <TableRow className="hover:bg-transparent border-border/30">
                     <TableHead className="w-[80px] py-4 text-[10px] uppercase tracking-widest font-bold text-muted-foreground/60 pl-6">ID</TableHead>
                     <TableHead className="w-[130px] py-4 text-[10px] uppercase tracking-widest font-bold text-muted-foreground/60">Layer</TableHead>
                     <TableHead className="py-4 text-[10px] uppercase tracking-widest font-bold text-muted-foreground/60">Memory Content</TableHead>
                     <TableHead className="w-[120px] text-right py-4 text-[10px] uppercase tracking-widest font-bold text-muted-foreground/60 pr-6">Strength</TableHead>
                   </TableRow>
                 </TableHeader>
                 <TableBody>
                   {visibleRows.map((row) => (
                     <TableRow key={row.id} className="group transition-colors hover:bg-muted/10 border-border/20">
                       <TableCell className="font-mono text-[11px] text-muted-foreground/50 group-hover:text-muted-foreground transition-colors pl-6">#{row.id}</TableCell>
                       <TableCell>
                         <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${layerColors[row.layer] || 'bg-muted/10 text-muted-foreground border-border/50'}`}>
                           {row.layer}
                         </span>
                       </TableCell>
                       <TableCell className="font-medium text-[13px] leading-relaxed text-foreground/80 max-w-[500px]">
                         <div className="relative group/cell w-full">
                           <div className="truncate py-1 w-full text-left">
                             {row.content}
                           </div>
                           <div className="absolute z-50 left-0 top-0 invisible opacity-0 group-hover/cell:visible group-hover/cell:opacity-100 transition-all duration-200 w-max max-w-[600px] p-4 bg-background border border-border/50 rounded-xl shadow-xl">
                             <div className="whitespace-pre-wrap break-words">{row.content}</div>
                           </div>
                         </div>
                       </TableCell>
                       <TableCell className="pr-6">
                         <div className="flex flex-col gap-1.5 items-end w-full">
                           <span className="font-mono text-[10px] font-bold text-muted-foreground/70">
                             {(row.strength ?? 1.0).toFixed(2)}
                           </span>
                           <div className="w-16 h-1 rounded-full bg-muted/30 overflow-hidden ml-auto">
                             <div 
                               className="h-full rounded-full transition-all duration-1000 ease-out"
                               style={{ 
                                 width: `${Math.min(100, ((row.strength ?? 1.0) / 5) * 100)}%`, // Normalize assuming 5 is max
                                 backgroundColor: layerHexColors[row.layer] || 'hsl(var(--primary))'
                               }} 
                             />
                           </div>
                         </div>
                       </TableCell>
                     </TableRow>
                   ))}
                   {loading && visibleRows.length === 0 && (
                     Array.from({ length: 5 }).map((_, i) => (
                       <TableRow key={`skel-${i}`} className="border-border/20">
                         <TableCell className="pl-6"><div className="h-4 w-8 bg-muted/30 rounded animate-pulse" /></TableCell>
                         <TableCell><div className="h-5 w-20 bg-muted/30 rounded-full animate-pulse" /></TableCell>
                         <TableCell><div className="h-4 w-3/4 max-w-sm bg-muted/30 rounded animate-pulse" /></TableCell>
                         <TableCell className="pr-6">
                           <div className="flex flex-col items-end gap-1.5">
                             <div className="h-3 w-6 bg-muted/30 rounded animate-pulse" />
                             <div className="h-1 w-16 bg-muted/30 rounded-full animate-pulse" />
                           </div>
                         </TableCell>
                       </TableRow>
                     ))
                   )}
                   {!loading && visibleRows.length === 0 && (
                     <TableRow>
                       <TableCell colSpan={4} className="h-48 text-center text-muted-foreground">
                         <div className="flex flex-col items-center justify-center gap-2">
                           <MagnifyingGlass size={20} strokeWidth={1.5} className="text-muted-foreground/40" />
                           <p className="text-xs font-medium">No memory nodes found.</p>
                         </div>
                       </TableCell>
                     </TableRow>
                   )}
                 </TableBody>
               </Table>
             </div>
             
             {/* Pagination Footer */}
             {visibleRows.length > 0 && (
               <div className="p-3 border-t border-border/30 bg-muted/5 flex justify-center">
                 <Button onClick={() => void load(offset + 24, true)} variant="ghost" className="rounded-full h-8 px-6 text-[11px] font-semibold transition-all hover:bg-muted/20">
                   Load older memories
                 </Button>
               </div>
             )}
          </motion.div>
        </div>
      </motion.section>
    </div>
  )
}

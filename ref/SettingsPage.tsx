import { useEffect, useState } from 'react'
import { ChevronDown, Globe, Key, Moon, Network, Play, RefreshCcw, Save, Settings2, Palette, CheckCircle2, Terminal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { fetchJson } from '../lib/api'
import { motion, Variants, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'

type ConfigPayload = Record<string, any>
type SearchProvider = 'searxng' | 'google_cse'
type AiProvider = 'local' | 'openrouter' | 'deepseek'
type TaskTier = 'fast' | 'mid' | 'long' | 'reasoning' | 'memory'

const taskTiers: TaskTier[] = ['fast', 'mid', 'long', 'reasoning', 'memory']
const aiProviders: AiProvider[] = ['local', 'openrouter', 'deepseek']

const providerNames: Record<AiProvider, string> = {
  local: 'llama.cpp',
  openrouter: 'OpenRouter',
  deepseek: 'DeepSeek',
}

const defaultConfig: ConfigPayload = {
  apiKeys: { openRouter: '', deepSeek: '', groq: '', googleSearchApiKey: '', googleSearchCx: '' },
  models: {
    fast: { model: 'google/gemini-2.0-flash-lite-001' },
    mid: { model: 'deepseek/deepseek-chat' },
    long: { model: 'google/gemini-2.0-pro-exp-02-05' },
    reasoning: { model: 'deepseek/deepseek-reasoner' },
    memory: { model: 'gemma-2-9b-it' },
    local: { endpoint: 'http://localhost:8001', model: 'gemma-2-9b-it', apiKey: '', active: true },
    openrouter: { endpoint: 'https://openrouter.ai/api/v1', model: 'deepseek/deepseek-chat', active: true },
    deepseek: { endpoint: 'https://api.deepseek.com/v1', model: 'deepseek-chat', active: false },
  },
  taskRouting: { fast: 'openrouter', mid: 'openrouter', long: 'openrouter', reasoning: 'openrouter', memory: 'local' },
  useWebSearchFallback: true,
  searchProvider: 'searxng',
  scraperProvider: 'trafilatura',
  search: { searxngUrl: 'http://localhost:8080', searxngPath: '/search', googleCx: '' },
  theme: { accentHue: 210, mode: 'system', userBubbleColor: 'neutral' },
  usePromptCaching: true,
  useMultimodal: false,
  dreamCycle: { autoRun: true, intervalHours: 24 },
  shellTool: { enabled: true, customInstructions: '' },
}

function isRecord(value: unknown): value is Record<string, any> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function parseConfigValue(value: unknown): ConfigPayload {
  let current = value
  for (let i = 0; i < 3; i += 1) {
    if (typeof current !== 'string') break
    try {
      current = JSON.parse(current)
    } catch {
      break
    }
  }
  return isRecord(current) ? current : {}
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

function CustomSelect({ value, options, onChange, className }: { value: string, options: {value: string, label: string}[], onChange: (v: string) => void, className?: string }) {
  const [open, setOpen] = useState(false)
  const selected = options.find(o => o.value === value)

  return (
    <div className={`relative ${className}`} tabIndex={0} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false) }}>
       <div 
         onClick={() => setOpen(!open)}
         className="w-full h-full bg-transparent font-medium cursor-pointer text-sm pr-2 text-foreground flex items-center justify-between"
       >
         <span>{selected?.label || value}</span>
         <ChevronDown size={14} strokeWidth={1.5} className="text-muted-foreground" />
       </div>
       
       <AnimatePresence>
         {open && (
            <motion.div
               initial={{ opacity: 0, y: -5, scale: 0.95 }}
               animate={{ opacity: 1, y: 0, scale: 1 }}
               exit={{ opacity: 0, y: -5, scale: 0.95 }}
               transition={{ duration: 0.15, ease: "easeOut" }}
               className="absolute z-[100] top-full left-0 mt-2 w-full min-w-[140px] rounded-xl border border-border bg-background/95 backdrop-blur-md shadow-lg p-1"
            >
               {options.map(opt => (
                 <div
                   key={opt.value}
                   onMouseDown={() => { onChange(opt.value); setOpen(false) }}
                   className={`px-3 py-2 text-sm rounded-lg cursor-pointer transition-colors ${value === opt.value ? 'bg-primary/10 text-primary font-semibold' : 'hover:bg-muted text-foreground'}`}
                 >
                   {opt.label}
                 </div>
               ))}
            </motion.div>
         )}
       </AnimatePresence>
    </div>
  )
}

function CustomCombobox({ value, options, onChange, placeholder = "" }: { value: string, options: string[], onChange: (v: string) => void, placeholder?: string }) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")

  const filtered = options.filter(o => o.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="relative w-full" tabIndex={0} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false) }}>
       <Input 
          type="text"
          value={open ? search : value}
          onChange={e => {
             if (open) setSearch(e.target.value)
             else onChange(e.target.value)
          }}
          onFocus={() => { setOpen(true); setSearch("") }}
          placeholder={placeholder}
          className="h-9 w-full rounded-xl px-3 bg-background border-border text-xs focus-visible:ring-1 focus-visible:ring-primary/30 shadow-sm"
       />
       <AnimatePresence>
         {open && options.length > 0 && (
            <motion.div
               initial={{ opacity: 0, y: -5, scale: 0.95 }}
               animate={{ opacity: 1, y: 0, scale: 1 }}
               exit={{ opacity: 0, y: -5, scale: 0.95 }}
               transition={{ duration: 0.15, ease: "easeOut" }}
               className="absolute z-[100] top-full left-0 mt-2 w-full max-h-60 overflow-y-auto rounded-xl border border-border bg-background/95 backdrop-blur-md shadow-lg p-1"
            >
               {filtered.length === 0 ? (
                  <div className="px-3 py-2 text-xs text-muted-foreground text-center">No models found.</div>
               ) : (
                  filtered.map(opt => (
                    <div
                      key={opt}
                      onMouseDown={() => { onChange(opt); setOpen(false) }}
                      className={`px-3 py-2 text-xs rounded-lg cursor-pointer transition-colors hover:bg-muted text-foreground`}
                    >
                      {opt}
                    </div>
                  ))
               )}
            </motion.div>
         )}
       </AnimatePresence>
    </div>
  )
}

export default function SettingsPage({ theme = 'dark' }: { theme?: 'dark' | 'light' }) {
  const [config, setConfig] = useState<ConfigPayload>(defaultConfig)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState<'connections' | 'routing' | 'system' | 'shell' | 'appearance'>('connections')
  const [verifiedProviders, setVerifiedProviders] = useState<Record<string, boolean>>({ local: true })
  const [providerModels, setProviderModels] = useState<Record<string, string[]>>({})

  const fetchModels = async (provider: string, key: string, endpoint: string = "") => {
    try {
      const res = await fetchJson<any>('/api/v2/config/provider-models', {
        method: 'POST',
        body: JSON.stringify({ provider, key, endpoint })
      });
      if (res.valid) {
        setProviderModels(prev => ({...prev, [provider]: res.models}));
      }
    } catch {
      // silent fail
    }
  }

  const load = async () => {
    setLoading(true)
    try {
      const data = await fetchJson<string>('/config')
      const parsed = parseConfigValue(data)
      
      const localColor = localStorage.getItem('yresearch.userBubbleColor')
      
      if (parsed.theme?.userBubbleColor) {
        // Backend config is the source of truth
        if (localColor !== parsed.theme.userBubbleColor) {
          localStorage.setItem('yresearch.userBubbleColor', parsed.theme.userBubbleColor)
          window.dispatchEvent(new Event('yresearch:theme-updated'))
        }
      } else if (localColor) {
        // If backend lacks it, hydrate it from localStorage
        if (!parsed.theme) parsed.theme = {}
        parsed.theme.userBubbleColor = localColor
      }
      
      setConfig(parsed)
      
      const initialVerified: Record<string, boolean> = { local: true }
      if (parsed.apiKeys?.openRouter) {
        initialVerified.openrouter = true
        fetchModels('openrouter', parsed.apiKeys.openRouter)
      }
      if (parsed.apiKeys?.deepSeek) {
        initialVerified.deepseek = true
        fetchModels('deepseek', parsed.apiKeys.deepSeek)
      }
      if (parsed.apiKeys?.jinaReaderApiKey) {
        initialVerified.jina = true
      }
      fetchModels('local', '', parsed.models?.local?.endpoint)
      setVerifiedProviders(initialVerified)
    } catch {
      setConfig(defaultConfig)
    } finally {
      setLoading(false)
    }
  }

  const verifyKey = async (provider: string, key: string, endpoint: string = "") => {
    try {
      if (provider === 'local') {
        const res = await fetchJson<any>(`/api/v2/config/local-models?endpoint=${encodeURIComponent(endpoint)}`);
        if (res.valid) {
          toast.success(`Connected to local server! Found model: ${res.primary}`);
          setVerifiedProviders(prev => ({...prev, [provider]: true}));
          
          const newConfig = { ...config };
          if (!newConfig.models) newConfig.models = {};
          if (!newConfig.models.local) newConfig.models.local = { endpoint };
          newConfig.models.local.model = res.primary;
          
          for (const tier of taskTiers) {
            if (newConfig.taskRouting?.[tier] === 'local') {
              if (!newConfig.models[tier]) newConfig.models[tier] = {};
              newConfig.models[tier].model = res.primary;
            }
          }
          setConfig(newConfig);
          fetchModels(provider, key, endpoint);
        } else {
          toast.error("Failed to connect to local server");
        }
      } else {
        const res = await fetchJson<any>('/api/v2/config/verify-key', {
          method: 'POST',
          body: JSON.stringify({ provider, key, endpoint })
        })
        if (res.valid) {
          toast.success(`${provider} Key Verified!`)
          setVerifiedProviders(prev => ({...prev, [provider]: true}))
          fetchModels(provider, key, endpoint)
        } else {
          toast.error(`Invalid ${provider} Key`)
          setVerifiedProviders(prev => ({...prev, [provider]: false}))
        }
      }
    } catch {
      toast.error('Verification failed. Check network.')
    }
  }

  const detectContextSizes = async () => {
    try {
      const loadingToast = toast.loading('Detecting context sizes for active models...')
      const res = await fetchJson<any>('/api/v2/config/detect-context', { method: 'POST' })
      if (res.status === 'success' && res.models) {
        setConfig(prev => ({ ...prev, models: res.models }))
        toast.dismiss(loadingToast)
        toast.success('Context sizes detected and saved!')
      } else {
        toast.dismiss(loadingToast)
        toast.info('No changes to context sizes.')
      }
    } catch (e) {
      toast.error('Failed to detect context sizes.')
    }
  }

  useEffect(() => {
    void load()
  }, [])

  useEffect(() => {
    if (loading) return;
    if (config === defaultConfig) return;
    
    if (config.theme?.userBubbleColor) {
      localStorage.setItem('yresearch.userBubbleColor', config.theme.userBubbleColor)
      // Dispatch an event so other tabs/components can update instantly visually
      window.dispatchEvent(new Event('yresearch:theme-updated'))
    }
  }, [config.theme?.userBubbleColor, loading])

  const save = async () => {
    setSaving(true)
    try {
      await fetchJson('/config', {
        method: 'POST',
        body: JSON.stringify({ content: JSON.stringify(config) }),
      })
      toast.success('Configuration saved.')
    } catch {
      toast.error('Save failed. Please check backend connection.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="h-full w-full overflow-y-auto scroll-smooth bg-background text-foreground font-sans">
      <motion.section 
        initial="hidden"
        animate="show"
        variants={containerVariants}
        className="px-4 pb-24 pt-14 md:pt-16 md:px-8"
      >
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-8">
          <motion.div variants={itemVariants} className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between px-2">
            <div className="max-w-2xl">
              <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl lg:text-5xl text-foreground">
                Preferences
              </h1>
              <p className="mt-2 text-sm md:text-base text-muted-foreground leading-relaxed">
                Manage your API keys, orchestrate neural routing, and configure backend sub-systems.
              </p>
            </div>
            <Button onClick={save} disabled={saving} size="sm" className="rounded-xl h-10 px-6 font-bold shadow-sm hover:shadow-md transition-all">
               {saving ? <RefreshCcw className="animate-spin mr-2" size={16} strokeWidth={1.5} /> : <Save size={16} strokeWidth={1.5} className="mr-2" />} Save changes
            </Button>
          </motion.div>

          {/* Horizontal Tabs */}
          <motion.div variants={itemVariants} className="flex overflow-x-auto pb-2 scrollbar-hide gap-2 px-2 border-b border-border/50">
             {[
               { id: 'connections', label: 'Connections & API', icon: Key },
               { id: 'routing', label: 'Neural Routing', icon: Network },
               { id: 'system', label: 'System Engine', icon: Globe },
               { id: 'shell', label: 'Shell & Tools', icon: Terminal },
               { id: 'appearance', label: 'Appearance', icon: Palette }
             ].map(tab => {
               const isActive = activeTab === tab.id;
               const Icon = tab.icon;
               return (
                 <button
                   key={tab.id}
                   onClick={() => setActiveTab(tab.id as any)}
                   className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-sm font-semibold transition-colors relative whitespace-nowrap ${
                     isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-muted/30'
                   }`}
                 >
                   <Icon size={16} strokeWidth={isActive ? 2.5 : 1.5} />
                   {tab.label}
                   {isActive && (
                     <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
                   )}
                 </button>
               )
             })}
          </motion.div>

          <motion.div variants={containerVariants} className="grid gap-6 px-2 mt-4">
            <AnimatePresence mode="wait">
               {activeTab === 'connections' && (
                 <motion.div key="connections" initial={{opacity: 0, y: 10}} animate={{opacity: 1, y: 0}} exit={{opacity: 0, y: -10}} className="space-y-6">
                    <div className="flex items-center justify-between">
                       <h3 className="font-semibold text-foreground tracking-tight flex items-center gap-2"><Key size={16} className="text-primary" /> API Connections</h3>
                       <Button onClick={detectContextSizes} size="sm" variant="outline" className="h-8 text-xs font-semibold rounded-lg shadow-sm border border-border/50 bg-background hover:bg-muted">
                         <RefreshCcw size={12} className="mr-1.5 opacity-70" />
                         Auto-Detect Context Sizes
                       </Button>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                       <div className="flex flex-col gap-1.5 bg-muted/5 p-4 rounded-2xl border border-border/50">
                          <div className="flex items-center justify-between ml-1 mb-1">
                             <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">OpenRouter Key</label>
                             {verifiedProviders.openrouter && <span className="text-[9px] text-green-500 font-bold uppercase tracking-widest flex items-center gap-1"><CheckCircle2 size={10} /> Verified</span>}
                          </div>
                          <div className="flex gap-2">
                            <Input 
                               type="password" 
                               placeholder="Enter API Key"
                               value={config.apiKeys?.openRouter || ''} 
                               onChange={e => setConfig({...config, apiKeys: {...config.apiKeys, openRouter: e.target.value}})}
                               className="h-10 flex-1 rounded-xl px-4 bg-background border-border/50 focus-visible:ring-1 transition-all shadow-none text-sm"
                            />
                            <Button 
                               onClick={() => verifyKey('openrouter', config.apiKeys?.openRouter || '')} 
                               className="h-10 rounded-xl px-4 font-semibold text-xs" 
                               variant="secondary"
                            >
                               Verify
                            </Button>
                          </div>
                       </div>
                       <div className="flex flex-col gap-1.5 bg-muted/5 p-4 rounded-2xl border border-border/50">
                          <div className="flex items-center justify-between ml-1 mb-1">
                             <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">DeepSeek Key</label>
                             {verifiedProviders.deepseek && <span className="text-[9px] text-green-500 font-bold uppercase tracking-widest flex items-center gap-1"><CheckCircle2 size={10} /> Verified</span>}
                          </div>
                          <div className="flex gap-2">
                            <Input 
                               type="password" 
                               placeholder="Enter API Key"
                               value={config.apiKeys?.deepSeek || ''} 
                               onChange={e => setConfig({...config, apiKeys: {...config.apiKeys, deepSeek: e.target.value}})}
                               className="h-10 flex-1 rounded-xl px-4 bg-background border-border/50 focus-visible:ring-1 transition-all shadow-none text-sm"
                            />
                            <Button 
                               onClick={() => verifyKey('deepseek', config.apiKeys?.deepSeek || '')} 
                               className="h-10 rounded-xl px-4 font-semibold text-xs" 
                               variant="secondary"
                            >
                               Verify
                            </Button>
                          </div>
                       </div>
                       <div className="flex flex-col gap-1.5 bg-muted/5 p-4 rounded-2xl border border-border/50">
                          <div className="flex items-center justify-between ml-1 mb-1">
                             <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Local Server Endpoint</label>
                             {verifiedProviders.local && <span className="text-[9px] text-green-500 font-bold uppercase tracking-widest flex items-center gap-1"><CheckCircle2 size={10} /> Connected</span>}
                          </div>
                          <div className="flex gap-2">
                            <Input 
                               type="text" 
                               placeholder="http://localhost:8001"
                               value={config.models?.local?.endpoint || ''} 
                               onChange={e => setConfig({...config, models: {...config.models, local: {...config.models?.local, endpoint: e.target.value}}})}
                               className="h-10 flex-1 rounded-xl px-4 bg-background border-border/50 focus-visible:ring-1 transition-all shadow-none text-sm"
                            />
                            <Button 
                               onClick={() => verifyKey('local', '', config.models?.local?.endpoint || 'http://localhost:8001')} 
                               className="h-10 rounded-xl px-4 font-semibold text-xs" 
                               variant="secondary"
                            >
                               Connect
                            </Button>
                          </div>
                       </div>
                       <div className="flex flex-col gap-1.5 bg-muted/5 p-4 rounded-2xl border border-border/50">
                          <div className="flex items-center justify-between ml-1 mb-1">
                             <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Local Model Temperature</label>
                             <span className="text-xs font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                               {(config.models?.local?.temperature ?? 0.7).toFixed(1)}
                             </span>
                          </div>
                          <div className="flex flex-col gap-2 mt-2">
                             <input 
                                type="range" 
                                min="0.0" 
                                max="2.0" 
                                step="0.1"
                                value={config.models?.local?.temperature ?? 0.7} 
                                onChange={e => setConfig({
                                  ...config, 
                                  models: {
                                    ...(config.models || {}), 
                                    local: {
                                      ...(config.models?.local || {}), 
                                      temperature: parseFloat(e.target.value)
                                    }
                                  }
                                })}
                                className="w-full accent-primary h-1.5 bg-muted rounded-lg appearance-none cursor-pointer"
                             />
                             <div className="flex justify-between text-[10px] text-muted-foreground font-semibold px-0.5">
                               <span>0.0 (Deterministic)</span>
                               <span>1.0 (Creative)</span>
                               <span>2.0 (Max)</span>
                             </div>
                          </div>
                       </div>
                       <div className="flex flex-col gap-1.5 bg-muted/5 p-4 rounded-2xl border border-border/50">
                          <div className="flex items-center justify-between ml-1 mb-1">
                             <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Jina Reader Key</label>
                             {verifiedProviders.jina && <span className="text-[9px] text-green-500 font-bold uppercase tracking-widest flex items-center gap-1"><CheckCircle2 size={10} /> Verified</span>}
                          </div>
                          <div className="flex gap-2">
                            <Input 
                               type="password" 
                               placeholder="Enter API Key (Optional)"
                               value={config.apiKeys?.jinaReaderApiKey || ''} 
                               onChange={e => setConfig({...config, apiKeys: {...config.apiKeys, jinaReaderApiKey: e.target.value}})}
                               className="h-10 flex-1 rounded-xl px-4 bg-background border-border/50 focus-visible:ring-1 transition-all shadow-none text-sm"
                            />
                            <Button 
                               onClick={() => verifyKey('jina', config.apiKeys?.jinaReaderApiKey || '')} 
                               className="h-10 rounded-xl px-4 font-semibold text-xs" 
                               variant="secondary"
                            >
                               Verify
                            </Button>
                          </div>
                       </div>
                       <div className="flex flex-col gap-1.5 bg-muted/5 p-4 rounded-2xl border border-border/50">
                          <div className="flex items-center justify-between ml-1 mb-1">
                             <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Groq Key</label>
                             {verifiedProviders.groq && <span className="text-[9px] text-green-500 font-bold uppercase tracking-widest flex items-center gap-1"><CheckCircle2 size={10} /> Verified</span>}
                          </div>
                          <div className="flex gap-2">
                            <Input 
                               type="password" 
                               placeholder="Enter API Key (Optional)"
                               value={config.apiKeys?.groq || ''} 
                               onChange={e => setConfig({...config, apiKeys: {...config.apiKeys, groq: e.target.value}})}
                               className="h-10 flex-1 rounded-xl px-4 bg-background border-border/50 focus-visible:ring-1 transition-all shadow-none text-sm"
                            />
                            <Button 
                               onClick={() => verifyKey('groq', config.apiKeys?.groq || '')} 
                               className="h-10 rounded-xl px-4 font-semibold text-xs" 
                               variant="secondary"
                            >
                               Verify
                            </Button>
                          </div>
                       </div>
                   </div>
                 </motion.div>
               )}

               {activeTab === 'routing' && (
                 <motion.div key="routing" initial={{opacity: 0, y: 10}} animate={{opacity: 1, y: 0}} exit={{opacity: 0, y: -10}} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {taskTiers.map(tier => (
                      <div key={tier} className="flex flex-col gap-3 p-4 rounded-2xl border border-border/50 bg-muted/5 transition-colors hover:bg-muted/10">
                         <div className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">{tier} Tier</div>
                         
                         <div className="relative flex items-center rounded-xl border border-border/50 bg-background px-3 h-10 shadow-sm focus-within:ring-1">
                            <CustomSelect 
                               value={config.taskRouting?.[tier] || 'local'} 
                               onChange={v => setConfig({...config, taskRouting: {...config.taskRouting, [tier]: v}})}
                               options={aiProviders.filter(p => verifiedProviders[p]).map(p => ({ value: p, label: providerNames[p] }))}
                               className="w-full h-full flex items-center"
                            />
                         </div>

                         <div className="flex flex-col gap-1">
                           <label className="text-[10px] font-semibold text-muted-foreground">Model String</label>
                           <CustomCombobox 
                              value={config.models?.[tier]?.model || ''}
                              options={providerModels[config.taskRouting?.[tier] || 'local'] || []}
                              onChange={v => setConfig({
                                ...config,
                                models: {
                                  ...(config.models || {}),
                                  [tier]: { ...(config.models?.[tier] || {}), model: v }
                                }
                              })}
                              placeholder="e.g. google/gemini-2.0"
                           />
                         </div>
                      </div>
                    ))}
                 </motion.div>
               )}

               {activeTab === 'system' && (
                 <motion.div key="system" initial={{opacity: 0, y: 10}} animate={{opacity: 1, y: 0}} exit={{opacity: 0, y: -10}} className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-5 rounded-2xl border border-border/50 bg-muted/5 gap-4">
                       <div>
                          <div className="font-semibold text-sm text-foreground">Search Provider</div>
                          <div className="text-xs mt-1 text-muted-foreground">Choose between SearXNG or Google CSE</div>
                       </div>
                       <div className="relative flex items-center rounded-xl border border-border/50 bg-background px-4 h-10 w-full sm:w-48 shadow-sm">
                          <CustomSelect 
                             value={config.searchProvider || 'searxng'} 
                             onChange={v => setConfig({...config, searchProvider: v})}
                             options={[{value: 'searxng', label: 'SearXNG'}, {value: 'google_cse', label: 'Google'}]}
                             className="w-full h-full flex items-center"
                          />
                       </div>
                    </div>
                    
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-5 rounded-2xl border border-border/50 bg-muted/5 gap-4">
                       <div>
                          <div className="font-semibold text-sm text-foreground">Scraper Engine</div>
                          <div className="text-xs mt-1 text-muted-foreground">Extract full article text for AI context</div>
                       </div>
                       <div className="relative flex items-center rounded-xl border border-border/50 bg-background px-4 h-10 w-full sm:w-48 shadow-sm">
                          <CustomSelect 
                             value={config.scraperProvider || 'none'} 
                             onChange={v => setConfig({...config, scraperProvider: v})}
                             options={[
                               {value: 'trafilatura', label: 'Trafilatura'},
                               {value: 'jina', label: 'Jina Reader API'},
                               {value: 'none', label: 'Disabled'}
                             ]}
                             className="w-full h-full flex items-center"
                          />
                       </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-5 rounded-2xl border border-border/50 bg-muted/5 gap-4 mt-8">
                       <div>
                          <div className="font-semibold text-sm text-foreground flex items-center gap-2"><Moon size={14}/> Midnight Dream Cycle</div>
                          <div className="text-xs mt-1 text-muted-foreground">Automatically index notes and compress logs</div>
                       </div>
                       <div className="flex items-center gap-5">
                          <Button 
                             size="sm" 
                             variant="outline" 
                             className="rounded-full px-4 h-8 text-xs"
                             onClick={async () => {
                               try {
                                 await fetchJson('/api/v2/dream-cycle/run', { method: 'POST' })
                                 toast.success('Midnight Dream Cycle completed successfully!')
                               } catch (e) {
                                 toast.error('Dream cycle failed to run.')
                               }
                             }}
                          >
                             <Play size={12} strokeWidth={1.5} className="mr-2" /> Run Now
                          </Button>
                          <Switch 
                             checked={config.dreamCycle?.autoRun ?? true}
                             onCheckedChange={(checked: boolean) => setConfig({...config, dreamCycle: {...(config.dreamCycle || {}), autoRun: checked}})}
                          />
                       </div>
                    </div>

                    <div className="flex flex-col p-5 rounded-2xl border border-border/50 bg-muted/5 gap-4 mt-8">
                       <div className="flex justify-between items-center mb-2">
                          <div>
                             <div className="font-semibold text-sm text-foreground">YouTube Transcriptions</div>
                             <div className="text-xs mt-1 text-muted-foreground">Settings for audio transcription fallbacks</div>
                          </div>
                          <Switch 
                             checked={config.youtubeTranscription?.enableLocalWhisper ?? true}
                             onCheckedChange={(checked: boolean) => setConfig({...config, youtubeTranscription: {...(config.youtubeTranscription || {}), enableLocalWhisper: checked}})}
                          />
                       </div>
                       <div className="flex items-center justify-between mt-2">
                          <div className="text-sm font-medium text-muted-foreground">Local Whisper Model</div>
                          <div className="relative flex items-center rounded-xl border border-border/50 bg-background px-4 h-10 w-48 shadow-sm">
                             <CustomSelect 
                                value={config.youtubeTranscription?.whisperModel || 'base'} 
                                onChange={v => setConfig({...config, youtubeTranscription: {...(config.youtubeTranscription || {}), whisperModel: v}})}
                                options={[{value: 'tiny', label: 'Tiny (Fastest)'}, {value: 'base', label: 'Base (Default)'}, {value: 'small', label: 'Small'}, {value: 'medium', label: 'Medium'}]}
                                className="w-full h-full flex items-center"
                             />
                          </div>
                       </div>
                    </div>
                 </motion.div>
               )}

               {activeTab === 'shell' && (
                 <motion.div key="shell" initial={{opacity: 0, y: 10}} animate={{opacity: 1, y: 0}} exit={{opacity: 0, y: -10}} className="space-y-4">
                    <div className="flex items-center justify-between p-5 rounded-2xl border border-border/50 bg-muted/5">
                       <div>
                          <div className="font-semibold text-sm text-foreground flex items-center gap-2">
                             <Terminal size={16} className="text-primary" />
                             Enable Local Terminal Access (/shell)
                          </div>
                          <div className="text-xs mt-1 text-muted-foreground max-w-md">
                             Empowers the autonomous agent to execute bash commands, install software (e.g., VS Code via apt/yay/snap), and inspect system drivers on localhost.
                          </div>
                       </div>
                       <Switch
                         checked={config.shellTool?.enabled ?? true}
                         onCheckedChange={c => setConfig({...config, shellTool: {...(config.shellTool || {}), enabled: c}})}
                       />
                    </div>

                    <div className="flex flex-col p-5 rounded-2xl border border-border/50 bg-muted/5 gap-3">
                       <div>
                          <div className="font-semibold text-sm text-foreground flex items-center gap-2">
                             <Settings2 size={16} className="text-primary" />
                             OpenClaw Custom Instructions (instructions.md style)
                          </div>
                          <div className="text-xs mt-1 text-muted-foreground">
                             Define environment rules, OS driver notes, or package manager preferences. The agent automatically detects your Linux distro and injects these custom rules when running terminal commands.
                          </div>
                       </div>
                       <textarea
                         rows={6}
                         placeholder="e.g. Host OS is CachyOS/Arch Linux. When installing graphical apps like VS Code or Cursor, prefer yay -S --noconfirm over flatpak. When installing Python libraries, use uv or pipx."
                         value={config.shellTool?.customInstructions ?? ''}
                         onChange={e => setConfig({...config, shellTool: {...(config.shellTool || {}), customInstructions: e.target.value}})}
                         className="w-full rounded-xl border border-border/60 bg-background px-4 py-3 text-xs sm:text-[13px] font-mono text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all resize-y"
                       />
                       <div className="flex items-center gap-2 text-[11px] text-muted-foreground/80 font-sans">
                          <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                          System OS & installed package managers (apt, pacman, yay, dnf, snap, flatpak) are auto-detected in real time.
                       </div>
                    </div>
                 </motion.div>
               )}

               {activeTab === 'appearance' && (
                 <motion.div key="appearance" initial={{opacity: 0, y: 10}} animate={{opacity: 1, y: 0}} exit={{opacity: 0, y: -10}} className="space-y-4">
                    <div className="flex flex-col p-5 rounded-2xl border border-border/50 bg-muted/5 gap-4">
                       <div>
                          <div className="font-semibold text-sm text-foreground">User Bubble Accent</div>
                          <div className="text-xs mt-1 text-muted-foreground">Select the accent color for your chat bubbles.</div>
                       </div>
                       <div className="flex items-center gap-3 mt-2 flex-wrap">
                          {[
                            { id: 'neutral', class: 'bg-muted border-border', label: 'Neutral' },
                            { id: 'blue', class: 'bg-blue-500 border-blue-600', label: 'Blue' },
                            { id: 'purple', class: 'bg-purple-500 border-purple-600', label: 'Purple' },
                            { id: 'emerald', class: 'bg-emerald-500 border-emerald-600', label: 'Emerald' },
                            { id: 'rose', class: 'bg-rose-500 border-rose-600', label: 'Rose' },
                            { id: 'amber', class: 'bg-amber-500 border-amber-600', label: 'Amber' }
                          ].map(color => (
                             <button
                               key={color.id}
                               onClick={() => setConfig({...config, theme: {...(config.theme || {}), userBubbleColor: color.id}})}
                               title={color.label}
                               className={`w-10 h-10 rounded-full border-2 transition-all duration-200 ${color.class} ${
                                 (config.theme?.userBubbleColor || 'neutral') === color.id 
                                   ? 'ring-2 ring-foreground ring-offset-2 ring-offset-background scale-110 shadow-md' 
                                   : 'opacity-70 hover:opacity-100 hover:scale-105'
                               }`}
                             />
                          ))}
                       </div>
                    </div>
                 </motion.div>
               )}
            </AnimatePresence>
          </motion.div>
        </div>
      </motion.section>
    </div>
  )
}

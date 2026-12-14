import React, { useState, useRef, useEffect, memo } from 'react';
import {
  X,
  Plus,
  ChevronDown,
  ChevronRight,
  FileEdit,
  ArrowUp,
  Check,
  Terminal,
  FileCode,
  FolderPlus,
  FilePlus,
  Bot,
  BookOpen,
  Code2,
  Copy,
  Sparkles,
  Settings,
  Cpu,
  Zap,
  AlertCircle,
  ListTodo,
  Layers
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import ClaudeSparkle from './ClaudeSparkle';
import { Tooltip } from './ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator
} from './ui/dropdown-menu';
import {
  sendJarvisMessage,
  fetchChatHistory,
  saveChatHistory,
  fetchAvailableModels,
  fetchUserSettings,
  applyTaskSheet
} from '../services/api';
import { copyToClipboard } from '../utils/clipboard';

const CodeBlock = memo(function CodeBlock({ language, value }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e) => {
    e?.stopPropagation();
    const success = await copyToClipboard(value);
    if (success !== false) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="my-2 rounded-xl border border-border/50 bg-[hsl(var(--yr-surface))] overflow-hidden shadow-2xs font-mono">
      <div className="flex items-center justify-between px-3 py-1 border-b border-border/30 bg-muted/40 text-[10.5px] text-muted-foreground">
        <span className="font-semibold text-foreground/80 lowercase">{language || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground text-[10px] transition-colors cursor-pointer"
          title="Copy code"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-[11px] leading-relaxed text-foreground/90 font-mono no-scrollbar">
        <code>{value}</code>
      </pre>
    </div>
  );
});

const markdownComponents = {
  code({ node, inline, className, children, ...props }) {
    const match = /language-(\w+)/.exec(className || '');
    const codeString = String(children).replace(/\n$/, '');
    if (!inline && (match || codeString.includes('\n'))) {
      return (
        <CodeBlock
          language={match ? match[1] : ''}
          value={codeString}
        />
      );
    }
    return (
      <code className="px-1.5 py-0.5 mx-0.5 rounded-md bg-muted/80 text-[hsl(var(--yr-accent))] font-mono text-[11px] font-semibold border border-border/40" {...props}>
        {children}
      </code>
    );
  },
  p({ children }) {
    return <p className="mb-2 last:mb-0 leading-relaxed text-foreground/90">{children}</p>;
  },
  ul({ children }) {
    return <ul className="list-disc list-outside ml-4 mb-2 last:mb-0 space-y-1 text-foreground/90">{children}</ul>;
  },
  ol({ children }) {
    return <ol className="list-decimal list-outside ml-4 mb-2 last:mb-0 space-y-1 text-foreground/90">{children}</ol>;
  },
  li({ children }) {
    return <li className="leading-relaxed">{children}</li>;
  },
  blockquote({ children }) {
    return (
      <blockquote className="border-l-2 border-[hsl(var(--yr-accent))] pl-3 my-2 text-muted-foreground italic bg-muted/20 py-1 rounded-r-md">
        {children}
      </blockquote>
    );
  },
  h1({ children }) {
    return <h1 className="text-sm font-bold text-foreground mt-3 mb-1.5 flex items-center gap-1.5">{children}</h1>;
  },
  h2({ children }) {
    return <h2 className="text-[13px] font-bold text-foreground mt-2.5 mb-1 flex items-center gap-1.5">{children}</h2>;
  },
  h3({ children }) {
    return <h3 className="text-xs font-bold text-foreground mt-2 mb-1">{children}</h3>;
  },
  strong({ children }) {
    return <strong className="font-semibold text-foreground">{children}</strong>;
  },
  table({ children }) {
    return (
      <div className="my-2 overflow-x-auto rounded-lg border border-border/40">
        <table className="w-full text-left text-[11px] border-collapse">{children}</table>
      </div>
    );
  },
  th({ children }) {
    return <th className="bg-muted/60 p-1.5 font-semibold border-b border-border/40">{children}</th>;
  },
  td({ children }) {
    return <td className="p-1.5 border-b border-border/20">{children}</td>;
  }
};

const parseContentAndReasoning = (content, explicitReasoning) => {
  let reasoning = explicitReasoning || '';
  let cleanContent = content || '';

  if (typeof cleanContent === 'string') {
    for (const tag of ['think', 'thought', 'reasoning']) {
      const regex = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'gi');
      let m;
      while ((m = regex.exec(cleanContent)) !== null) {
        const thought = m[1].trim();
        if (thought) {
          reasoning = reasoning ? `${reasoning}\n\n${thought}` : thought;
        }
      }
      cleanContent = cleanContent.replace(regex, '').trim();

      const unclosedRegex = new RegExp(`<${tag}>([\\s\\S]*)$`, 'i');
      const unclosedMatch = unclosedRegex.exec(cleanContent);
      if (unclosedMatch) {
        const thought = unclosedMatch[1].trim();
        if (thought) {
          reasoning = reasoning ? `${reasoning}\n\n${thought}` : thought;
        }
        cleanContent = cleanContent.replace(unclosedRegex, '').trim();
      }
    }
  }

  return { cleanContent, reasoning };
};

const ChatMessageItem = memo(function ChatMessageItem({ msg, index, isCopied, onCopy, onOpenSettings }) {
  const isErr = msg.isError || (msg.role === 'assistant' && typeof msg.content === 'string' && (msg.content.startsWith('Error:') || msg.content.startsWith('⚠️')));
  const { cleanContent, reasoning } = parseContentAndReasoning(msg.content, msg.reasoning);

  return (
    <div 
      style={{ contentVisibility: 'auto', containIntrinsicSize: '0 75px' }}
      className={`group/msg flex flex-col space-y-1 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
    >
      {/* Optional Selected Code Context Card */}
      {msg.selectedCode && (
        <div className="rounded-lg border border-border/40 bg-muted/40 p-2 max-w-[95%] text-[11px] font-mono space-y-1 mb-0.5">
          <div className="flex items-center gap-1.5 text-[hsl(var(--yr-accent))] font-semibold">
            <Code2 className="w-3 h-3" />
            <span>Selected Code ({typeof msg.codeContext === 'string' ? msg.codeContext : (msg.codeContext?.startLine ? `Lines ${msg.codeContext.startLine}–${msg.codeContext.endLine}` : msg.codeContext?.filepath || 'Selection')})</span>
          </div>
          <div className="bg-background/80 p-1.5 rounded text-[10.5px] max-h-24 overflow-y-auto no-scrollbar whitespace-pre text-muted-foreground">
            {msg.selectedCode}
          </div>
        </div>
      )}

      <div className="relative max-w-[95%]">
        <div
          className={`p-3 rounded-2xl text-xs leading-relaxed border shadow-2xs ${
            msg.role === 'user'
              ? 'bg-[hsl(var(--yr-hover))] text-foreground border-border/40 pr-8'
              : isErr
              ? 'bg-destructive/10 text-foreground border-destructive/30 pr-8'
              : 'bg-card text-foreground border-border/40 pr-8'
          }`}
        >
          {msg.modelUsed && (
            <div className="mb-1.5 text-[9.5px] font-mono uppercase tracking-wider text-muted-foreground/80 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[hsl(var(--yr-accent))]" />
              <span>{msg.modelUsed}</span>
            </div>
          )}

          {reasoning && (
            <details className="mb-2.5 rounded-xl border border-border/40 bg-muted/20 overflow-hidden text-xs font-mono group/reasoning">
              <summary className="px-3 py-1.5 cursor-pointer font-medium text-[11px] text-foreground/80 hover:text-foreground flex items-center justify-between select-none bg-muted/30 border-b border-border/20">
                <div className="flex items-center gap-1.5 text-[hsl(var(--yr-accent))]">
                  <ClaudeSparkle size={11} />
                  <span className="font-semibold tracking-tight">Internal Reasoning</span>
                </div>
                <span className="text-[10px] text-muted-foreground font-mono">
                  {Math.round(reasoning.length / 4)} tokens
                </span>
              </summary>
              <div className="p-3 whitespace-pre-wrap leading-relaxed text-[10.5px] max-h-64 overflow-y-auto no-scrollbar font-mono text-foreground/85 bg-background/50">
                {reasoning}
              </div>
            </details>
          )}

          <ReactMarkdown components={markdownComponents}>{cleanContent}</ReactMarkdown>

          {isErr && String(msg.content).toLowerCase().includes('deepseek') && onOpenSettings && (
            <div className="mt-2 pt-1.5 border-t border-border/20">
              <button
                type="button"
                onClick={onOpenSettings}
                className="px-2.5 py-1 rounded-md bg-[hsl(var(--yr-accent))] hover:brightness-105 text-white text-[11px] font-medium transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
              >
                <Settings className="w-3 h-3" />
                <span>Configure DeepSeek API Key in Settings</span>
              </button>
            </div>
          )}
        </div>

        {/* Copy Message Action Button */}
        <button
          onClick={() => onCopy(msg.content, index)}
          className="absolute top-2 right-2 p-1 rounded-md bg-background/70 hover:bg-background border border-border/40 text-muted-foreground hover:text-foreground opacity-0 group-hover/msg:opacity-100 transition-opacity cursor-pointer shadow-2xs"
          title="Copy entire message"
        >
          {isCopied ? (
            <Check className="w-3 h-3 text-emerald-500" />
          ) : (
            <Copy className="w-3 h-3" />
          )}
        </button>
      </div>
    </div>
  );
});

export default function AIChatStudio({
  username,
  activeFolder = '',
  activeFile,
  messages = [],
  setMessages,
  agentLogs = [],
  diffProposal = null,
  onTriggerDiff,
  onAcceptDiff,
  onRejectDiff,
  onApplyTaskSheet,
  onRefreshTree,
  onClose,
  onOpenSettings,
  theme = 'dark'
}) {
  const [promptInput, setPromptInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [thinkingOpen, setThinkingOpen] = useState(true);
  const [copiedMsgIndex, setCopiedMsgIndex] = useState(null);
  const [selectedModel, setSelectedModel] = useState(() => localStorage.getItem('jarvis_model') || 'local');
  const [availableModels, setAvailableModels] = useState([
    { id: 'local', name: 'Local Llama', provider: 'local', description: 'Port 8001' },
    { id: 'deepseek-chat', name: 'DeepSeek V3', provider: 'deepseek', description: 'Chat & Code' },
    { id: 'deepseek-reasoner', name: 'DeepSeek R1', provider: 'deepseek', description: 'Reasoning & Logic' }
  ]);
  const [hasDeepseekKey, setHasDeepseekKey] = useState(() => !!localStorage.getItem('jarvis_deepseek_key'));
  const [taskSheet, setTaskSheet] = useState([]);
  const [autonomousMode, setAutonomousMode] = useState(() => localStorage.getItem('jarvis_autonomous') === 'true');
  const promptInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  const toggleAutonomousMode = () => {
    setAutonomousMode(prev => {
      const next = !prev;
      localStorage.setItem('jarvis_autonomous', String(next));
      return next;
    });
  };

  const handleApplyAllTasks = async (tasksToApply = taskSheet) => {
    if (!tasksToApply || tasksToApply.length === 0) return;
    try {
      if (onApplyTaskSheet) {
        await onApplyTaskSheet(tasksToApply);
      } else {
        await applyTaskSheet(username, tasksToApply, activeFolder);
        onRefreshTree && onRefreshTree();
      }
      setTaskSheet([]);
    } catch (err) {
      console.error("Error applying task sheet:", err);
    }
  };

  const handleApplySingleTask = async (task) => {
    try {
      if (onAcceptDiff) {
        await onAcceptDiff(task);
      }
      setTaskSheet(prev => prev.filter(t => t.id !== task.id));
    } catch (err) {
      console.error("Error applying single task:", err);
    }
  };

  const handleDismissTask = (taskId) => {
    setTaskSheet(prev => prev.filter(t => t.id !== taskId));
  };

  const handleCopyMessage = async (content, index) => {
    const success = await copyToClipboard(content);
    if (success !== false) {
      setCopiedMsgIndex(index);
      setTimeout(() => setCopiedMsgIndex(null), 2000);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages.length, agentLogs.length, diffProposal, taskSheet.length]);

  // Auto-focus prompt input when AI Studio opens
  useEffect(() => {
    const timer = setTimeout(() => {
      promptInputRef.current?.focus();
    }, 150);
    return () => clearTimeout(timer);
  }, []);

  // Fetch available models from backend on mount
  useEffect(() => {
    if (!username) return;
    const currentKey = localStorage.getItem('jarvis_deepseek_key') || '';
    fetchAvailableModels(username, currentKey).then(res => {
      if (res && res.models && res.models.length > 0) {
        setAvailableModels(res.models);
        if (res.has_deepseek_key !== undefined) {
          setHasDeepseekKey(res.has_deepseek_key);
        }
        // If current selectedModel is not in returned list, select first available model
        if (selectedModel !== 'local' && !res.models.some(m => m.id === selectedModel)) {
          const firstDeepseek = res.models.find(m => m.provider === 'deepseek');
          if (firstDeepseek) {
            setSelectedModel(firstDeepseek.id);
            localStorage.setItem('jarvis_model', firstDeepseek.id);
          }
        }
      }
    }).catch(err => console.warn("Could not fetch models:", err));
  }, [username]);

  // Load chat history for the active folder / project on mount or when activeFolder changes
  useEffect(() => {
    if (!username) return;
    let isCurrent = true;
    const loadHistory = async () => {
      try {
        const res = await fetchChatHistory(username, activeFolder);
        if (isCurrent && res && res.messages) {
          setMessages(res.messages);
        }
      } catch (err) {
        console.error("Error loading chat history:", err);
      }
    };
    loadHistory();
    return () => { isCurrent = false; };
  }, [username, activeFolder]);

  // Auto-persist chat history whenever messages change
  const persistChat = async (newMessages) => {
    if (!username) return;
    try {
      await saveChatHistory(username, activeFolder, newMessages);
    } catch (e) {
      console.error("Error persisting chat history:", e);
    }
  };

  const handleModelChange = (modelId) => {
    setSelectedModel(modelId);
    localStorage.setItem('jarvis_model', modelId);
  };

  const handleSendMessage = async (e) => {
    e?.preventDefault();
    const query = promptInput.trim();
    if (!query || loading || !username) return;

    const userMessage = { role: 'user', content: query };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setPromptInput('');
    setLoading(true);

    try {
      const currentDeepseekKey = localStorage.getItem('jarvis_deepseek_key') || '';
      const isDeepseek = selectedModel.startsWith('deepseek');

      const data = await sendJarvisMessage({
        username,
        prompt: query,
        history: messages,
        activeFile,
        project_folder: activeFolder,
        model: selectedModel,
        provider: isDeepseek ? 'deepseek' : 'local',
        api_key: isDeepseek ? currentDeepseekKey : null
      });

      if (data.status === 'success') {
        const aiMessage = { 
          role: 'assistant', 
          content: data.message || data.response,
          reasoning: data.reasoning,
          modelUsed: data.model_used || selectedModel
        };
        const finalMessages = [...updatedMessages, aiMessage];
        setMessages(finalMessages);
        persistChat(finalMessages);

        const tasks = data.task_sheet || (data.all_proposals && data.all_proposals.length > 0 ? data.all_proposals : null);

        if (tasks && tasks.length > 0) {
          if (autonomousMode) {
            await handleApplyAllTasks(tasks);
          } else {
            setTaskSheet(tasks);
            if (data.proposed_diff) {
              onTriggerDiff && onTriggerDiff(data.proposed_diff);
            }
          }
        } else if (data.proposed_diff) {
          if (autonomousMode) {
            onAcceptDiff && onAcceptDiff(data.proposed_diff);
          } else {
            onTriggerDiff && onTriggerDiff(data.proposed_diff);
          }
        }
      } else {
        const errorMsg = { 
          role: 'assistant', 
          content: `Error: ${data.message || data.error || 'Failed to generate response'}`,
          isError: true
        };
        setMessages([...updatedMessages, errorMsg]);
      }
    } catch (err) {
      const errorMsg = { 
        role: 'assistant', 
        content: `Network Error: ${err.message}`,
        isError: true
      };
      setMessages([...updatedMessages, errorMsg]);
    } finally {
      setLoading(false);
      onRefreshTree && onRefreshTree();
    }
  };

  const handleClearHistory = async () => {
    setMessages([]);
    persistChat([]);
  };

  const handleTextareaKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="h-full w-full bg-[hsl(var(--yr-sidebar))] flex flex-col select-none text-xs font-sans overflow-hidden border-l border-border/20 transition-colors">
      {/* 1. Studio Header */}
      <div className="h-9 px-2.5 flex items-center justify-between border-b border-border/20 shrink-0 text-xs font-medium bg-background/20">
        <div className="flex items-center gap-1.5 min-w-0">
          <ClaudeSparkle size={14} />
          <span className="font-semibold tracking-tight text-foreground/90 shrink-0">Y-AI</span>
          
          {/* Model Selector Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className="h-5 px-1.5 rounded flex items-center gap-1 bg-muted/60 hover:bg-muted text-[10.5px] font-mono font-medium text-foreground transition-colors cursor-pointer border border-border/30 max-w-[125px] truncate"
                title="Select AI Model"
              >
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${selectedModel === 'local' ? 'bg-amber-400' : 'bg-sky-400'}`} />
                <span className="truncate">{availableModels.find(m => m.id === selectedModel)?.name || selectedModel}</span>
                <ChevronDown className="w-2.5 h-2.5 text-muted-foreground shrink-0 opacity-70" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56 text-xs bg-[hsl(var(--yr-surface))] border-border/50 shadow-xl p-1 z-50">
              <div className="px-2 py-1 text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
                Select Model
              </div>
              {availableModels.map(m => (
                <DropdownMenuItem
                  key={m.id}
                  onClick={() => handleModelChange(m.id)}
                  className={`flex items-center justify-between cursor-pointer py-1.5 px-2 rounded ${selectedModel === m.id ? 'bg-muted font-medium' : ''}`}
                >
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${m.provider === 'local' ? 'bg-amber-400' : 'bg-sky-400'}`} />
                      <span className="text-foreground text-[11.5px] font-medium">{m.name}</span>
                    </div>
                    <span className="text-[10px] text-muted-foreground font-mono">{m.description || m.provider}</span>
                  </div>
                  {selectedModel === m.id && <Check className="w-3.5 h-3.5 text-[hsl(var(--yr-accent))] shrink-0" />}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={onOpenSettings}
                className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground text-[11px] cursor-pointer"
              >
                <Settings className="w-3 h-3" />
                <span>Configure AI Keys & Models...</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Autonomous Mode Toggle */}
          <button
            onClick={toggleAutonomousMode}
            className={`h-5 px-1.5 rounded flex items-center gap-1 text-[10px] font-mono font-medium transition-all cursor-pointer border ${
              autonomousMode
                ? 'bg-amber-500/20 text-amber-400 border-amber-500/40 shadow-2xs'
                : 'bg-muted/40 text-muted-foreground hover:text-foreground border-border/30'
            }`}
            title={autonomousMode ? "Autonomous Mode: ON (Directly creates all files & folders)" : "Autonomous Mode: OFF (Review task sheet before applying)"}
          >
            <Zap className={`w-2.5 h-2.5 ${autonomousMode ? 'text-amber-400 fill-amber-400' : ''}`} />
            <span>Auto: {autonomousMode ? 'ON' : 'OFF'}</span>
          </button>

          {activeFolder && (
            <span className="px-1.5 py-0.5 rounded bg-muted/40 text-muted-foreground text-[10px] font-mono truncate max-w-[80px]" title={`Current Project: ${activeFolder}`}>
              {activeFolder}
            </span>
          )}
        </div>

        <div className="flex items-center space-x-0.5 shrink-0">
          <Tooltip content="AI & Model Settings">
            <button
              onClick={onOpenSettings}
              className="w-5 h-5 rounded-[4px] flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--yr-hover))] transition-colors cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          </Tooltip>

          <Tooltip content="New Chat / Clear History">
            <button
              onClick={handleClearHistory}
              className="w-5 h-5 rounded-[4px] flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--yr-hover))] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </Tooltip>

          {onClose && (
            <button
              onClick={onClose}
              className="w-5 h-5 rounded-[4px] flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Missing DeepSeek Key Notice */}
      {selectedModel.startsWith('deepseek') && !hasDeepseekKey && !localStorage.getItem('jarvis_deepseek_key') && (
        <div className="px-2.5 py-1.5 bg-amber-500/10 border-b border-amber-500/20 flex items-center justify-between text-[11px] text-amber-500 shrink-0">
          <span className="truncate">DeepSeek key not configured</span>
          <button
            onClick={onOpenSettings}
            className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 text-[10px] font-semibold underline cursor-pointer shrink-0 ml-1"
          >
            Add Key
          </button>
        </div>
      )}

      {/* 2. Message History Container */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-0 no-scrollbar">
        {messages.length === 0 && !loading && (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-2 select-none text-muted-foreground">
            <div className="p-3 rounded-2xl bg-[hsl(var(--yr-accent))/0.1] border border-[hsl(var(--yr-accent))/0.2]">
              <ClaudeSparkle size={24} />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold text-foreground">How can Y-AI help you code today?</p>
              <p className="text-[11px] max-w-xs leading-relaxed text-muted-foreground">
                Ask for practical code explanations, create files, or fix bugs.
              </p>
            </div>
          </div>
        )}

        {/* Thought Process Dropdown */}
        {agentLogs.length > 0 && (
          <div className="p-2.5 rounded-xl border border-border/40 bg-muted/30 space-y-1.5 text-xs shadow-2xs">
            <button
              onClick={() => setThinkingOpen(!thinkingOpen)}
              className="w-full flex items-center justify-between text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <div className="flex items-center space-x-1.5">
                <ClaudeSparkle size={12} />
                <span className="font-medium text-[11px]">Y-AI Thought Process ({agentLogs.length})</span>
              </div>
              {thinkingOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>

            {thinkingOpen && (
              <div className="space-y-1 pt-1 border-t border-border/30 font-mono text-[10.5px]">
                {agentLogs.map((log, index) => (
                  <div key={index} className="flex items-center space-x-1.5 text-muted-foreground">
                    <span className="text-[hsl(var(--yr-accent))] font-bold">›</span>
                    <span className="truncate">{log.message}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Chat Messages */}
        {messages.map((msg, i) => (
          <ChatMessageItem
            key={i}
            msg={msg}
            index={i}
            isCopied={copiedMsgIndex === i}
            onCopy={handleCopyMessage}
            onOpenSettings={onOpenSettings}
          />
        ))}

        {loading && (
          <div className="flex items-center gap-2 p-2.5 rounded-xl border border-border/40 bg-card text-xs w-fit text-muted-foreground shadow-2xs">
            <ClaudeSparkle size={13} />
            <span className="yr-thinking-word font-medium">Analyzing code & reasoning...</span>
          </div>
        )}

        {/* 1. Autonomous Task Sheet Card (Multiple Actions Queue) */}
        {taskSheet && taskSheet.length > 0 && (
          <div className="p-3 rounded-2xl bg-card border border-[hsl(var(--yr-accent))/0.35] space-y-2.5 shadow-md animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-border/30 pb-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <ListTodo className="w-4 h-4 text-[hsl(var(--yr-accent))] shrink-0" />
                <span className="font-semibold text-xs text-foreground tracking-tight">
                  Task Sheet ({taskSheet.length} Actions)
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTaskSheet([])}
                  className="h-5 px-1.5 rounded text-[10.5px] text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                >
                  Dismiss
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyAllTasks(taskSheet)}
                  className="h-6 px-3 rounded-full bg-[hsl(var(--yr-accent))] hover:brightness-105 text-white font-semibold text-xs shadow-2xs transition-all cursor-pointer flex items-center gap-1"
                >
                  <Zap className="w-3 h-3 fill-current text-amber-300" />
                  <span>Apply All ({taskSheet.length})</span>
                </button>
              </div>
            </div>

            {/* List of actions */}
            <div className="space-y-1.5 max-h-56 overflow-y-auto no-scrollbar pt-0.5">
              {taskSheet.map((task, idx) => (
                <div
                  key={task.id || idx}
                  className="p-2 rounded-xl bg-muted/30 hover:bg-muted/50 border border-border/30 flex items-center justify-between gap-2 text-xs transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {task.type === 'directory' ? (
                      <FolderPlus className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    ) : task.is_new ? (
                      <FilePlus className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    ) : (
                      <FileEdit className="w-3.5 h-3.5 text-[hsl(var(--yr-accent))] shrink-0" />
                    )}
                    <div className="flex flex-col min-w-0">
                      <span className="font-mono text-[11px] font-medium text-foreground truncate">
                        {task.filepath || task.dirpath}
                      </span>
                      <span className="text-[9.5px] text-muted-foreground">
                        {task.type === 'directory' ? 'Create Directory' : task.is_new ? 'New File' : 'Update File'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {task.type !== 'directory' && !task.is_new && (
                      <button
                        type="button"
                        onClick={() => onTriggerDiff && onTriggerDiff(task)}
                        className="h-5 px-1.5 rounded bg-muted hover:bg-muted/80 text-[9.5px] font-medium text-foreground transition-colors cursor-pointer border border-border/30"
                        title="Review Diff"
                      >
                        Diff
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleApplySingleTask(task)}
                      className="h-5 px-2 rounded bg-[hsl(var(--yr-accent))] hover:brightness-105 text-white text-[10px] font-medium transition-all cursor-pointer shadow-2xs flex items-center gap-0.5"
                    >
                      <Check className="w-2.5 h-2.5" />
                      <span>Apply</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDismissTask(task.id)}
                      className="w-5 h-5 rounded hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer"
                      title="Skip this item"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 2. Single Diff Proposal Card (Fallback when task sheet is empty) */}
        {(!taskSheet || taskSheet.length === 0) && diffProposal && (
          <div className="p-3 rounded-xl bg-card border border-border/40 space-y-2.5 shadow-2xs animate-in fade-in zoom-in-95 duration-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                {diffProposal.type === 'directory' ? (
                  <FolderPlus className="w-4 h-4 text-[hsl(var(--yr-accent))] shrink-0" />
                ) : diffProposal.is_new ? (
                  <FilePlus className="w-4 h-4 text-sky-500 shrink-0" />
                ) : (
                  <FileEdit className="w-4 h-4 text-[hsl(var(--yr-accent))] shrink-0" />
                )}
                <div className="flex flex-col min-w-0">
                  <span className="font-mono text-xs font-semibold text-foreground truncate">
                    {diffProposal.dirpath || diffProposal.filepath}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {diffProposal.type === 'directory' 
                      ? 'New Directory' 
                      : diffProposal.is_new 
                      ? 'New File' 
                      : 'File Modifications'}
                  </span>
                </div>
              </div>

              {diffProposal.type !== 'directory' && !diffProposal.is_new && (
                <button 
                  onClick={() => onTriggerDiff && onTriggerDiff(diffProposal)}
                  className="h-5 px-2 rounded-md bg-muted hover:bg-muted/80 text-foreground text-[10px] font-medium border border-border/40 transition-colors cursor-pointer"
                >
                  Review Diff
                </button>
              )}
            </div>

            <div className="flex items-center justify-end gap-1.5 pt-1.5 border-t border-border/30">
              <button
                onClick={onRejectDiff}
                className="h-6 px-2.5 rounded-md hover:bg-muted text-destructive text-xs font-medium transition-colors cursor-pointer flex items-center gap-1"
              >
                <X className="w-3 h-3" />
                <span>Reject</span>
              </button>
              <button 
                onClick={() => onAcceptDiff && onAcceptDiff(diffProposal)}
                className="h-6 px-3 rounded-full bg-[hsl(var(--yr-accent))] hover:brightness-105 text-white font-semibold text-xs shadow-2xs transition-all cursor-pointer flex items-center gap-1"
              >
                <Check className="w-3 h-3" />
                <span>
                  {diffProposal.type === 'directory' 
                    ? 'Approve & Create' 
                    : diffProposal.is_new 
                    ? 'Approve & Create File' 
                    : 'Accept Edits'}
                </span>
              </button>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* 3. Floating Prompt Composer with Auto-Expanding Multi-Line Textarea */}
      <div className="p-2.5 bg-background/40 border-t border-border/20 shrink-0">
        <form 
          onSubmit={handleSendMessage}
          className="relative flex flex-col rounded-2xl bg-card border border-border/60 focus-within:border-[hsl(var(--yr-accent))] transition-all shadow-xs overflow-hidden"
        >
          <textarea
            ref={promptInputRef}
            rows={1}
            value={promptInput}
            onChange={(e) => {
              setPromptInput(e.target.value);
              // Auto-expand textarea up to 120px max
              e.target.style.height = 'auto';
              e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
            }}
            onKeyDown={handleTextareaKeyDown}
            placeholder={activeFile ? `Ask Y-AI about ${activeFile.split('/').pop()}...` : "Ask Y-AI anything..."}
            className="w-full bg-transparent px-3.5 pt-2.5 pb-8 text-xs text-foreground placeholder:text-muted-foreground/50 outline-none resize-none no-scrollbar font-sans min-h-[36px]"
          />

          <div className="absolute bottom-1.5 right-1.5 flex items-center gap-1">
            <button
              type="submit"
              disabled={!promptInput.trim() || loading}
              className="w-6 h-6 rounded-full bg-[hsl(var(--yr-accent))] hover:brightness-105 disabled:opacity-30 disabled:hover:brightness-100 text-white flex items-center justify-center transition-all cursor-pointer shadow-2xs shrink-0"
            >
              <ArrowUp className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

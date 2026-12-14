import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  Sparkles,
  Terminal,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Copy,
  Check,
  ChevronDown,
  ChevronRight,
  ArrowUp,
  Code2,
  Layers
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Tooltip } from './ui/tooltip';
import { sendJarvisMessage } from '../services/api';
import { copyToClipboard } from '../utils/clipboard';

function CodeBlock({ language, codeText }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e) => {
    e?.stopPropagation();
    const success = await copyToClipboard(codeText);
    if (success !== false) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="my-2 rounded-lg overflow-hidden border border-[#2b2b2b] bg-[#121214] font-mono text-xs">
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#1a1a1e] border-b border-[#2b2b2b] text-[11px] text-[#8e8e99]">
        <div className="flex items-center space-x-1.5">
          <Code2 className="w-3.5 h-3.5 text-sky-400" />
          <span>{language || 'code'}</span>
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center space-x-1 hover:text-white transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-400" />
              <span className="text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="p-3 overflow-x-auto text-[#d4d4d8]">
        <pre>{codeText}</pre>
      </div>
    </div>
  );
}

export default function JarvisChat({
  username,
  messages = [],
  setMessages,
  agentLogs = [],
  onTriggerDiff,
  onRefreshTree
}) {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [thinkingExpanded, setThinkingExpanded] = useState(true);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, agentLogs]);

  const handleSend = async (e) => {
    e?.preventDefault();
    const text = prompt.trim();
    if (!text || loading || !username) return;

    const userMsg = { role: 'user', content: text };
    setMessages((prev) => [...prev, userMsg]);
    setPrompt('');
    setLoading(true);

    try {
      const res = await sendJarvisMessage(username, text);
      if (res && res.message) {
        setMessages((prev) => [...prev, { role: 'assistant', content: res.message }]);
      }
      if (res && res.proposed_diff) {
        onTriggerDiff && onTriggerDiff(res.proposed_diff);
      }
      if (onRefreshTree) {
        onRefreshTree();
      }
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'assistant', content: `Error: ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#121214] select-none text-xs overflow-hidden shrink-0">
      {/* Header */}
      <div className="h-9 px-3 border-b border-[#232328] flex items-center justify-between shrink-0 bg-[#121214]">
        <div className="flex items-center space-x-2">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span className="font-semibold text-white text-[11px] uppercase tracking-wider">
            Jarvis AI Tutor
          </span>
        </div>
        <Badge variant="secondary" className="h-4 text-[9px] bg-[#1e1e24] text-[#8e8e99]">
          Agent v2
        </Badge>
      </div>

      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 font-sans no-scrollbar">
        {messages.length === 0 && (
          <div className="p-4 text-center space-y-2 text-[#8e8e99] my-auto">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center mx-auto text-white shadow-md">
              <Bot className="w-5 h-5" />
            </div>
            <p className="text-xs font-medium text-white">Ask Jarvis Anything</p>
            <p className="text-[11px] leading-relaxed">
              "Create a React counter component" or "Explain memory management in Rust".
            </p>
          </div>
        )}

        {/* Live Agent Execution Traces */}
        {agentLogs.length > 0 && (
          <div className="rounded-xl border border-[#232328] bg-[#18181d] overflow-hidden text-xs">
            <button
              onClick={() => setThinkingExpanded(!thinkingExpanded)}
              className="w-full px-3 py-2 flex items-center justify-between text-[11px] font-medium text-[#8e8e99] hover:text-white transition-colors"
            >
              <div className="flex items-center space-x-1.5">
                <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                <span>Agent Execution Trace ({agentLogs.length} actions)</span>
              </div>
              {thinkingExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>

            {thinkingExpanded && (
              <div className="p-2 space-y-1.5 border-t border-[#232328] bg-[#141418] font-mono text-[11px]">
                {agentLogs.map((log, i) => (
                  <div key={i} className="flex items-center gap-2 text-[#a0a0b0]">
                    {log.status === "running" ? (
                      <Loader2 className="w-3 h-3 animate-spin text-amber-400 shrink-0" />
                    ) : log.status === "error" ? (
                      <AlertTriangle className="w-3 h-3 text-rose-400 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                    )}
                    <span className="font-bold text-white shrink-0">{log.step}:</span>
                    <span className="truncate">{log.content}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Chat History */}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex flex-col space-y-1 ${m.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`p-3 rounded-2xl max-w-[90%] text-xs leading-relaxed ${
                m.role === 'user'
                  ? 'bg-[#1e1e24] text-white border border-[#30303a]'
                  : 'bg-[#18181d] text-[#d4d4d8] border border-[#282830]'
              }`}
            >
              <ReactMarkdown
                components={{
                  code({ node, inline, className, children, ...props }) {
                    const match = /language-(\w+)/.exec(className || '');
                    return !inline && match ? (
                      <CodeBlock language={match[1]} codeText={String(children).replace(/\n$/, '')} />
                    ) : (
                      <code className="px-1 py-0.5 rounded bg-white/10 font-mono text-[11px]" {...props}>
                        {children}
                      </code>
                    );
                  }
                }}
              >
                {m.content}
              </ReactMarkdown>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center space-x-2 text-[#8e8e99] p-3 rounded-2xl bg-[#18181d] border border-[#282830] w-fit">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
            <span>Thinking & coding...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Prompt Form */}
      <form onSubmit={handleSend} className="p-2.5 border-t border-[#232328] bg-[#121214] flex items-center gap-1.5">
        <input
          type="text"
          placeholder="Ask Jarvis or request code changes..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          disabled={loading}
          className="flex-1 h-8 px-3 text-xs bg-[#18181d] border border-[#282830] focus:border-cyan-500 rounded-xl text-white outline-none"
        />
        <Button
          type="submit"
          size="sm"
          disabled={!prompt.trim() || loading}
          className="h-8 w-8 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black p-0 flex items-center justify-center transition-transform active:scale-95"
        >
          <ArrowUp className="w-4 h-4" />
        </Button>
      </form>
    </div>
  );
}

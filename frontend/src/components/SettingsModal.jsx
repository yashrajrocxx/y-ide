import React, { useState, useEffect } from 'react';
import {
  X,
  Key,
  Cpu,
  Server,
  Zap,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  Sparkles,
  Sliders,
  Database,
  RefreshCw
} from 'lucide-react';

import { fetchUserSettings, saveUserSettings, testAIConnection, fetchAvailableModels } from '../services/api';

export default function SettingsModal({
  isOpen,
  onClose,
  username,
  onSettingsSaved
}) {
  const [activeTab, setActiveTab] = useState('models'); // 'models' | 'performance'
  const [deepseekKey, setDeepseekKey] = useState(() => localStorage.getItem('jarvis_deepseek_key') || '');
  const [showKey, setShowKey] = useState(false);
  const [selectedModel, setSelectedModel] = useState(() => localStorage.getItem('jarvis_model') || 'local');
  const [llamaUrl, setLlamaUrl] = useState(() => localStorage.getItem('jarvis_llama_url') || 'http://localhost:8001/v1');
  
  // Dynamic models returned from local + DeepSeek API ping
  const [dynamicModels, setDynamicModels] = useState([
    { id: 'local', name: 'Local Llama', provider: 'local', badge: '8001', description: 'Runs locally on llama.cpp server. Offline & private.' }
  ]);

  // Tablet & Performance Optimization options
  const [lowMemoryMode, setLowMemoryMode] = useState(() => localStorage.getItem('jarvis_low_ram') === 'true');
  const [disableMinimap, setDisableMinimap] = useState(() => localStorage.getItem('jarvis_no_minimap') !== 'false');

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testStatus, setTestStatus] = useState(null); // { type: 'success'|'error', message: '' }
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (isOpen && username) {
      setTestStatus(null);
      fetchUserSettings(username)
        .then(async (res) => {
          let currentKey = deepseekKey;
          if (res && res.status === 'success') {
            if (res.deepseek_api_key) {
              currentKey = res.deepseek_api_key;
              setDeepseekKey(res.deepseek_api_key);
              localStorage.setItem('jarvis_deepseek_key', res.deepseek_api_key);
            }
            if (res.default_model) {
              setSelectedModel(res.default_model);
              localStorage.setItem('jarvis_model', res.default_model);
            }
            if (res.llama_server_url) {
              setLlamaUrl(res.llama_server_url);
              localStorage.setItem('jarvis_llama_url', res.llama_server_url);
            }
          }

          // Fetch models dynamically from backend using active key
          try {
            const modelsRes = await fetchAvailableModels(username, currentKey);
            if (modelsRes && modelsRes.models && modelsRes.models.length > 0) {
              setDynamicModels(modelsRes.models);
            }
          } catch (e) {}
        })
        .catch(err => console.warn("Failed to load user settings from backend:", err));
    }
  }, [isOpen, username]);

  if (!isOpen) return null;

  const handleTestConnection = async (provider) => {
    setTesting(true);
    setTestStatus(null);
    try {
      const res = await testAIConnection({
        provider,
        api_key: deepseekKey.trim(),
        url: llamaUrl.trim()
      });
      if (res && res.status === 'success') {
        setTestStatus({ type: 'success', message: res.message });
        if (res.models && res.models.length > 0) {
          // Merge local model and live DeepSeek models
          const updated = [
            { id: 'local', name: 'Local Llama', provider: 'local', badge: '8001', description: 'Runs locally on llama.cpp server. Offline & private.' },
            ...res.models
          ];
          setDynamicModels(updated);
          // If selectedModel is not local and not in new list, pick first deepseek model
          if (selectedModel !== 'local' && !res.models.some(m => m.id === selectedModel)) {
            setSelectedModel(res.models[0].id);
          }
        }
      } else {
        setTestStatus({ type: 'error', message: res?.message || 'Connection failed' });
      }
    } catch (err) {
      setTestStatus({ type: 'error', message: err.message || 'Network error testing connection' });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async (e) => {
    e?.preventDefault();
    setSaving(true);
    try {
      // Save in localStorage for immediate client-side performance
      localStorage.setItem('jarvis_deepseek_key', deepseekKey.trim());
      localStorage.setItem('jarvis_model', selectedModel);
      localStorage.setItem('jarvis_llama_url', llamaUrl.trim());
      localStorage.setItem('jarvis_low_ram', String(lowMemoryMode));
      localStorage.setItem('jarvis_no_minimap', String(disableMinimap));

      // Persist to backend
      if (username) {
        await saveUserSettings(username, {
          deepseek_api_key: deepseekKey.trim(),
          default_model: selectedModel,
          llama_server_url: llamaUrl.trim()
        });
      }

      onSettingsSaved && onSettingsSaved({
        deepseekKey: deepseekKey.trim(),
        selectedModel,
        llamaUrl: llamaUrl.trim(),
        lowMemoryMode,
        disableMinimap
      });

      onClose();
    } catch (err) {
      console.error("Error saving settings:", err);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div 
        className="w-full max-w-lg bg-[hsl(var(--yr-surface))] border border-border/60 rounded-2xl shadow-2xl overflow-hidden flex flex-col font-sans text-xs text-foreground animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="h-11 px-4 border-b border-border/40 flex items-center justify-between bg-muted/20 shrink-0">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[hsl(var(--yr-accent))]" />
            <span className="font-semibold text-sm tracking-tight text-foreground">Settings & AI Models</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center border-b border-border/30 px-4 bg-muted/10 shrink-0">
          <button
            onClick={() => setActiveTab('models')}
            className={`py-2 px-3 border-b-2 font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'models'
                ? 'border-[hsl(var(--yr-accent))] text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Models & Keys</span>
          </button>
          <button
            onClick={() => setActiveTab('performance')}
            className={`py-2 px-3 border-b-2 font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'performance'
                ? 'border-[hsl(var(--yr-accent))] text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Device & Memory Optimization</span>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 space-y-4 max-h-[70vh] no-scrollbar">
          {activeTab === 'models' ? (
            <>
              {/* Dynamic Model Selector */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-[hsl(var(--yr-accent))]" />
                    <span>Active AI Model ({dynamicModels.length} Available)</span>
                  </label>
                  {deepseekKey && (
                    <button
                      type="button"
                      onClick={() => handleTestConnection('deepseek')}
                      disabled={testing}
                      className="text-[10px] font-mono text-[hsl(var(--yr-accent))] hover:underline cursor-pointer flex items-center gap-1"
                    >
                      {testing ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                      <span>Ping & Fetch Models</span>
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Select any live model returned from DeepSeek or your local llama-server:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-1">
                  {dynamicModels.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => setSelectedModel(m.id)}
                      className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
                        selectedModel === m.id
                          ? 'bg-[hsl(var(--yr-accent))/0.12] border-[hsl(var(--yr-accent))] shadow-xs'
                          : 'bg-background/40 border-border/50 hover:border-border'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-xs text-foreground truncate">{m.name || m.id}</span>
                        <span className={`text-[9px] px-1.5 py-0.2 rounded font-mono shrink-0 ml-1 ${
                          m.provider === 'local' ? 'bg-muted/80 text-muted-foreground' : 'bg-sky-500/20 text-sky-400'
                        }`}>
                          {m.badge || (m.provider === 'local' ? '8001' : 'DeepSeek')}
                        </span>
                      </div>
                      <p className="text-[10px] text-muted-foreground leading-snug line-clamp-2">
                        {m.description || `Model ID: ${m.id}`}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* DeepSeek API Key */}
              <div className="space-y-1.5 pt-2">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-sky-400" />
                    <span>DeepSeek API Key</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleTestConnection('deepseek')}
                    disabled={testing || !deepseekKey.trim()}
                    className="text-[10px] font-mono text-sky-400 hover:underline cursor-pointer flex items-center gap-1 disabled:opacity-40"
                  >
                    {testing ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                    <span>Ping & Fetch Models</span>
                  </button>
                </label>
                <div className="relative flex items-center">
                  <input
                    type={showKey ? 'text' : 'password'}
                    placeholder="sk-..."
                    value={deepseekKey}
                    onChange={(e) => setDeepseekKey(e.target.value)}
                    className="w-full h-8 px-3 pr-10 rounded-lg bg-background border border-border/50 focus:border-[hsl(var(--yr-accent))] outline-none font-mono text-xs placeholder:text-muted-foreground/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey(!showKey)}
                    className="absolute right-2 text-muted-foreground hover:text-foreground p-1 cursor-pointer"
                  >
                    {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <p className="text-[10.5px] text-muted-foreground">
                  Get your key at <a href="https://platform.deepseek.com" target="_blank" rel="noreferrer" className="text-[hsl(var(--yr-accent))] hover:underline">platform.deepseek.com</a>. Y-IDE pings DeepSeek to dynamically fetch available models.
                </p>
              </div>

              {/* Local Llama.cpp Server URL */}
              <div className="space-y-1.5 pt-2">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Server className="w-3.5 h-3.5 text-amber-400" />
                    <span>Local Llama Server URL</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleTestConnection('local')}
                    disabled={testing}
                    className="text-[10px] font-mono text-amber-400 hover:underline cursor-pointer flex items-center gap-1"
                  >
                    {testing ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                    <span>Test Port</span>
                  </button>
                </label>
                <input
                  type="text"
                  placeholder="http://localhost:8001/v1"
                  value={llamaUrl}
                  onChange={(e) => setLlamaUrl(e.target.value)}
                  className="w-full h-8 px-3 rounded-lg bg-background border border-border/50 focus:border-[hsl(var(--yr-accent))] outline-none font-mono text-xs placeholder:text-muted-foreground/40"
                />
              </div>

              {/* Status Banner */}
              {testStatus && (
                <div className={`p-2.5 rounded-xl border flex items-center gap-2 text-xs ${
                  testStatus.type === 'success' 
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
                    : 'bg-destructive/10 border-destructive/30 text-destructive'
                }`}>
                  {testStatus.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span className="font-medium leading-snug">{testStatus.message}</span>
                </div>
              )}
            </>
          ) : (
            <>
              {/* Tablet & Low Memory Mode */}
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-background/50 border border-border/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-xs text-foreground">2GB RAM Tablet Optimization</span>
                      <p className="text-[10.5px] text-muted-foreground leading-relaxed">
                        Reduces memory consumption, limits background animation loops, and optimizes DOM nodes for budget tablets and low-spec machines.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={lowMemoryMode}
                      onChange={(e) => setLowMemoryMode(e.target.checked)}
                      className="w-4 h-4 accent-[hsl(var(--yr-accent))] cursor-pointer ml-3"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-background/50 border border-border/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-xs text-foreground">Disable Monaco Editor Minimap</span>
                      <p className="text-[10.5px] text-muted-foreground leading-relaxed">
                        Hides code overview minimap to save significant GPU / Canvas memory on low RAM hardware.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={disableMinimap}
                      onChange={(e) => setDisableMinimap(e.target.checked)}
                      className="w-4 h-4 accent-[hsl(var(--yr-accent))] cursor-pointer ml-3"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Footer Buttons */}
          <div className="pt-3 border-t border-border/30 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-7 px-3 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground text-xs font-medium cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-7 px-4 rounded-lg bg-[hsl(var(--yr-accent))] hover:brightness-105 active:scale-95 text-white text-xs font-semibold shadow-2xs transition-all cursor-pointer flex items-center gap-1.5"
            >
              {saving && <Loader2 className="w-3 h-3 animate-spin" />}
              <span>Save & Apply</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

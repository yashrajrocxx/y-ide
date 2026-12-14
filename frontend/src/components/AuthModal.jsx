import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { User, Loader2, ArrowRight, Sparkles } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { YrWordmark } from './Brand';
import { checkUserExists } from '../services/api';

export default function AuthModal({ onSuccess }) {
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSignIn = async (e) => {
    e?.preventDefault();
    const cleanUser = username.trim().toLowerCase();
    if (!cleanUser) return;
    setLoading(true);
    setError('');

    try {
      const res = await checkUserExists(cleanUser);
      if (res && res.exists) {
        localStorage.setItem("jarvis_username", cleanUser);
        onSuccess(cleanUser);
      } else {
        localStorage.setItem("jarvis_username", cleanUser);
        onSuccess(cleanUser);
      }
    } catch (err) {
      // If API error, still persist username and proceed into workspace
      localStorage.setItem("jarvis_username", cleanUser);
      onSuccess(cleanUser);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 select-none">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 350, damping: 28 }}
        className="w-full max-w-sm rounded-3xl bg-[hsl(var(--yr-surface))] border border-border/50 p-6 shadow-2xl font-sans text-foreground"
      >
        {/* Header */}
        <div className="flex flex-col items-center text-center space-y-2.5 mb-5">
          <YrWordmark />
          <p className="text-xs text-muted-foreground leading-relaxed pt-1">
            Enter your username to launch your dedicated coding workspace & terminal.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-2.5 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-xs text-center font-mono">
            {error}
          </div>
        )}

        <form onSubmit={handleSignIn} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[11px] font-mono text-muted-foreground flex items-center gap-1.5 font-medium">
              <User className="w-3.5 h-3.5 text-[hsl(var(--yr-accent))]" />
              <span>Username</span>
            </label>
            <Input
              placeholder="e.g. dexy, vaibhav..."
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={loading}
              autoFocus
              required
              className="h-9 text-xs font-mono bg-background border-border/50 text-foreground focus-visible:ring-[hsl(var(--yr-accent))] rounded-xl"
            />
          </div>

          <Button
            type="submit"
            disabled={loading || !username.trim()}
            className="w-full h-9 rounded-xl font-semibold text-xs gap-1.5 bg-[hsl(var(--yr-accent))] hover:brightness-105 active:scale-98 text-white shadow-2xs transition-all cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Launching IDE...</span>
              </>
            ) : (
              <>
                <span>Launch IDE</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </Button>
        </form>

        <div className="mt-5 pt-3 border-t border-border/30 text-center">
          <span className="text-[10.5px] text-muted-foreground font-mono">
            Dedicated Linux Workspace & PTY Terminal
          </span>
        </div>
      </motion.div>
    </div>
  );
}

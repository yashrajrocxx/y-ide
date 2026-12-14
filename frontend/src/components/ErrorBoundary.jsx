import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-screen w-screen flex flex-col items-center justify-center bg-background text-foreground p-6 select-none font-sans">
          <div className="max-w-md w-full p-6 rounded-2xl bg-[hsl(var(--yr-surface))] border border-border/50 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-destructive/10 border border-destructive/30 flex items-center justify-center mx-auto text-destructive">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-base font-semibold tracking-tight">Something went wrong</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Y-IDE encountered an unexpected rendering error. Your files and workspace data are safely saved.
            </p>
            <div className="p-2.5 rounded-lg bg-muted/40 text-[11px] font-mono text-muted-foreground text-left max-h-24 overflow-y-auto no-scrollbar">
              {this.state.error?.message || "Unknown error"}
            </div>
            <button
              onClick={this.handleReload}
              className="w-full h-9 rounded-xl bg-[hsl(var(--yr-accent))] hover:opacity-90 text-primary-foreground text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-all shadow-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reload Workspace</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

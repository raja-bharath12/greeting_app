import { Component } from 'react';
import { RefreshCw, Home } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error, info) {
    // Keep console output concise for diagnostics without breaking UI recovery
    console.error('Wishora UI error caught by ErrorBoundary:', error, info?.componentStack);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-[100dvh] w-full items-center justify-center bg-slate-950 p-6 text-white">
        <div className="w-full max-w-md rounded-3xl border border-amber-400/30 bg-white/[0.04] p-7 text-center backdrop-blur-xl shadow-2xl space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
            Something went wrong
          </p>
          <h1 className="font-serif text-2xl font-bold">
            Let&apos;s get you back on track
          </h1>
          <p className="text-xs text-slate-300 leading-relaxed">
            {this.state.message}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 hover:opacity-95"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Reload Page
            </button>
            <button
              type="button"
              onClick={this.handleGoHome}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
            >
              <Home className="h-3.5 w-3.5" /> Go Home
            </button>
          </div>
        </div>
      </div>
    );
  }
}

'use client';

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class FirebaseErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let msg = error?.message || 'Unexpected runtime error';
    try {
      const parsed = JSON.parse(msg) as { error?: string; operationType?: string; path?: string };
      if (parsed?.error) {
        msg = `Cloud sync (${parsed.operationType || 'read'} ${parsed.path || ''}): ${parsed.error}`;
      }
    } catch {
      // plain error string
    }
    return { hasError: true, message: msg };
  }

  componentDidCatch(error: Error) {
    console.error('FirebaseErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen w-full items-center justify-center bg-[#06090f] p-6 text-slate-100">
          <div className="max-w-md rounded-2xl border border-rose-400/40 bg-slate-950/90 p-6 text-center shadow-2xl space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/20 text-rose-300">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h2 className="font-display text-2xl font-black tracking-wider uppercase text-white">
              Tactical Sync Interrupted
            </h2>
            <p className="font-mono text-xs text-slate-300 break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-300/60 bg-amber-400/20 px-4 py-2 font-mono text-xs font-bold text-amber-100 uppercase hover:bg-amber-400/30 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              RELOAD ARENA
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

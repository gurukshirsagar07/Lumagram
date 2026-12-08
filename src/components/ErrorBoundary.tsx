import React from 'react';
import { RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Lumagram ErrorBoundary caught:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-white dark:bg-[#050505] px-6">
          <div className="max-w-md w-full border border-zinc-200 dark:border-zinc-800 rounded-2xl p-8 text-center">
            <h1 className="font-display italic text-2xl font-bold text-zinc-950 dark:text-white mb-2">
              Lumagram
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-6">
              Something interrupted the feed connection. Refresh to restore your session.
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Lumagram
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

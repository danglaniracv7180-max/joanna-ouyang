import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center p-6">
          <div className="bg-[#111] border border-[#FF3366]/30 p-8 rounded-2xl max-w-2xl w-full">
            <h2 className="text-2xl font-bold text-[#FF3366] mb-4">Something went wrong</h2>
            <div className="bg-black p-4 rounded-xl overflow-auto border border-white/10">
              <pre className="text-sm text-red-400 whitespace-pre-wrap">
                {this.state.error?.message || 'Unknown error'}
              </pre>
            </div>
            <button
              className="mt-6 px-6 py-2 bg-[#FF3366] text-white rounded-lg font-medium hover:bg-[#FF3366]/80 transition-colors"
              onClick={() => window.location.reload()}
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

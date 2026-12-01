import React from 'react';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('💥 [ErrorBoundary] Caught UI error:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/dashboard';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-meetDark-bg text-gray-100 flex flex-col items-center justify-center p-6 text-center select-none">
          <div className="w-16 h-16 rounded-2xl bg-rose-950/60 text-rose-400 border border-rose-800/80 flex items-center justify-center mb-6 shadow-xl shadow-rose-950/40">
            <AlertTriangle className="w-8 h-8" />
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-100 tracking-tight">
            Something went wrong
          </h1>
          <p className="mt-2 text-sm text-gray-400 max-w-md">
            An unexpected error occurred while rendering the page. Don't worry, your account and meeting sessions are safe.
          </p>

          {process.env.NODE_ENV !== 'production' && this.state.error?.message && (
            <div className="mt-4 p-3 rounded-xl bg-meetDark-surface border border-meetDark-border text-xs text-rose-300 font-mono max-w-lg overflow-x-auto text-left">
              {this.state.error.message}
            </div>
          )}

          <div className="mt-8 flex items-center space-x-3">
            <button
              onClick={this.handleReload}
              className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm transition-all flex items-center space-x-2 shadow-lg shadow-brand-600/20"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload Page</span>
            </button>
            <button
              onClick={this.handleGoHome}
              className="px-5 py-2.5 rounded-xl bg-meetDark-tile hover:bg-gray-700 border border-meetDark-border text-gray-200 font-semibold text-sm transition-all flex items-center space-x-2"
            >
              <Home className="w-4 h-4" />
              <span>Dashboard</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;


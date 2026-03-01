import React from 'react';
import { Button } from './ui/index.js';

export class ErrorBoundary extends React.Component {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('[MetaShift] ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="min-h-[40vh] flex flex-col items-center justify-center p-8 text-center"
          role="alert"
        >
          <h2 className="text-lg font-semibold text-rose-400 font-sans mb-2">
            Something went wrong
          </h2>
          <p className="text-slate-400 text-sm font-sans mb-4 max-w-md">
            {this.state.error?.message ?? 'An unexpected error occurred.'}
          </p>
          <Button
            variant="primary"
            onClick={() => this.setState({ hasError: false, error: null })}
          >
            Try again
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}

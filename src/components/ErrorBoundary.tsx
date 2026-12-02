import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh w-full items-center justify-center bg-[#f7ebf6] px-6 text-center text-[#342231]">
          <div className="max-w-md rounded-2xl border-2 border-[#f2cde1] bg-[#fffaf8] p-6 shadow-xl">
            <h1 className="font-display text-xl font-semibold">Something went sideways</h1>
            <p className="mt-2 text-sm text-[#6b5064]">
              We couldn’t finish loading this celebration view. Please reload the page to try again.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 cursor-pointer rounded-xl bg-[#b83d78] px-4 py-2 text-xs font-semibold text-white"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

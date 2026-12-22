import React from "react";

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
}

export class AppErrorBoundary extends React.Component<Props, State> {
  state: State = {
    hasError: false,
  };

  static getDerivedStateFromError(): State {
    return {
      hasError: true,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error("[Portfolio Error]", error);
      console.error("[Component Stack]", info.componentStack);
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main className="app-error-state min-h-screen min-h-dvh flex items-center justify-center p-6" role="alert">
        <div className="card max-w-md w-full p-6 sm:p-8 text-center space-y-4">
          <span className="text-[11px] font-mono font-semibold tracking-[0.14em] text-[var(--accent)] uppercase block">
            Application Recovery
          </span>

          <h1 className="text-xl font-bold text-[var(--text)] font-display">
            Something went wrong
          </h1>

          <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
            The page encountered a rendering error. Your existing portfolio data has not been changed.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={this.handleRetry}
              className="btn btn-primary text-xs min-h-[42px]"
            >
              Try Again
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="btn btn-secondary text-xs min-h-[42px]"
            >
              Reload Website
            </button>
          </div>
        </div>
      </main>
    );
  }
}

export default AppErrorBoundary;

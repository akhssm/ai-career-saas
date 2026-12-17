import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("App ErrorBoundary:", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#080b14] text-white flex items-center justify-center px-4">
          <div className="glass-card max-w-md w-full p-8 text-center flex flex-col gap-4">
            <h1 className="text-xl font-bold">Something went wrong</h1>
            <p className="text-sm text-white/55">
              An unexpected error occurred. Reload the page to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.assign("/")}
              className="btn-primary py-2.5 px-5 rounded-xl text-sm mx-auto"
            >
              Back to Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

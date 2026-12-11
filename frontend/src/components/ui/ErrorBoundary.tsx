import { Component, type ErrorInfo, type ReactNode } from 'react';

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

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Kept concise; avoids exposing stack traces to end users in production
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-ivory-50 p-6">
          <div className="max-w-md rounded-lg border border-stonebg-300 bg-white p-6 shadow-stone text-center">
            <h1 className="text-xl font-bold text-maroon-900">Display Recovery</h1>
            <p className="mt-2 text-sm text-ink-700">
              An unexpected display issue occurred. Reload the page to restore the presentation view.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-md bg-maroon-700 px-4 py-2 text-sm font-semibold text-white hover:bg-maroon-800"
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

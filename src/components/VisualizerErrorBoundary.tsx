import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  visualizerTitle: string;
  onBackHome: () => void;
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export default class VisualizerErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("Failed to render visualizer:", error, info);
  }

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    return (
      <div className="mx-auto max-w-xl p-6">
        <div className="border-destructive/40 bg-card rounded-xl border p-5">
          <h2 className="text-base font-semibold">
            Could not load {this.props.visualizerTitle}
          </h2>
          <p className="text-muted-foreground mt-1.5 text-sm">
            {this.state.error.message}
          </p>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => this.setState({ error: null })}
              className="bg-primary text-primary-foreground rounded-md px-3 py-1.5 text-sm font-medium"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={this.props.onBackHome}
              className="border-border hover:bg-muted rounded-md border px-3 py-1.5 text-sm font-medium"
            >
              Back to all visualizers
            </button>
          </div>
        </div>
      </div>
    );
  }
}

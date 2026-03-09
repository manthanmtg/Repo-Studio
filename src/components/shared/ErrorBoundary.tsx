"use client";

import React from "react";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[ErrorBoundary]", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <ErrorFallback
          error={this.state.error}
          onRetry={() => this.setState({ hasError: false, error: null })}
        />
      );
    }
    return this.props.children;
  }
}

interface ErrorFallbackProps {
  error: Error | null;
  onRetry?: () => void;
}

export function ErrorFallback({ error, onRetry }: ErrorFallbackProps) {
  return (
    <div className="flex flex-col items-center justify-center p-8 min-h-[200px]">
      <div
        className="flex flex-col items-center gap-4 p-6 rounded-lg max-w-md w-full text-center"
        style={{
          background: "var(--card)",
          border: "1px solid var(--border)",
        }}
      >
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center"
          style={{ background: "rgba(248, 81, 73, 0.1)" }}
        >
          <AlertTriangle size={24} style={{ color: "var(--danger)" }} />
        </div>

        <div>
          <h3 className="text-sm font-semibold mb-1">Something went wrong</h3>
          <p className="text-xs" style={{ color: "var(--muted)" }}>
            {error?.message || "An unexpected error occurred"}
          </p>
        </div>

        <div className="flex gap-2">
          {onRetry && (
            <button
              onClick={onRetry}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors"
              style={{
                background: "var(--accent)",
                color: "#fff",
              }}
            >
              <RotateCcw size={12} />
              Try again
            </button>
          )}
          <button
            onClick={() => (window.location.href = "/")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors"
            style={{
              background: "var(--background)",
              color: "var(--muted)",
              border: "1px solid var(--border)",
            }}
          >
            <Home size={12} />
            Home
          </button>
        </div>
      </div>
    </div>
  );
}

export function InlineError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      className="flex items-center gap-3 p-4 rounded-lg"
      style={{
        background: "rgba(248, 81, 73, 0.06)",
        border: "1px solid rgba(248, 81, 73, 0.2)",
      }}
    >
      <AlertTriangle size={16} className="shrink-0" style={{ color: "var(--danger)" }} />
      <p className="text-xs flex-1" style={{ color: "var(--danger)" }}>
        {message}
      </p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="flex items-center gap-1 px-2 py-1 rounded text-xs font-medium shrink-0 transition-colors hover:bg-[var(--card-hover)]"
          style={{ color: "var(--accent)" }}
        >
          <RotateCcw size={11} />
          Retry
        </button>
      )}
    </div>
  );
}

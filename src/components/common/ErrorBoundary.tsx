import React from "react"

type Props = {
  children: React.ReactNode
}

type State = {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error) {
    // Keep console logging for debugging
    console.error("App crashed:", error)
  }

  render() {
    if (!this.state.hasError) return this.props.children

    const message = this.state.error?.message || "Unknown error"
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
        <div
          style={{
            maxWidth: 720,
            width: "100%",
            border: "1px solid rgba(0,0,0,0.12)",
            borderRadius: 12,
            padding: 20,
            fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial",
            background: "white",
          }}
        >
          <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Something went wrong</div>
          <div style={{ color: "rgba(0,0,0,0.7)", marginBottom: 12 }}>
            The app crashed while rendering. Open DevTools Console to see more details.
          </div>
          <div
            style={{
              background: "rgba(0,0,0,0.04)",
              borderRadius: 10,
              padding: 12,
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
              fontSize: 12,
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
            }}
          >
            {message}
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
            <button
              onClick={() => window.location.reload()}
              style={{
                borderRadius: 10,
                border: "1px solid rgba(0,0,0,0.15)",
                padding: "10px 12px",
                background: "black",
                color: "white",
                cursor: "pointer",
              }}
            >
              Reload
            </button>
            <button
              onClick={() => this.setState({ hasError: false, error: null })}
              style={{
                borderRadius: 10,
                border: "1px solid rgba(0,0,0,0.15)",
                padding: "10px 12px",
                background: "white",
                cursor: "pointer",
              }}
            >
              Try again
            </button>
          </div>
        </div>
      </div>
    )
  }
}


import { Component, Suspense, type ReactNode } from 'react'

/** Shows a fallback while a lazy page loads and a message if its chunk cannot be downloaded. */
export class LazyBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (this.state.failed) {
      return (
        <p className="loading" role="alert">
          The page could not be loaded. Check the connection and reload.
        </p>
      )
    }
    return <Suspense fallback={<p className="loading">Loading…</p>}>{this.props.children}</Suspense>
  }
}

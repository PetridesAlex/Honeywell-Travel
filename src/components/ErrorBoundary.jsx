import { Component, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('App error:', error, errorInfo)
  }

  componentDidUpdate(prevProps) {
    if (
      this.state.hasError &&
      prevProps.resetKey !== this.props.resetKey &&
      this.props.resetKey != null
    ) {
      this.setState({ hasError: false, error: null })
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem',
            background: '#0f0f12',
            color: '#fff',
            fontFamily: 'system-ui, sans-serif',
            textAlign: 'center'
          }}
        >
          <h1 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Something went wrong</h1>
          <p style={{ color: '#94a3b8', marginBottom: '1rem' }}>
            {this.state.error?.message || 'An error occurred loading the app.'}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              padding: '0.5rem 1rem',
              background: '#C41230',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '0.95rem'
            }}
          >
            Reload page
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

/** Resets the error UI when the route changes so a single page crash doesn't trap the app. */
export function RouteErrorBoundary({ children }) {
  const location = useLocation()
  const [resetKey, setResetKey] = useState(location.pathname)

  useEffect(() => {
    setResetKey(location.pathname + location.search)
  }, [location.pathname, location.search])

  return <ErrorBoundary resetKey={resetKey}>{children}</ErrorBoundary>
}

export default ErrorBoundary

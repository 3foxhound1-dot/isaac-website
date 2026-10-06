import { Component, type ErrorInfo, type ReactNode } from 'react'
import './ErrorBoundary.css'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
  errorInfo: ErrorInfo | null
  copied: boolean
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
    copied: false
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null, copied: false }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[ISAAC Crash Guard] Captured React exception:', error, errorInfo)
    this.setState({ errorInfo })
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null, copied: false })
    window.location.reload()
  }

  private handleCopyDiagnostic = () => {
    const report = [
      `=== ISAAC RUNTIME DIAGNOSTIC ===`,
      `Time: ${new Date().toISOString()}`,
      `URL: ${window.location.href}`,
      `Error: ${this.state.error?.name}: ${this.state.error?.message}`,
      `Stack:\n${this.state.error?.stack || 'No stack available'}`,
      `Component Stack:\n${this.state.errorInfo?.componentStack || 'No component stack'}`
    ].join('\n\n')

    navigator.clipboard.writeText(report).then(() => {
      this.setState({ copied: true })
      setTimeout(() => this.setState({ copied: false }), 2500)
    }).catch(() => {})
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }

      const errorMessage = this.state.error?.message || 'Unknown runtime exception'
      const isEnvRelated = 
        errorMessage.toLowerCase().includes('supabase') || 
        errorMessage.toLowerCase().includes('env') || 
        errorMessage.toLowerCase().includes('key') ||
        errorMessage.toLowerCase().includes('url')

      return (
        <div className="error-boundary-container">
          <div className="error-boundary-card">
            <div className="error-boundary-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" fill="none" viewBox="0 0 24 24" stroke="#f87171" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
              </svg>
            </div>

            <span className="error-boundary-badge">MISSION CONTROL TELEMETRY CONTAINMENT</span>
            <h2 className="error-boundary-title">RUNTIME INTERRUPT ENCOUNTERED</h2>
            
            <p className="error-boundary-desc">
              The application engine caught an unhandled exception and safely halted the execution tree to prevent data corruption.
            </p>

            <div className="error-boundary-snippet">
              <span className="snippet-label">Diagnostic Exception:</span>
              <code className="snippet-code">{errorMessage}</code>
            </div>

            {isEnvRelated && (
              <div className="error-boundary-hint">
                <strong>Hosting Configuration Tip:</strong> If deploying to Vercel, ensure that <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> are configured in your Vercel Project Settings &gt; Environment Variables.
              </div>
            )}

            <details className="error-boundary-details">
              <summary className="error-boundary-summary">View Technical Stack Trace</summary>
              <pre className="error-boundary-stack">
                {this.state.error?.stack || 'No JavaScript stack trace available.'}
                {this.state.errorInfo?.componentStack}
              </pre>
            </details>

            <div className="error-boundary-actions">
              <button type="button" className="error-boundary-btn-primary" onClick={this.handleReset}>
                RELOAD ENGINE
              </button>
              <button type="button" className="error-boundary-btn-secondary" onClick={() => window.location.href = '/'}>
                RETURN TO ORBIT
              </button>
              <button type="button" className="error-boundary-btn-copy" onClick={this.handleCopyDiagnostic}>
                {this.state.copied ? '✓ REPORT COPIED' : 'COPY DIAGNOSTIC'}
              </button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

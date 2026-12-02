import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  /** `page`: only the page area fails, navigation stays usable; `app`: the whole window */
  scope: 'app' | 'page'
  /** a change of this value clears the error (e.g. switching to another page) */
  resetKey?: unknown
}

interface State {
  error: Error | null
  stack: string
}

/**
 * Catches render errors so a crash shows a message instead of an empty (black) window.
 * The text can be copied, so a bug report says what went wrong.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, stack: '' }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[ui] render error', error, info.componentStack)
    this.setState({ stack: info.componentStack ?? '' })
  }

  componentDidUpdate(prev: Props): void {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null, stack: '' })
  }

  private report(): string {
    const { error, stack } = this.state
    return `${error?.name}: ${error?.message}\n${error?.stack ?? ''}\n${stack}`.trim()
  }

  render(): ReactNode {
    const { error } = this.state
    if (!error) return this.props.children
    const app = this.props.scope === 'app'
    return (
      <div className={app ? 'crash crash-app' : 'crash'} role="alert">
        <div className="crash-card">
          <h2>{app ? 'Da ist etwas schiefgelaufen' : 'Diese Seite konnte nicht angezeigt werden'}</h2>
          <p>
            Deine Daten sind gespeichert. {app ? 'Lade die Oberfläche neu' : 'Versuch es noch mal oder lade neu'} – meist ist
            danach alles wieder da.
          </p>
          <code className="crash-msg">{error.message || String(error)}</code>
          <div className="crash-actions">
            {!app && (
              <button className="btn btn-outline sm" onClick={() => this.setState({ error: null, stack: '' })}>
                Noch mal versuchen
              </button>
            )}
            <button className="btn btn-primary sm" onClick={() => location.reload()}>
              Neu laden
            </button>
            <button className="btn btn-ghost sm" onClick={() => void navigator.clipboard?.writeText(this.report())}>
              Fehlertext kopieren
            </button>
          </div>
        </div>
      </div>
    )
  }
}

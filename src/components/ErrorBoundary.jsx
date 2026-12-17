import { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="min-vh-100 d-flex align-items-center justify-content-center p-4"
          style={{ backgroundColor: 'var(--dn-bg)', color: 'var(--dn-text)' }}
        >
          <div className="dn-card p-4 p-md-5 text-center" style={{ maxWidth: 480 }}>
            <div
              className="mx-auto mb-3 d-inline-flex align-items-center justify-content-center"
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                backgroundColor: 'rgba(239, 68, 68, 0.14)',
                color: '#ef4444',
              }}
            >
              <AlertTriangle size={26} />
            </div>
            <h1 className="h4 fw-bold dn-heading mb-2">Something went wrong</h1>
            <p className="small mb-4" style={{ color: 'var(--dn-text-muted)' }}>
              DevNest encountered an unexpected error. Your saved projects in browser LocalStorage remain intact.
            </p>
            <button
              type="button"
              className="btn dn-btn-gradient d-inline-flex align-items-center gap-2 px-4"
              onClick={() => window.location.reload()}
            >
              <RotateCcw size={16} />
              <span>Reload DevNest</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

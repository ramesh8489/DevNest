import { memo } from 'react';
import { AlertCircle, CheckCircle2, Info, X, AlertTriangle } from 'lucide-react';

const TOAST_STYLES = {
  success: { icon: CheckCircle2, color: '#10b981' },
  error: { icon: AlertCircle, color: '#ef4444' },
  warning: { icon: AlertTriangle, color: '#f59e0b' },
  info: { icon: Info, color: '#3b82f6' },
};

function ToastContainer({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="dn-toast-stack" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => {
        const meta = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
        const Icon = meta.icon;
        const isUrgent = toast.type === 'error' || toast.type === 'warning';
        return (
          <div
            key={toast.id}
            className="dn-toast-item"
            role={isUrgent ? 'alert' : 'status'}
            aria-live={isUrgent ? 'assertive' : 'polite'}
          >
            <Icon
              size={20}
              className="flex-shrink-0 mt-1"
              style={{ color: meta.color }}
              aria-hidden="true"
            />
            <div className="flex-grow-1 min-w-0">
              {toast.title && (
                <div className="fw-semibold small mb-0">{toast.title}</div>
              )}
              {toast.message && (
                <div
                  className="small"
                  style={{ color: 'var(--dn-text-muted)' }}
                >
                  {toast.message}
                </div>
              )}
            </div>
            <button
              type="button"
              className="btn btn-sm btn-link p-0 text-reset opacity-75"
              onClick={() => onDismiss(toast.id)}
              aria-label={`Dismiss ${toast.title || 'notification'}`}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export default memo(ToastContainer);

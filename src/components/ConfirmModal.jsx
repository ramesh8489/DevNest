import { useRef } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';

export default function ConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  onConfirm,
  onCancel,
}) {
  const modalRef = useRef(null);
  useFocusTrap(modalRef, isOpen, onCancel);

  if (!isOpen) return null;

  return (
    <div
      className="dn-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      aria-describedby="confirm-modal-desc"
      onClick={onCancel}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="dn-modal-card p-4"
        style={{ maxWidth: 440 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="d-flex align-items-start justify-content-between gap-3 mb-3">
          <div className="d-flex align-items-center gap-3">
            <div
              className="d-flex align-items-center justify-content-center flex-shrink-0"
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                backgroundColor:
                  variant === 'danger'
                    ? 'rgba(239, 68, 68, 0.14)'
                    : 'rgba(245, 158, 11, 0.14)',
                color: variant === 'danger' ? '#ef4444' : '#f59e0b',
              }}
              aria-hidden="true"
            >
              <AlertTriangle size={22} />
            </div>
            <div>
              <h2 id="confirm-modal-title" className="h5 fw-bold dn-heading mb-0">
                {title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm dn-btn-surface p-1"
            onClick={onCancel}
            aria-label="Close dialog"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <p
          id="confirm-modal-desc"
          className="small mb-4"
          style={{ color: 'var(--dn-text-muted)' }}
        >
          {message}
        </p>

        <div className="d-flex justify-content-end gap-2">
          <button
            type="button"
            className="btn dn-btn-surface px-3"
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn px-3 fw-semibold rounded-3 ${
              variant === 'danger' ? 'btn-danger' : 'btn-warning'
            }`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

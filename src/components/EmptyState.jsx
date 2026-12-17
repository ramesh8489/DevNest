import { memo } from 'react';
import { FolderPlus } from 'lucide-react';

function EmptyState({
  icon: Icon = FolderPlus,
  title,
  description,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
}) {
  return (
    <div className="dn-empty-state">
      <div
        className="mx-auto mb-3 d-inline-flex align-items-center justify-content-center"
        style={{
          width: 60,
          height: 60,
          borderRadius: 18,
          background: 'rgba(99, 102, 241, 0.14)',
          color: 'var(--dn-primary)',
        }}
      >
        <Icon size={28} />
      </div>
      <h3 className="h5 fw-bold dn-heading mb-2">{title}</h3>
      <p
        className="mx-auto mb-4 small"
        style={{ maxWidth: 440, color: 'var(--dn-text-muted)' }}
      >
        {description}
      </p>
      <div className="d-flex flex-wrap justify-content-center gap-2">
        {actionLabel && onAction && (
          <button
            type="button"
            className="btn dn-btn-gradient px-4"
            onClick={onAction}
          >
            {actionLabel}
          </button>
        )}
        {secondaryActionLabel && onSecondaryAction && (
          <button
            type="button"
            className="btn dn-btn-surface px-4"
            onClick={onSecondaryAction}
          >
            {secondaryActionLabel}
          </button>
        )}
      </div>
    </div>
  );
}

export default memo(EmptyState);

import { memo } from 'react';

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  gradient = 'linear-gradient(135deg, #6366f1, #3b82f6)',
}) {
  return (
    <div className="dn-stat-card h-100 d-flex align-items-start justify-content-between gap-3">
      <div>
        <div
          className="small fw-medium mb-1"
          style={{ color: 'var(--dn-text-muted)' }}
        >
          {label}
        </div>
        <div className="fs-2 fw-bold dn-heading lh-1 mb-2">{value}</div>
        {hint && (
          <div style={{ fontSize: '0.78rem', color: 'var(--dn-text-faint)' }}>
            {hint}
          </div>
        )}
      </div>
      {Icon && (
        <div className="dn-stat-icon" style={{ background: gradient }}>
          <Icon size={20} />
        </div>
      )}
    </div>
  );
}

export default memo(StatCard);

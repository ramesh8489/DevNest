import { APP_INFO } from '../utils/constants';

export default function BrandLogo({ compact = false }) {
  return (
    <div className="d-flex align-items-center gap-2 text-decoration-none">
      <div
        className="d-flex align-items-center justify-content-center flex-shrink-0"
        style={{
          width: compact ? 36 : 40,
          height: compact ? 36 : 40,
          borderRadius: 12,
          background: 'var(--dn-gradient)',
          boxShadow: 'var(--dn-shadow-glow)',
        }}
      >
        <svg
          width={compact ? 20 : 22}
          height={compact ? 20 : 22}
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M22 20L11 32L22 44"
            stroke="white"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M42 20L53 32L42 44"
            stroke="white"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M36 16L28 48"
            stroke="white"
            strokeWidth="4.5"
            strokeLinecap="round"
            opacity="0.92"
          />
        </svg>
      </div>
      <div className="lh-sm">
        <div className="fw-bold dn-heading fs-5" style={{ color: 'var(--dn-text)' }}>
          {APP_INFO.name}
        </div>
        {!compact && (
          <div style={{ fontSize: '0.72rem', color: 'var(--dn-text-muted)' }}>
            {APP_INFO.tagline}
          </div>
        )}
      </div>
    </div>
  );
}

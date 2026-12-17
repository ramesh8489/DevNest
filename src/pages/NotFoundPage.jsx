import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="dn-empty-state my-4">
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
        <Compass size={28} />
      </div>
      <h2 className="h4 fw-bold dn-heading mb-2">Page Not Found</h2>
      <p className="small mb-4" style={{ color: 'var(--dn-text-muted)' }}>
        The DevNest route you requested does not exist.
      </p>
      <Link
        to="/"
        className="btn dn-btn-gradient d-inline-flex align-items-center gap-2 px-4"
      >
        <ArrowLeft size={16} />
        <span>Back to Dashboard</span>
      </Link>
    </div>
  );
}

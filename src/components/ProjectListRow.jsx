import { memo, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  Globe,
  Heart,
  Link2Off,
  Pencil,
  Pin,
  Star,
  Trash2,
} from 'lucide-react';
import {
  getCategoryStyle,
  getColorLabelMeta,
  getStatusMeta,
} from '../utils/categoryUtils';
import { formatDate, formatRelativeTime } from '../utils/dateUtils';
import { getDisplayHost, parseSafeHttpUrl } from '../utils/validation';
import ProjectAppIcon from './ProjectAppIcon';

function ProjectListRow({
  project,
  onOpenProject,
  onCopyUrl,
  onViewDetails,
  onEdit,
  onDuplicate,
  onDelete,
  onToggleFeatured,
  onToggleFavorite,
  onTogglePinned,
}) {
  const [copied, setCopied] = useState(false);

  const catStyle = useMemo(
    () => getCategoryStyle(project.category),
    [project.category]
  );
  const colorMeta = useMemo(
    () => getColorLabelMeta(project.colorLabel),
    [project.colorLabel]
  );
  const statusMeta = useMemo(
    () => getStatusMeta(project.status),
    [project.status]
  );

  const { safeUrl, displayHost } = useMemo(() => {
    const validUrl = parseSafeHttpUrl(project.url);
    return {
      safeUrl: validUrl,
      displayHost: validUrl ? getDisplayHost(validUrl) : '',
    };
  }, [project.url]);

  const hasUrl = Boolean(safeUrl && displayHost);
  const tags = Array.isArray(project.tags) ? project.tags : [];

  return (
    <article
      className="dn-card dn-card-interactive p-3 position-relative overflow-hidden"
      style={{
        borderLeft: colorMeta.value
          ? `4px solid ${colorMeta.hex}`
          : undefined,
      }}
    >
      <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3">
        {/* Left: App Icon + Title + Description + Tags */}
        <div className="d-flex align-items-start gap-3 min-w-0 flex-grow-1">
          <ProjectAppIcon
            name={project.name}
            category={project.category}
            logoUrl={project.logoUrl}
            iconKey={project.iconKey}
            iconColor={project.iconColor}
            size={46}
            radius={14}
          />

          <div className="min-w-0 flex-grow-1">
            <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
              <button
                type="button"
                className="btn btn-link p-0 text-start text-decoration-none fw-bold dn-heading h6 mb-0"
                style={{ color: 'var(--dn-text)' }}
                onClick={() => onViewDetails(project)}
              >
                {project.name}
              </button>

              <span
                className="badge rounded-pill px-2 py-1"
                style={{
                  backgroundColor: catStyle.bg,
                  color: catStyle.color,
                  fontSize: '0.7rem',
                }}
              >
                {project.category}
              </span>

              <span
                className="badge rounded-pill d-inline-flex align-items-center gap-1 px-2 py-1"
                style={{
                  backgroundColor: statusMeta.bg,
                  color: statusMeta.color,
                  fontSize: '0.7rem',
                }}
              >
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    backgroundColor: statusMeta.dot,
                  }}
                />
                {project.status}
              </span>
            </div>

            <p
              className="small mb-2 text-truncate"
              style={{ color: 'var(--dn-text-muted)' }}
              title={project.description}
            >
              {project.description || 'No description added yet.'}
            </p>

            <div className="d-flex flex-wrap align-items-center gap-2 small">
              {hasUrl ? (
                <span className="d-inline-flex align-items-center gap-1">
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenProject(project);
                    }}
                    className="dn-mono text-decoration-none d-inline-flex align-items-center gap-1"
                    style={{ color: 'var(--dn-cyan)', fontSize: '0.76rem' }}
                  >
                    <Globe size={12} />
                    <span>{displayHost}</span>
                  </a>
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-reset opacity-75"
                    onClick={async () => {
                      if (!navigator.clipboard) return;
                      try {
                        await navigator.clipboard.writeText(safeUrl);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 1600);
                        if (onCopyUrl) onCopyUrl(project);
                      } catch {
                        // Ignore clipboard denial
                      }
                    }}
                    title="Copy project URL"
                    aria-label={`Copy URL for ${project.name}`}
                  >
                    {copied ? (
                      <Check size={12} style={{ color: '#10b981' }} />
                    ) : (
                      <Copy size={12} />
                    )}
                  </button>
                </span>
              ) : (
                <span
                  className="d-inline-flex align-items-center gap-1"
                  style={{ color: '#f59e0b', fontSize: '0.76rem' }}
                >
                  <Link2Off size={12} />
                  <span>URL not configured</span>
                </span>
              )}

              <span style={{ color: 'var(--dn-text-faint)', fontSize: '0.74rem' }}>
                &middot; Created {formatDate(project.createdAt)} &middot; Modified{' '}
                {formatDate(project.updatedAt)} &middot;{' '}
                {formatRelativeTime(project.lastOpenedAt)}
              </span>

              {tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="badge rounded-pill fw-normal px-2 py-1"
                  style={{
                    backgroundColor: 'var(--dn-surface-subtle)',
                    border: '1px solid var(--dn-border)',
                    color: 'var(--dn-text-muted)',
                    fontSize: '0.68rem',
                  }}
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Quick Flags & Actions */}
        <div className="d-flex flex-wrap align-items-center gap-2 flex-shrink-0">
          <button
            type="button"
            className="btn dn-btn-surface p-2"
            onClick={() => onTogglePinned(project)}
            title={project.pinned ? 'Unpin' : 'Pin'}
            aria-label={project.pinned ? 'Unpin' : 'Pin'}
            style={{ color: project.pinned ? 'var(--dn-cyan)' : undefined }}
          >
            <Pin size={15} />
          </button>

          <button
            type="button"
            className="btn dn-btn-surface p-2"
            onClick={() => onToggleFavorite(project)}
            title={project.favorite ? 'Remove favorite' : 'Favorite'}
            aria-label={project.favorite ? 'Remove favorite' : 'Favorite'}
            style={{ color: project.favorite ? '#f43f5e' : undefined }}
          >
            <Heart
              size={15}
              fill={project.favorite ? '#f43f5e' : 'none'}
            />
          </button>

          <button
            type="button"
            className="btn dn-btn-surface p-2"
            onClick={() => onToggleFeatured(project)}
            title={project.featured ? 'Unfeature' : 'Feature'}
            aria-label={project.featured ? 'Unfeature' : 'Feature'}
            style={{ color: project.featured ? '#fbbf24' : undefined }}
          >
            <Star
              size={15}
              fill={project.featured ? '#fbbf24' : 'none'}
            />
          </button>

          <button
            type="button"
            className={`btn d-inline-flex align-items-center gap-1 px-3 py-2 ${
              hasUrl ? 'dn-btn-gradient' : 'dn-btn-surface'
            }`}
            onClick={() => onOpenProject(project)}
          >
            <ExternalLink size={14} />
            <span className="small fw-semibold">
              {hasUrl ? 'Open' : 'Set URL'}
            </span>
          </button>

          <button
            type="button"
            className="btn dn-btn-surface p-2"
            onClick={() => onViewDetails(project)}
            title="Details"
            aria-label={`View details for ${project.name}`}
          >
            <Eye size={15} />
          </button>

          <button
            type="button"
            className="btn dn-btn-surface p-2"
            onClick={() => onDuplicate(project)}
            title="Duplicate"
            aria-label={`Duplicate ${project.name}`}
          >
            <Copy size={15} />
          </button>

          <button
            type="button"
            className="btn dn-btn-surface p-2"
            onClick={() => onEdit(project)}
            title="Edit"
            aria-label={`Edit ${project.name}`}
          >
            <Pencil size={15} />
          </button>

          <button
            type="button"
            className="btn dn-btn-surface p-2 text-danger"
            onClick={() => onDelete(project)}
            title="Delete"
            aria-label={`Delete ${project.name}`}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </article>
  );
}

export default memo(ProjectListRow);

import { memo, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  FileText,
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
import ProjectCoverArt from './ProjectCoverArt';

function ProjectCard({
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
  const [thumbFailed, setThumbFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setThumbFailed(false);
  }, [project.thumbnailUrl]);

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

  const { safeUrl, displayHost, safeThumbUrl } = useMemo(() => {
    const validUrl = parseSafeHttpUrl(project.url);
    return {
      safeUrl: validUrl,
      displayHost: validUrl ? getDisplayHost(validUrl) : '',
      safeThumbUrl: parseSafeHttpUrl(project.thumbnailUrl),
    };
  }, [project.url, project.thumbnailUrl]);

  const hasThumb = Boolean(safeThumbUrl && !thumbFailed);

  const hasUrl = Boolean(safeUrl && displayHost);
  const tags = Array.isArray(project.tags) ? project.tags : [];

  const handleCopy = async () => {
    if (!safeUrl || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(safeUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
      if (onCopyUrl) onCopyUrl(project);
    } catch {
      // Ignore clipboard denial
    }
  };

  return (
    <article className="dn-card dn-card-interactive h-100 d-flex flex-column position-relative">
      {colorMeta.value && (
        <div
          className="position-absolute top-0 start-0 end-0"
          style={{
            height: 4,
            backgroundColor: colorMeta.hex,
            zIndex: 4,
            borderRadius: '18px 18px 0 0',
          }}
          title={`Color Label: ${colorMeta.label}`}
        />
      )}

      {/* Cover / Thumbnail */}
      <div
        className="dn-project-cover"
        style={{ background: catStyle.gradient }}
      >
        {hasThumb ? (
          <img
            src={safeThumbUrl}
            alt={`${project.name} preview`}
            className="dn-project-cover-img"
            loading="lazy"
            decoding="async"
            onError={() => setThumbFailed(true)}
          />
        ) : (
          <ProjectCoverArt
            name={project.name}
            category={project.category}
            logoUrl={project.logoUrl}
            iconKey={project.iconKey}
            iconColor={project.iconColor}
          />
        )}
        <div className="dn-project-cover-overlay" />

        {/* Top-left Status & Top-right Pin / Favorite / Featured */}
        <div className="position-absolute top-0 start-0 end-0 p-3 d-flex align-items-center justify-content-between gap-2">
          <span
            className="badge rounded-pill d-inline-flex align-items-center gap-1 px-2 py-1"
            style={{
              backgroundColor: statusMeta.bg,
              color: statusMeta.color,
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255,255,255,0.16)',
              fontSize: '0.72rem',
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

          <div className="d-flex align-items-center gap-1">
            {onTogglePinned && (
              <button
                type="button"
                className={`dn-star-btn ${project.pinned ? 'is-pinned' : ''}`}
                onClick={() => onTogglePinned(project)}
                title={project.pinned ? 'Unpin project' : 'Pin project to top'}
                aria-label={project.pinned ? 'Unpin project' : 'Pin project'}
              >
                <Pin size={14} />
              </button>
            )}

            {onToggleFavorite && (
              <button
                type="button"
                className={`dn-star-btn ${
                  project.favorite ? 'is-favorite' : ''
                }`}
                onClick={() => onToggleFavorite(project)}
                title={
                  project.favorite ? 'Remove from Favorites' : 'Add to Favorites'
                }
                aria-label={
                  project.favorite ? 'Remove from Favorites' : 'Add to Favorites'
                }
              >
                <Heart
                  size={14}
                  fill={project.favorite ? 'currentColor' : 'none'}
                />
              </button>
            )}

            <button
              type="button"
              className={`dn-star-btn ${project.featured ? 'is-featured' : ''}`}
              onClick={() => onToggleFeatured(project)}
              title={
                project.featured ? 'Remove from Featured' : 'Mark as Featured'
              }
              aria-label={
                project.featured ? 'Remove from Featured' : 'Mark as Featured'
              }
            >
              <Star
                size={14}
                fill={project.featured ? 'currentColor' : 'none'}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-3 p-md-4 pt-3 d-flex flex-column flex-grow-1">
        <div
          className={`d-flex align-items-center justify-content-between gap-2 ${
            hasThumb ? 'mb-3' : 'mb-2'
          }`}
          style={
            hasThumb
              ? { marginTop: -30, position: 'relative', zIndex: 2 }
              : undefined
          }
        >
          {hasThumb ? (
            <div
              className="dn-project-logo"
              style={{ borderRadius: 14, width: 46, height: 46 }}
            >
              <ProjectAppIcon
                name={project.name}
                category={project.category}
                logoUrl={project.logoUrl}
                iconKey={project.iconKey}
                iconColor={project.iconColor}
                size={44}
                radius={12}
              />
            </div>
          ) : (
            <span
              className="badge rounded-pill px-2 py-1 fw-medium"
              style={{
                backgroundColor: catStyle.bg,
                color: catStyle.color,
                fontSize: '0.75rem',
              }}
            >
              {project.category}
            </span>
          )}

          <div className="d-flex align-items-center gap-1">
            {project.notes && (
              <span
                className="badge rounded-pill px-2 py-1"
                style={{
                  backgroundColor: 'var(--dn-surface-subtle)',
                  border: '1px solid var(--dn-border)',
                  color: 'var(--dn-text-muted)',
                  fontSize: '0.7rem',
                }}
                title="Has developer notes"
              >
                <FileText size={11} />
              </span>
            )}
            {hasThumb && (
              <span
                className="badge rounded-pill px-2 py-1 fw-medium"
                style={{
                  backgroundColor: catStyle.bg,
                  color: catStyle.color,
                  fontSize: '0.75rem',
                }}
              >
                {project.category}
              </span>
            )}
          </div>
        </div>

        <h3 className="h5 fw-bold dn-heading mb-1 text-truncate" title={project.name}>
          {onViewDetails ? (
            <button
              type="button"
              className="btn btn-link p-0 text-start text-decoration-none fw-bold dn-heading text-truncate w-100"
              style={{ color: 'var(--dn-text)', fontSize: 'inherit' }}
              onClick={() => onViewDetails(project)}
            >
              {project.name}
            </button>
          ) : (
            project.name
          )}
        </h3>

        <p
          className="small mb-2 dn-line-clamp-2"
          style={{ color: 'var(--dn-text-muted)', minHeight: '2.5em' }}
          title={project.description}
        >
          {project.description || 'No description added yet.'}
        </p>

        {/* Tags row */}
        <div
          className="d-flex flex-wrap gap-1 mb-3 align-items-center"
          style={{ minHeight: 24 }}
        >
          {tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="badge rounded-pill fw-normal px-2 py-1"
              style={{
                backgroundColor: 'var(--dn-surface-subtle)',
                border: '1px solid var(--dn-border)',
                color: 'var(--dn-text-muted)',
                fontSize: '0.69rem',
              }}
            >
              #{tag}
            </span>
          ))}
          {tags.length > 3 && (
            <span
              className="badge rounded-pill fw-normal px-2 py-1"
              style={{
                backgroundColor: 'var(--dn-surface-subtle)',
                color: 'var(--dn-text-faint)',
                fontSize: '0.69rem',
              }}
            >
              +{tags.length - 3}
            </span>
          )}
        </div>

        {/* Project URL indicator */}
        <div
          className="rounded-3 px-2 py-2 mb-3 d-flex align-items-center gap-2"
          style={{
            backgroundColor: 'var(--dn-surface-subtle)',
            border: '1px solid var(--dn-border)',
          }}
        >
          {hasUrl ? (
            <>
              <Globe
                size={14}
                className="flex-shrink-0"
                style={{ color: 'var(--dn-cyan)' }}
              />
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenProject(project);
                }}
                className="small dn-mono text-truncate text-decoration-none flex-grow-1"
                style={{ color: 'var(--dn-text)' }}
                title={safeUrl}
              >
                {displayHost}
              </a>
              <button
                type="button"
                className="btn btn-link btn-sm p-0 text-reset opacity-75 flex-shrink-0"
                onClick={handleCopy}
                title="Copy project URL"
                aria-label={`Copy URL for ${project.name}`}
              >
                {copied ? (
                  <Check size={13} style={{ color: '#10b981' }} />
                ) : (
                  <Copy size={13} />
                )}
              </button>
            </>
          ) : (
            <>
              <Link2Off
                size={14}
                className="flex-shrink-0"
                style={{ color: '#f59e0b' }}
              />
              <span
                className="small text-truncate flex-grow-1"
                style={{ color: 'var(--dn-text-muted)' }}
              >
                URL not configured yet
              </span>
              <button
                type="button"
                className="btn btn-link btn-sm p-0 text-decoration-none fw-semibold"
                style={{ fontSize: '0.75rem', color: 'var(--dn-primary)' }}
                onClick={() => onEdit(project)}
              >
                Set URL
              </button>
            </>
          )}
        </div>

        {/* Dates metadata */}
        <div
          className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 pt-1"
          style={{ fontSize: '0.75rem', color: 'var(--dn-text-faint)' }}
        >
          <span className="d-inline-flex align-items-center gap-1" title="Created date">
            <Calendar size={12} />
            <span>{formatDate(project.createdAt)}</span>
          </span>
          <span className="d-inline-flex align-items-center gap-1" title="Last opened">
            <Clock size={12} />
            <span>{formatRelativeTime(project.lastOpenedAt)}</span>
          </span>
        </div>

        {/* Card Actions */}
        <div
          className="mt-auto pt-3 d-flex align-items-center gap-1"
          style={{ borderTop: '1px solid var(--dn-border)' }}
        >
          <button
            type="button"
            className={`btn flex-grow-1 d-inline-flex align-items-center justify-content-center gap-1 py-2 px-2 ${
              hasUrl ? 'dn-btn-gradient' : 'dn-btn-surface'
            }`}
            onClick={() => onOpenProject(project)}
            title={
              hasUrl
                ? `Open ${safeUrl} in new tab`
                : 'Configure URL to open project'
            }
          >
            <ExternalLink size={14} />
            <span className="small fw-semibold">
              {hasUrl ? 'Open' : 'Set URL'}
            </span>
          </button>

          {onViewDetails && (
            <button
              type="button"
              className="btn dn-btn-surface p-2 d-inline-flex align-items-center justify-content-center"
              onClick={() => onViewDetails(project)}
              title="Project Details & Notes"
              aria-label={`View details for ${project.name}`}
            >
              <Eye size={15} />
            </button>
          )}

          {onDuplicate && (
            <button
              type="button"
              className="btn dn-btn-surface p-2 d-inline-flex align-items-center justify-content-center"
              onClick={() => onDuplicate(project)}
              title="Duplicate Project"
              aria-label={`Duplicate ${project.name}`}
            >
              <Copy size={15} />
            </button>
          )}

          <button
            type="button"
            className="btn dn-btn-surface p-2 d-inline-flex align-items-center justify-content-center"
            onClick={() => onEdit(project)}
            title="Edit Project"
            aria-label={`Edit ${project.name}`}
          >
            <Pencil size={15} />
          </button>

          <button
            type="button"
            className="btn dn-btn-surface p-2 d-inline-flex align-items-center justify-content-center text-danger"
            onClick={() => onDelete(project)}
            title="Delete Project"
            aria-label={`Delete ${project.name}`}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </article>
  );
}

export default memo(ProjectCard);

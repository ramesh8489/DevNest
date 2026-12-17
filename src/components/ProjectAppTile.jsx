import { memo, useMemo } from 'react';
import { ExternalLink, Eye, Pencil, Pin, Star } from 'lucide-react';
import { parseSafeHttpUrl } from '../utils/validation';
import ProjectAppIcon from './ProjectAppIcon';

/**
 * Minimalist app-launcher tile for Projects Icons view.
 * Shows only the crisp app icon + project name at rest, with unobtrusive
 * hover/focus controls to inspect details or edit without visual clutter.
 */
function ProjectAppTile({
  project,
  onOpenProject,
  onViewDetails,
  onEdit,
}) {
  const safeUrl = useMemo(() => parseSafeHttpUrl(project.url), [project.url]);
  const hasUrl = Boolean(safeUrl);

  return (
    <article className="dn-app-tile position-relative d-flex flex-column align-items-center text-center">
      {/* Subtle floating quick actions on hover / keyboard focus */}
      <div className="dn-app-tile-actions" role="group" aria-label={`Actions for ${project.name}`}>
        {onViewDetails && (
          <button
            type="button"
            className="dn-app-tile-action-btn"
            onClick={() => onViewDetails(project)}
            title="Project details & notes"
            aria-label={`View details for ${project.name}`}
          >
            <Eye size={13} aria-hidden="true" />
          </button>
        )}
        {onEdit && (
          <button
            type="button"
            className="dn-app-tile-action-btn"
            onClick={() => onEdit(project)}
            title="Edit project"
            aria-label={`Edit ${project.name}`}
          >
            <Pencil size={13} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Main single-click app launcher button */}
      <button
        type="button"
        className="dn-app-tile-launch btn btn-link text-decoration-none p-2 d-flex flex-column align-items-center w-100"
        onClick={() => onOpenProject(project)}
        title={hasUrl ? `Open ${project.name} (${safeUrl})` : `${project.name} — Click to set URL`}
        aria-label={
          hasUrl
            ? `Open ${project.name} in a new tab`
            : `Configure URL for ${project.name}`
        }
      >
        <div className="position-relative mb-2">
          <ProjectAppIcon
            name={project.name}
            category={project.category}
            logoUrl={project.logoUrl}
            iconKey={project.iconKey}
            iconColor={project.iconColor}
            size={84}
            radius={24}
            className="dn-app-tile-icon"
          />

          {/* Subtle status pip: launch badge on hover, or tiny pin/featured mark */}
          {hasUrl ? (
            <span className="dn-app-tile-pip dn-app-tile-pip-launch" aria-hidden="true">
              <ExternalLink size={11} />
            </span>
          ) : (
            <span
              className="dn-app-tile-pip dn-app-tile-pip-setup"
              title="URL not configured"
              aria-hidden="true"
            />
          )}

          {(project.pinned || project.featured) && (
            <span
              className="dn-app-tile-badge"
              style={{
                color: project.pinned ? '#22d3ee' : '#fbbf24',
              }}
              aria-hidden="true"
            >
              {project.pinned ? <Pin size={11} /> : <Star size={11} fill="currentColor" />}
            </span>
          )}
        </div>

        <span
          className="dn-app-tile-label fw-semibold dn-line-clamp-2 w-100"
          style={{ color: 'var(--dn-text)' }}
        >
          {project.name}
        </span>
      </button>
    </article>
  );
}

export default memo(ProjectAppTile);

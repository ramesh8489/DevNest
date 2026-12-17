import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Heart,
  Image as ImageIcon,
  Link2Off,
  ListChecks,
  Pencil,
  Pin,
  Save,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { GithubIcon } from './BrandIcons';
import {
  getCategoryStyle,
  getColorLabelMeta,
} from '../utils/categoryUtils';
import { PROJECT_STATUSES } from '../utils/constants';
import { formatDateTime } from '../utils/dateUtils';
import { getDisplayHost, parseSafeHttpUrl } from '../utils/validation';
import ProjectAppIcon from './ProjectAppIcon';
import ProjectCoverArt from './ProjectCoverArt';

export default function ProjectDetailsModal({
  project,
  onClose,
  onOpenProject,
  onEdit,
  onDuplicate,
  onDownloadProject,
  onDelete,
  onToggleFeatured,
  onToggleFavorite,
  onTogglePinned,
  onUpdateStatus,
  onUpdateNotes,
}) {
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesDraft, setNotesDraft] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);
  const modalRef = useRef(null);

  useFocusTrap(modalRef, Boolean(project), onClose);

  useEffect(() => {
    if (!project) return;
    setNotesDraft(project.notes || '');
    setEditingNotes(false);
    setCopiedUrl(false);
    setThumbFailed(false);
  }, [project]);

  const { safeUrl, safeRepoUrl, displayHost, safeThumbUrl } =
    useMemo(() => {
      if (!project) {
        return {
          safeUrl: null,
          safeRepoUrl: null,
          displayHost: '',
          safeThumbUrl: null,
        };
      }
      const validUrl = parseSafeHttpUrl(project.url);
      return {
        safeUrl: validUrl,
        safeRepoUrl: parseSafeHttpUrl(project.repoUrl),
        displayHost: validUrl ? getDisplayHost(validUrl) : '',
        safeThumbUrl: parseSafeHttpUrl(project.thumbnailUrl),
      };
    }, [project]);

  if (!project) return null;

  const catStyle = getCategoryStyle(project.category);
  const colorMeta = getColorLabelMeta(project.colorLabel);
  const tags = Array.isArray(project.tags) ? project.tags : [];
  const technologies = Array.isArray(project.technologies)
    ? project.technologies
    : [];
  const highlights = Array.isArray(project.highlights)
    ? project.highlights
    : [];
  const screenshots = Array.isArray(project.screenshots)
    ? project.screenshots
    : [];

  const handleCopyUrl = async () => {
    if (!safeUrl || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(safeUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // Ignore clipboard permission denial
    }
  };

  const handleSaveNotes = () => {
    onUpdateNotes(project.id, notesDraft);
    setEditingNotes(false);
  };

  return (
    <div
      className="dn-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-details-title"
      onClick={onClose}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="dn-modal-card overflow-hidden"
        style={{ maxWidth: 680 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Cover */}
        <div
          className="dn-project-cover position-relative"
          style={{ height: 150, background: catStyle.gradient, borderRadius: 0 }}
        >
          {colorMeta.value && (
            <div
              className="position-absolute top-0 start-0 end-0"
              style={{ height: 4, backgroundColor: colorMeta.hex, zIndex: 3 }}
            />
          )}
          {safeThumbUrl && !thumbFailed ? (
            <img
              src={safeThumbUrl}
              alt={`${project.name} cover`}
              className="dn-project-cover-img"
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

          <div className="position-absolute top-0 end-0 p-3 d-flex align-items-center gap-2">
            <button
              type="button"
              className={`dn-star-btn ${project.pinned ? 'is-pinned' : ''}`}
              onClick={() => onTogglePinned(project)}
              title={project.pinned ? 'Unpin project' : 'Pin project'}
              aria-label={project.pinned ? 'Unpin project' : 'Pin project'}
            >
              <Pin size={15} />
            </button>
            <button
              type="button"
              className={`dn-star-btn ${project.favorite ? 'is-favorite' : ''}`}
              onClick={() => onToggleFavorite(project)}
              title={project.favorite ? 'Remove favorite' : 'Add to favorites'}
              aria-label={
                project.favorite ? 'Remove favorite' : 'Add to favorites'
              }
            >
              <Heart
                size={15}
                fill={project.favorite ? 'currentColor' : 'none'}
              />
            </button>
            <button
              type="button"
              className={`dn-star-btn ${project.featured ? 'is-featured' : ''}`}
              onClick={() => onToggleFeatured(project)}
              title={
                project.featured ? 'Remove from featured' : 'Mark as featured'
              }
              aria-label={
                project.featured ? 'Remove from featured' : 'Mark as featured'
              }
            >
              <Star
                size={15}
                fill={project.featured ? 'currentColor' : 'none'}
              />
            </button>
            <button
              type="button"
              className="dn-star-btn"
              onClick={onClose}
              aria-label="Close project details"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="p-4 pt-0">
          <div
            className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-3"
            style={{ marginTop: -28, position: 'relative', zIndex: 2 }}
          >
            <div className="d-flex align-items-end gap-3">
              <div
                className="dn-project-logo"
                style={{ width: 58, height: 58, borderRadius: 16 }}
              >
                <ProjectAppIcon
                  name={project.name}
                  category={project.category}
                  logoUrl={project.logoUrl}
                  iconKey={project.iconKey}
                  iconColor={project.iconColor}
                  size={56}
                  radius={14}
                />
              </div>
              <div className="pt-4">
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <span
                    className="badge rounded-pill px-2 py-1"
                    style={{
                      backgroundColor: catStyle.bg,
                      color: catStyle.color,
                    }}
                  >
                    {project.category}
                  </span>
                  {colorMeta.value && (
                    <span
                      className="badge rounded-pill px-2 py-1 d-inline-flex align-items-center gap-1"
                      style={{
                        backgroundColor: 'var(--dn-surface-subtle)',
                        border: '1px solid var(--dn-border)',
                        color: 'var(--dn-text-muted)',
                      }}
                    >
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          backgroundColor: colorMeta.hex,
                        }}
                      />
                      <span>{colorMeta.label}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div>
              <select
                className="form-select form-select-sm dn-input"
                value={project.status}
                onChange={(e) => onUpdateStatus(project.id, e.target.value)}
                aria-label="Change project status"
              >
                {Object.values(PROJECT_STATUSES).map((st) => (
                  <option key={st} value={st}>
                    Status: {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <h2 id="project-details-title" className="h4 fw-bold dn-heading mb-2">
            {project.name}
          </h2>

          <p className="small mb-3" style={{ color: 'var(--dn-text-muted)' }}>
            {project.description || 'No description provided for this project.'}
          </p>

          {/* URL Bar */}
          <div
            className="rounded-3 px-3 py-2 mb-3 d-flex align-items-center justify-content-between gap-2"
            style={{
              backgroundColor: 'var(--dn-surface-subtle)',
              border: '1px solid var(--dn-border)',
            }}
          >
            {safeUrl ? (
              <>
                <div className="d-flex align-items-center gap-2 min-w-0">
                  <Globe
                    size={15}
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
                    className="small dn-mono text-truncate text-decoration-none"
                    style={{ color: 'var(--dn-text)' }}
                    title={safeUrl}
                  >
                    {displayHost}
                  </a>
                </div>
                <button
                  type="button"
                  className="btn btn-sm dn-btn-surface py-1 px-2 d-inline-flex align-items-center gap-1 flex-shrink-0"
                  onClick={handleCopyUrl}
                >
                  {copiedUrl ? <Check size={13} /> : <Copy size={13} />}
                  <span style={{ fontSize: '0.75rem' }}>
                    {copiedUrl ? 'Copied' : 'Copy'}
                  </span>
                </button>
              </>
            ) : (
              <div className="d-flex align-items-center gap-2">
                <Link2Off size={15} style={{ color: '#f59e0b' }} />
                <span className="small" style={{ color: 'var(--dn-text-muted)' }}>
                  URL not configured yet. Click Edit to add a website link.
                </span>
              </div>
            )}
          </div>

          {safeRepoUrl && (
            <div
              className="rounded-3 px-3 py-2 mb-3 d-flex align-items-center justify-content-between gap-2"
              style={{
                backgroundColor: 'var(--dn-surface-subtle)',
                border: '1px solid var(--dn-border)',
              }}
            >
              <div className="d-flex align-items-center gap-2 min-w-0">
                <GithubIcon size={15} className="flex-shrink-0" />
                <a
                  href={safeRepoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="small dn-mono text-truncate text-decoration-none"
                  style={{ color: 'var(--dn-text)' }}
                >
                  {safeRepoUrl}
                </a>
              </div>
              <a
                href={safeRepoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm dn-btn-surface py-1 px-2 d-inline-flex align-items-center gap-1 flex-shrink-0"
              >
                <ExternalLink size={12} />
                <span style={{ fontSize: '0.75rem' }}>Repo</span>
              </a>
            </div>
          )}

          {/* Technologies Used */}
          {technologies.length > 0 && (
            <div className="mb-3">
              <div className="d-flex align-items-center gap-1 small fw-semibold mb-2">
                <Cpu size={14} style={{ color: 'var(--dn-cyan)' }} />
                <span>Technologies Used</span>
              </div>
              <div className="d-flex flex-wrap gap-1">
                {technologies.map((tech) => (
                  <span
                    key={tech}
                    className="badge rounded-pill px-2 py-1"
                    style={{
                      backgroundColor: 'rgba(6, 182, 212, 0.14)',
                      color: 'var(--dn-cyan)',
                    }}
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Project Highlights */}
          {highlights.length > 0 && (
            <div className="mb-3">
              <div className="d-flex align-items-center gap-1 small fw-semibold mb-2">
                <ListChecks size={14} style={{ color: '#10b981' }} />
                <span>Project Highlights</span>
              </div>
              <ul
                className="mb-0 ps-3 d-flex flex-column gap-1 small"
                style={{ color: 'var(--dn-text-muted)' }}
              >
                {highlights.map((hl, idx) => (
                  <li key={`${hl}-${idx}`}>{hl}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Screenshots */}
          {screenshots.length > 0 && (
            <div className="mb-3">
              <div className="d-flex align-items-center gap-1 small fw-semibold mb-2">
                <ImageIcon size={14} style={{ color: 'var(--dn-primary)' }} />
                <span>Screenshots ({screenshots.length})</span>
              </div>
              <div className="row g-2">
                {screenshots.map((shot, idx) => (
                  <div key={`${shot.slice(0, 24)}-${idx}`} className="col-6 col-sm-4">
                    <div
                      className="rounded-3 overflow-hidden"
                      style={{
                        height: 86,
                        border: '1px solid var(--dn-border)',
                        backgroundColor: 'var(--dn-surface-subtle)',
                      }}
                    >
                      <img
                        src={shot}
                        alt={`${project.name} screenshot ${idx + 1}`}
                        className="w-100 h-100 object-fit-cover"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tags */}
          <div className="mb-3">
            <div className="d-flex align-items-center gap-1 small fw-semibold mb-2">
              <Tag size={14} style={{ color: 'var(--dn-primary)' }} />
              <span>Tags</span>
            </div>
            {tags.length > 0 ? (
              <div className="d-flex flex-wrap gap-1">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="badge rounded-pill px-2 py-1"
                    style={{
                      backgroundColor: 'rgba(99, 102, 241, 0.14)',
                      color: 'var(--dn-primary-hover)',
                    }}
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            ) : (
              <div className="small fst-italic" style={{ color: 'var(--dn-text-faint)' }}>
                No tags added.
              </div>
            )}
          </div>

          {/* Notes */}
          <div className="mb-3">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <div className="d-flex align-items-center gap-1 small fw-semibold">
                <FileText size={14} style={{ color: 'var(--dn-cyan)' }} />
                <span>Project Notes</span>
              </div>
              {!editingNotes ? (
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 text-decoration-none fw-semibold"
                  style={{ fontSize: '0.78rem', color: 'var(--dn-primary)' }}
                  onClick={() => setEditingNotes(true)}
                >
                  {project.notes ? 'Edit Notes' : '+ Add Notes'}
                </button>
              ) : (
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-sm dn-btn-surface py-0 px-2"
                    onClick={() => {
                      setNotesDraft(project.notes || '');
                      setEditingNotes(false);
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm dn-btn-gradient py-0 px-2 d-inline-flex align-items-center gap-1"
                    onClick={handleSaveNotes}
                  >
                    <Save size={12} />
                    <span>Save</span>
                  </button>
                </div>
              )}
            </div>

            {editingNotes ? (
              <textarea
                rows={3}
                className="form-control dn-input small"
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                maxLength={2000}
                placeholder="Write developer notes, deployment checklists, or credentials reminders (avoid storing secrets)..."
              />
            ) : (
              <div
                className="p-3 rounded-3 small"
                style={{
                  backgroundColor: 'var(--dn-surface-subtle)',
                  border: '1px solid var(--dn-border)',
                  color: project.notes
                    ? 'var(--dn-text)'
                    : 'var(--dn-text-faint)',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {project.notes || 'No notes recorded yet.'}
              </div>
            )}
          </div>

          {/* Timestamps */}
          <div
            className="row g-2 p-3 rounded-3 mb-4"
            style={{
              backgroundColor: 'var(--dn-surface-subtle)',
              border: '1px solid var(--dn-border)',
              fontSize: '0.78rem',
            }}
          >
            <div className="col-12 col-sm-4">
              <div style={{ color: 'var(--dn-text-faint)' }}>
                <Calendar size={12} className="me-1" />
                Created
              </div>
              <div className="fw-medium mt-1">
                {formatDateTime(project.createdAt)}
              </div>
            </div>
            <div className="col-12 col-sm-4">
              <div style={{ color: 'var(--dn-text-faint)' }}>
                <Pencil size={12} className="me-1" />
                Last Modified
              </div>
              <div className="fw-medium mt-1">
                {formatDateTime(project.updatedAt)}
              </div>
            </div>
            <div className="col-12 col-sm-4">
              <div style={{ color: 'var(--dn-text-faint)' }}>
                <Clock size={12} className="me-1" />
                Last Opened
              </div>
              <div className="fw-medium mt-1">
                {project.lastOpenedAt
                  ? formatDateTime(project.lastOpenedAt)
                  : 'Never opened'}
              </div>
            </div>
          </div>

          {/* Actions Footer */}
          <div
            className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-3"
            style={{ borderTop: '1px solid var(--dn-border)' }}
          >
            <div className="d-flex flex-wrap gap-2">
              <button
                type="button"
                className="btn dn-btn-surface d-inline-flex align-items-center gap-1"
                onClick={() => {
                  onClose();
                  onEdit(project);
                }}
              >
                <Pencil size={15} />
                <span>Edit</span>
              </button>
              <button
                type="button"
                className="btn dn-btn-surface d-inline-flex align-items-center gap-1"
                onClick={() => {
                  onDuplicate(project);
                  onClose();
                }}
              >
                <Copy size={15} />
                <span>Duplicate</span>
              </button>
              {onDownloadProject && (
                <button
                  type="button"
                  className="btn dn-btn-surface d-inline-flex align-items-center gap-1"
                  onClick={() => onDownloadProject(project)}
                  title="Download this project as JSON"
                >
                  <Download size={15} />
                  <span>Download</span>
                </button>
              )}
              <button
                type="button"
                className="btn dn-btn-surface text-danger d-inline-flex align-items-center gap-1"
                onClick={() => {
                  onClose();
                  onDelete(project);
                }}
              >
                <Trash2 size={15} />
                <span>Delete</span>
              </button>
            </div>

            <button
              type="button"
              className="btn dn-btn-gradient d-inline-flex align-items-center gap-2 px-4"
              onClick={() => onOpenProject(project)}
            >
              <ExternalLink size={15} />
              <span>{safeUrl ? 'Open Project' : 'Configure & Open'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

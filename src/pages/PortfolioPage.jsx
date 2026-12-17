import { memo, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Cpu,
  ExternalLink,
  Eye,
  Globe,
  Image as ImageIcon,
  ListChecks,
  MapPin,
  Moon,
  Pencil,
  Sparkles,
  Star,
  Sun,
  User,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { GithubIcon, LinkedinIcon } from '../components/BrandIcons';
import BrandLogo from '../components/BrandLogo';
import ProjectCoverArt from '../components/ProjectCoverArt';
import {
  getCategoryStyle,
  getProjectInitials,
} from '../utils/categoryUtils';
import { PROJECT_STATUSES } from '../utils/constants';
import { parseSafeHttpUrl, parseSafeImageSource } from '../utils/validation';

function PortfolioProjectCard({
  project,
  previewMode,
  onOpenProject,
  onCopyUrl,
  onEditProject,
  onViewDetails,
}) {
  const [copied, setCopied] = useState(false);
  const [activeShotIdx, setActiveShotIdx] = useState(0);

  const catStyle = useMemo(
    () => getCategoryStyle(project.category),
    [project.category]
  );
  const initials = useMemo(
    () => getProjectInitials(project.name),
    [project.name]
  );

  const safeLiveUrl = useMemo(
    () => parseSafeHttpUrl(project.url),
    [project.url]
  );
  const safeRepoUrl = useMemo(
    () => parseSafeHttpUrl(project.repoUrl),
    [project.repoUrl]
  );
  const safeThumb = useMemo(
    () => parseSafeHttpUrl(project.thumbnailUrl),
    [project.thumbnailUrl]
  );
  const screenshots = useMemo(() => {
    const raw = Array.isArray(project.screenshots) ? project.screenshots : [];
    const valid = raw.map(parseSafeImageSource).filter(Boolean);
    if (valid.length > 0) return valid;
    return safeThumb ? [safeThumb] : [];
  }, [project.screenshots, safeThumb]);

  const technologies = Array.isArray(project.technologies)
    ? project.technologies
    : [];
  const highlights = Array.isArray(project.highlights)
    ? project.highlights
    : [];
  const activeShot = screenshots[activeShotIdx] || null;

  const handleCopy = async () => {
    const targetUrl = safeLiveUrl || safeRepoUrl;
    if (!targetUrl || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      if (onCopyUrl) onCopyUrl(project);
    } catch {
      // Ignore clipboard denial
    }
  };

  return (
    <article className="dn-card dn-card-interactive h-100 d-flex flex-column overflow-hidden">
      {/* Screenshot / Cover Showcase */}
      <div
        className="position-relative"
        style={{ height: 190, background: catStyle.gradient }}
      >
        {activeShot ? (
          <img
            src={activeShot}
            alt={`${project.name} screenshot`}
            className="dn-project-cover-img"
            loading="lazy"
            decoding="async"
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

        <div className="position-absolute top-0 start-0 end-0 p-3 d-flex align-items-center justify-content-between">
          <span
            className="badge rounded-pill px-2 py-1"
            style={{
              backgroundColor: 'rgba(15, 23, 42, 0.65)',
              color: '#f8fafc',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255,255,255,0.18)',
            }}
          >
            {project.category}
          </span>

          {project.featured && (
            <span
              className="badge rounded-pill d-inline-flex align-items-center gap-1 px-2 py-1"
              style={{
                backgroundColor: 'rgba(251, 191, 36, 0.22)',
                color: '#fde68a',
                backdropFilter: 'blur(8px)',
                border: '1px solid rgba(251, 191, 36, 0.4)',
              }}
            >
              <Star size={12} fill="#fbbf24" />
              <span>Featured</span>
            </span>
          )}
        </div>

        {screenshots.length > 1 && (
          <div className="position-absolute bottom-0 start-0 end-0 p-2 d-flex justify-content-center gap-1">
            {screenshots.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveShotIdx(idx)}
                aria-label={`Show screenshot ${idx + 1}`}
                className="border-0 rounded-pill"
                style={{
                  width: activeShotIdx === idx ? 20 : 8,
                  height: 6,
                  backgroundColor:
                    activeShotIdx === idx
                      ? '#ffffff'
                      : 'rgba(255,255,255,0.45)',
                  transition: 'all 0.2s ease',
                  cursor: 'pointer',
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Body */}
      <div className="p-4 d-flex flex-column flex-grow-1">
        <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
          <h3 className="h5 fw-bold dn-heading mb-0">{project.name}</h3>
          {screenshots.length > 0 && (
            <span
              className="small d-inline-flex align-items-center gap-1 flex-shrink-0"
              style={{ fontSize: '0.74rem', color: 'var(--dn-text-faint)' }}
            >
              <ImageIcon size={12} />
              <span>{screenshots.length}</span>
            </span>
          )}
        </div>

        <p className="small mb-3" style={{ color: 'var(--dn-text-muted)' }}>
          {project.description || 'No project description entered yet.'}
        </p>

        {/* Technologies Used */}
        {technologies.length > 0 && (
          <div className="mb-3">
            <div
              className="d-flex align-items-center gap-1 mb-1 fw-semibold"
              style={{ fontSize: '0.74rem', color: 'var(--dn-text-faint)' }}
            >
              <Cpu size={12} />
              <span>Technologies</span>
            </div>
            <div className="d-flex flex-wrap gap-1">
              {technologies.map((tech) => (
                <span
                  key={tech}
                  className="badge rounded-pill px-2 py-1"
                  style={{
                    backgroundColor: 'rgba(6, 182, 212, 0.14)',
                    color: 'var(--dn-cyan)',
                    fontSize: '0.72rem',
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
            <div
              className="d-flex align-items-center gap-1 mb-1 fw-semibold"
              style={{ fontSize: '0.74rem', color: 'var(--dn-text-faint)' }}
            >
              <ListChecks size={12} />
              <span>Highlights</span>
            </div>
            <ul
              className="mb-0 ps-3 small d-flex flex-column gap-1"
              style={{ color: 'var(--dn-text-muted)', fontSize: '0.8rem' }}
            >
              {highlights.slice(0, 4).map((hl, idx) => (
                <li key={`${hl}-${idx}`}>{hl}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Actions */}
        <div
          className="mt-auto pt-3 d-flex flex-wrap align-items-center gap-2"
          style={{ borderTop: '1px solid var(--dn-border)' }}
        >
          {safeLiveUrl ? (
            <button
              type="button"
              className="btn dn-btn-gradient btn-sm d-inline-flex align-items-center gap-1 px-3 py-2 flex-grow-1 justify-content-center"
              onClick={() => onOpenProject(project)}
            >
              <ExternalLink size={14} />
              <span>Live Demo</span>
            </button>
          ) : !previewMode ? (
            <button
              type="button"
              className="btn dn-btn-surface btn-sm d-inline-flex align-items-center gap-1 px-3 py-2 flex-grow-1 justify-content-center"
              onClick={() => onEditProject(project)}
            >
              <Pencil size={14} />
              <span>Add Demo URL</span>
            </button>
          ) : (
            <span
              className="small flex-grow-1"
              style={{ color: 'var(--dn-text-faint)' }}
            >
              Demo URL not set
            </span>
          )}

          {safeRepoUrl && (
            <a
              href={safeRepoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn dn-btn-surface btn-sm d-inline-flex align-items-center gap-1 px-3 py-2"
              title="Open GitHub Repository"
            >
              <GithubIcon size={14} />
              <span>GitHub</span>
            </a>
          )}

          {(safeLiveUrl || safeRepoUrl) && (
            <button
              type="button"
              className="btn dn-btn-surface btn-sm p-2 d-inline-flex align-items-center justify-content-center"
              onClick={handleCopy}
              title="Copy Project URL"
              aria-label={`Copy URL for ${project.name}`}
            >
              {copied ? (
                <Check size={14} style={{ color: '#10b981' }} />
              ) : (
                <Copy size={14} />
              )}
            </button>
          )}

          {!previewMode && onViewDetails && (
            <button
              type="button"
              className="btn dn-btn-surface btn-sm p-2 d-inline-flex align-items-center justify-content-center"
              onClick={() => onViewDetails(project)}
              title="View / Edit Project Details"
              aria-label={`View details for ${project.name}`}
            >
              <Pencil size={14} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function PortfolioPage({
  previewMode = false,
  profile,
  isProfileConfigured,
  projects,
  isDark,
  onToggleTheme,
  onOpenProfileModal,
  onOpenProject,
  onCopyUrl,
  onEditProject,
  onViewDetails,
}) {
  const safeAvatar = useMemo(
    () => parseSafeImageSource(profile?.avatarDataUrl),
    [profile?.avatarDataUrl]
  );
  const safeGithub = useMemo(
    () => parseSafeHttpUrl(profile?.githubUrl),
    [profile?.githubUrl]
  );
  const safeLinkedin = useMemo(
    () => parseSafeHttpUrl(profile?.linkedinUrl),
    [profile?.linkedinUrl]
  );
  const safeWebsite = useMemo(
    () => parseSafeHttpUrl(profile?.websiteUrl),
    [profile?.websiteUrl]
  );

  const showcaseProjects = useMemo(
    () =>
      projects.filter(
        (p) =>
          p.status === PROJECT_STATUSES.ACTIVE ||
          p.status === PROJECT_STATUSES.IN_PROGRESS
      ),
    [projects]
  );

  const featuredShowcase = useMemo(
    () => showcaseProjects.filter((p) => p.featured),
    [showcaseProjects]
  );

  const skills = Array.isArray(profile?.skills) ? profile.skills : [];

  const content = (
    <div
      className="d-flex flex-column gap-4"
      style={previewMode ? { maxWidth: 1220, margin: '0 auto' } : undefined}
    >
      {/* Top Action Bar (only in Workspace Portfolio mode) */}
      {!previewMode && (
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div>
            <h2 className="h3 fw-bold dn-heading mb-1">Developer Portfolio</h2>
            <p className="small mb-0" style={{ color: 'var(--dn-text-muted)' }}>
              Configure your personal profile, skills, screenshots, and live/repo links, then preview your public portfolio.
            </p>
          </div>

          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className="btn dn-btn-surface d-inline-flex align-items-center gap-2 px-3 py-2"
              onClick={onOpenProfileModal}
            >
              <Pencil size={16} />
              <span>{isProfileConfigured ? 'Edit Profile' : 'Setup Profile'}</span>
            </button>

            <Link
              to="/portfolio/preview"
              className="btn dn-btn-gradient d-inline-flex align-items-center gap-2 px-4 py-2"
            >
              <Eye size={17} />
              <span>Public Portfolio Preview</span>
            </Link>
          </div>
        </div>
      )}

      {/* Professional Profile Hero */}
      <section className="dn-hero-card p-4 p-lg-5">
        <div className="row align-items-center g-4">
          <div className="col-auto">
            <div
              className="d-flex align-items-center justify-content-center overflow-hidden"
              style={{
                width: 96,
                height: 96,
                borderRadius: '50%',
                background: 'var(--dn-gradient)',
                color: '#ffffff',
                border: '3px solid var(--dn-surface)',
                boxShadow: 'var(--dn-shadow-glow)',
              }}
            >
              {safeAvatar ? (
                <img
                  src={safeAvatar}
                  alt={profile.fullName || 'Developer avatar'}
                  className="w-100 h-100 object-fit-cover"
                />
              ) : (
                <User size={40} />
              )}
            </div>
          </div>

          <div className="col">
            <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
              <h2 className="h2 fw-bold dn-heading mb-0">
                {profile.fullName || 'Your Name'}
              </h2>
              {profile.location && (
                <span
                  className="badge rounded-pill d-inline-flex align-items-center gap-1 px-2 py-1"
                  style={{
                    backgroundColor: 'var(--dn-surface)',
                    border: '1px solid var(--dn-border)',
                    color: 'var(--dn-text-muted)',
                  }}
                >
                  <MapPin size={12} />
                  <span>{profile.location}</span>
                </span>
              )}
            </div>

            <div className="fw-semibold mb-2 dn-text-gradient">
              {profile.headline ||
                (previewMode
                  ? 'Software Developer'
                  : 'Add your role or headline in Edit Profile')}
            </div>

            <p
              className="mb-3"
              style={{ color: 'var(--dn-text-muted)', maxWidth: 680 }}
            >
              {profile.bio ||
                (previewMode
                  ? 'Welcome to my personal project showcase.'
                  : 'Add a short developer introduction to describe your work, stack, and focus areas.')}
            </p>

            <div className="d-flex flex-wrap align-items-center gap-2">
              {safeGithub && (
                <a
                  href={safeGithub}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn dn-btn-surface btn-sm d-inline-flex align-items-center gap-2 px-3 py-2"
                >
                  <GithubIcon size={15} />
                  <span>GitHub</span>
                </a>
              )}

              {safeLinkedin && (
                <a
                  href={safeLinkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn dn-btn-surface btn-sm d-inline-flex align-items-center gap-2 px-3 py-2"
                >
                  <LinkedinIcon size={15} />
                  <span>LinkedIn</span>
                </a>
              )}

              {safeWebsite && (
                <a
                  href={safeWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn dn-btn-surface btn-sm d-inline-flex align-items-center gap-2 px-3 py-2"
                >
                  <Globe size={15} />
                  <span>Website</span>
                </a>
              )}

              {!previewMode && !isProfileConfigured && (
                <button
                  type="button"
                  className="btn dn-btn-gradient btn-sm d-inline-flex align-items-center gap-2 px-3 py-2"
                  onClick={onOpenProfileModal}
                >
                  <Pencil size={14} />
                  <span>Configure Profile Details</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Skills Section */}
      <section className="dn-card p-4">
        <div className="d-flex align-items-center justify-content-between mb-3">
          <div className="d-flex align-items-center gap-2">
            <Sparkles size={18} style={{ color: 'var(--dn-primary)' }} />
            <h3 className="h5 fw-bold dn-heading mb-0">Skills &amp; Tech Stack</h3>
          </div>
          {!previewMode && (
            <button
              type="button"
              className="btn btn-link btn-sm p-0 text-decoration-none fw-semibold"
              style={{ color: 'var(--dn-primary)' }}
              onClick={onOpenProfileModal}
            >
              Manage Skills
            </button>
          )}
        </div>

        {skills.length > 0 ? (
          <div className="d-flex flex-wrap gap-2">
            {skills.map((skill) => (
              <span
                key={skill}
                className="badge rounded-pill px-3 py-2 fw-medium"
                style={{
                  backgroundColor: 'rgba(99, 102, 241, 0.14)',
                  color: 'var(--dn-primary-hover)',
                  fontSize: '0.82rem',
                }}
              >
                {skill}
              </span>
            ))}
          </div>
        ) : (
          <p className="small fst-italic mb-0" style={{ color: 'var(--dn-text-faint)' }}>
            {previewMode
              ? 'No skills listed yet.'
              : 'No skills added yet. Click "Manage Skills" to add your core technologies.'}
          </p>
        )}
      </section>

      {/* Featured Project Showcase */}
      {featuredShowcase.length > 0 && (
        <section>
          <div className="d-flex align-items-center gap-2 mb-3">
            <Star size={20} style={{ color: '#fbbf24' }} fill="#fbbf24" />
            <h3 className="h4 fw-bold dn-heading mb-0">
              Featured Project Showcase
            </h3>
          </div>

          <div className="row g-4">
            {featuredShowcase.map((project) => (
              <div key={project.id} className="col-12 col-md-6">
                <PortfolioProjectCard
                  project={project}
                  previewMode={previewMode}
                  onOpenProject={onOpenProject}
                  onCopyUrl={onCopyUrl}
                  onEditProject={onEditProject}
                  onViewDetails={onViewDetails}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Full Project Showcase */}
      <section>
        <div className="d-flex align-items-center justify-content-between mb-3">
          <h3 className="h4 fw-bold dn-heading mb-0">
            Project Showcase ({showcaseProjects.length})
          </h3>
        </div>

        {showcaseProjects.length > 0 ? (
          <div className="row g-4">
            {showcaseProjects.map((project) => (
              <div key={project.id} className="col-12 col-md-6 col-xl-4">
                <PortfolioProjectCard
                  project={project}
                  previewMode={previewMode}
                  onOpenProject={onOpenProject}
                  onCopyUrl={onCopyUrl}
                  onEditProject={onEditProject}
                  onViewDetails={onViewDetails}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="dn-empty-state">
            <h4 className="h5 fw-bold dn-heading mb-2">
              No active projects to showcase yet
            </h4>
            <p className="small mb-0" style={{ color: 'var(--dn-text-muted)' }}>
              Add or activate projects in your DevNest workspace to feature them here.
            </p>
          </div>
        )}
      </section>
    </div>
  );

  if (!previewMode) {
    return content;
  }

  return (
    <div className="min-vh-100 d-flex flex-column">
      <a href="#preview-main-content" className="dn-skip-link">
        Skip to portfolio content
      </a>

      <header className="dn-navbar d-flex align-items-center justify-content-between px-3 px-lg-5 gap-2 gap-sm-3">
        <BrandLogo compact />

        <div className="d-flex align-items-center gap-2">
          <span
            className="badge rounded-pill d-none d-sm-inline-flex align-items-center gap-1 px-3 py-2"
            style={{
              backgroundColor: 'rgba(99, 102, 241, 0.14)',
              color: 'var(--dn-primary-hover)',
            }}
          >
            <Eye size={13} aria-hidden="true" />
            <span>Public Portfolio Preview</span>
          </span>

          <button
            type="button"
            className="btn dn-btn-surface p-2 d-inline-flex align-items-center justify-content-center"
            onClick={onToggleTheme}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {isDark ? (
              <Sun size={18} aria-hidden="true" />
            ) : (
              <Moon size={18} aria-hidden="true" />
            )}
          </button>

          <Link
            to="/portfolio"
            className="btn dn-btn-gradient d-inline-flex align-items-center gap-2 px-3 py-2"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span className="d-none d-sm-inline">Back to Workspace</span>
            <span className="d-sm-none">Back</span>
          </Link>
        </div>
      </header>

      <main id="preview-main-content" tabIndex={-1} className="flex-grow-1 p-3 p-md-4 p-lg-5">
        {content}
      </main>
    </div>
  );
}

export default memo(PortfolioPage);

import { memo, useDeferredValue, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Clock,
  ExternalLink,
  FolderKanban,
  FolderPlus,
  Layers,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import ProjectAppTile from '../components/ProjectAppTile';
import StatCard from '../components/StatCard';
import { getCategoryStyle } from '../utils/categoryUtils';
import { formatRelativeTime, getTimeGreeting } from '../utils/dateUtils';
import { computeRecentActivity, searchProjects } from '../utils/projectUtils';

function DashboardPage({
  projects,
  stats,
  onOpenAddModal,
  onOpenProject,
  onViewDetails,
  onEditProject,
  onRestoreSamples,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);

  const greeting = useMemo(() => getTimeGreeting(), []);

  const searchResults = useMemo(
    () => searchProjects(projects, deferredSearchQuery),
    [projects, deferredSearchQuery]
  );

  const quickLaunchProjects = useMemo(() => {
    return [...projects].sort((a, b) => {
      if (Boolean(b.pinned) !== Boolean(a.pinned)) {
        return b.pinned ? 1 : -1;
      }
      return (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0);
    });
  }, [projects]);

  const featuredProjects = useMemo(
    () => projects.filter((p) => p.featured).slice(0, 8),
    [projects]
  );

  const recentlyAddedProjects = useMemo(() => {
    return [...projects]
      .sort(
        (a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0)
      )
      .slice(0, 6);
  }, [projects]);

  const recentlyOpenedProjects = useMemo(() => {
    return projects
      .filter((p) => Boolean(p.lastOpenedAt))
      .sort(
        (a, b) =>
          (Date.parse(b.lastOpenedAt) || 0) - (Date.parse(a.lastOpenedAt) || 0)
      )
      .slice(0, 6);
  }, [projects]);

  const recentActivity = useMemo(
    () => computeRecentActivity(projects, 5),
    [projects]
  );

  const renderIconGrid = (items) => (
    <div className="dn-app-launcher-grid">
      {items.map((project) => (
        <ProjectAppTile
          key={project.id}
          project={project}
          onOpenProject={onOpenProject}
          onViewDetails={onViewDetails}
          onEdit={onEditProject}
        />
      ))}
    </div>
  );

  return (
    <div className="d-flex flex-column gap-4">
      {/* Welcome Hero */}
      <section className="dn-hero-card p-4 p-lg-5">
        <div className="row align-items-center g-4">
          <div className="col-12 col-lg-7">
            <div
              className="d-inline-flex align-items-center gap-2 px-3 py-1 rounded-pill mb-3 small fw-semibold"
              style={{
                backgroundColor: 'rgba(99, 102, 241, 0.14)',
                color: 'var(--dn-primary-hover)',
                border: '1px solid rgba(99, 102, 241, 0.25)',
              }}
            >
              <Sparkles size={14} />
              <span>DevNest – Your Personal Project Hub</span>
            </div>

            <h2 className="display-6 fw-bold dn-heading mb-2">
              {greeting}, Developer.{' '}
              <span className="dn-text-gradient">All Your Projects. One Place.</span>
            </h2>

            <p
              className="mb-4"
              style={{ color: 'var(--dn-text-muted)', maxWidth: 580 }}
            >
              Launch your live apps in one click, organize links across stacks, and
              keep your entire portfolio backed up safely in your browser.
            </p>

            <div className="d-flex flex-wrap gap-2">
              <button
                type="button"
                className="btn dn-btn-gradient d-inline-flex align-items-center gap-2 px-4 py-2"
                onClick={onOpenAddModal}
              >
                <Plus size={18} />
                <span>Quick Add Project</span>
              </button>

              <Link
                to="/projects"
                className="btn dn-btn-surface d-inline-flex align-items-center gap-2 px-4 py-2"
              >
                <span>Browse All Projects</span>
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>

          <div className="col-12 col-lg-5">
            <div
              className="p-3 p-md-4 rounded-4"
              style={{
                backgroundColor: 'var(--dn-surface)',
                border: '1px solid var(--dn-border)',
                boxShadow: 'var(--dn-shadow-sm)',
              }}
            >
              <label
                htmlFor="dashboard-search"
                className="form-label small fw-semibold mb-2"
              >
                Instant Project Search
              </label>
              <div className="dn-search-box position-relative">
                <Search size={17} className="dn-search-icon" />
                <input
                  id="dashboard-search"
                  type="text"
                  className="form-control dn-input pe-5"
                  placeholder="Type a project name, stack, or keyword..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="btn btn-sm btn-link position-absolute end-0 top-50 translate-middle-y text-reset me-1"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
              <div
                className="mt-2 d-flex justify-content-between align-items-center"
                style={{ fontSize: '0.78rem', color: 'var(--dn-text-muted)' }}
              >
                <span>
                  {searchQuery.trim()
                    ? `${searchResults.length} matching project${
                        searchResults.length === 1 ? '' : 's'
                      }`
                    : `${stats.configured} of ${stats.total} projects have URLs configured`}
                </span>
                <Link
                  to="/settings"
                  className="text-decoration-none fw-medium"
                  style={{ color: 'var(--dn-primary)' }}
                >
                  Backup JSON
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Dashboard Search Results */}
      {searchQuery.trim() && (
        <section>
          <div className="d-flex align-items-center justify-content-between mb-3">
            <h3 className="h5 fw-bold dn-heading mb-0">
              Search Results for &ldquo;{searchQuery.trim()}&rdquo;
            </h3>
            <button
              type="button"
              className="btn btn-sm dn-btn-surface"
              onClick={() => setSearchQuery('')}
            >
              Clear Search
            </button>
          </div>

          {searchResults.length > 0 ? (
            <div className="dn-card p-3 p-md-4">
              {renderIconGrid(searchResults)}
            </div>
          ) : (
            <EmptyState
              icon={Search}
              title="No matching projects found"
              description={`We couldn't find any projects matching "${searchQuery.trim()}". Try another keyword or add a new project.`}
              actionLabel="Clear Search"
              onAction={() => setSearchQuery('')}
              secondaryActionLabel="Add New Project"
              onSecondaryAction={onOpenAddModal}
            />
          )}
        </section>
      )}

      {/* KPI Metrics */}
      <section className="row g-3 g-md-4">
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="Total Projects"
            value={stats.total}
            hint={`${stats.configured} with live URLs`}
            icon={FolderKanban}
            gradient="linear-gradient(135deg, #6366f1, #3b82f6)"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="Featured Projects"
            value={stats.featured}
            hint="Pinned to showcase"
            icon={Star}
            gradient="linear-gradient(135deg, #f59e0b, #f97316)"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="Active Projects"
            value={stats.active}
            hint={`${stats.inactive} inactive`}
            icon={Activity}
            gradient="linear-gradient(135deg, #10b981, #06b6d4)"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="Tech Categories"
            value={stats.categoriesUsed}
            hint="Stacks & domains"
            icon={Layers}
            gradient="linear-gradient(135deg, #a855f7, #ec4899)"
          />
        </div>
      </section>

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="Your DevNest hub is empty"
          description="Add your first deployed project URL or restore the sample project entries to get started."
          actionLabel="Add Your First Project"
          onAction={onOpenAddModal}
          secondaryActionLabel="Load Sample Projects"
          onSecondaryAction={onRestoreSamples}
        />
      ) : (
        <>
          {/* Quick Launch App Icons */}
          <section className="dn-card p-3 p-md-4">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <div className="d-flex align-items-center gap-2">
                <Sparkles size={19} style={{ color: 'var(--dn-primary)' }} />
                <div>
                  <h3 className="h5 fw-bold dn-heading mb-0">
                    App Launcher
                  </h3>
                  <p className="small mb-0" style={{ color: 'var(--dn-text-muted)' }}>
                    Click any project icon to open its live URL directly.
                  </p>
                </div>
              </div>
              <Link
                to="/projects"
                className="small fw-semibold text-decoration-none d-inline-flex align-items-center gap-1"
                style={{ color: 'var(--dn-primary)' }}
              >
                <span>Manage all</span>
                <ArrowRight size={14} />
              </Link>
            </div>
            {renderIconGrid(quickLaunchProjects)}
          </section>

          {/* Featured Projects */}
          <section>
            <div className="d-flex align-items-center justify-content-between mb-3">
              <div className="d-flex align-items-center gap-2">
                <Star size={20} style={{ color: '#fbbf24' }} fill="#fbbf24" />
                <h3 className="h5 fw-bold dn-heading mb-0">Featured Apps</h3>
              </div>
              <Link
                to="/projects?view=featured"
                className="small fw-semibold text-decoration-none d-inline-flex align-items-center gap-1"
                style={{ color: 'var(--dn-primary)' }}
              >
                <span>View all</span>
                <ArrowRight size={14} />
              </Link>
            </div>

            {featuredProjects.length > 0 ? (
              <div className="dn-card p-3 p-md-4">
                {renderIconGrid(featuredProjects)}
              </div>
            ) : (
              <div
                className="dn-card p-4 text-center"
                style={{ color: 'var(--dn-text-muted)' }}
              >
                <p className="small mb-0">
                  No featured projects yet. Mark any project as Featured to showcase its icon here.
                </p>
              </div>
            )}
          </section>

          {/* Recently Opened Projects */}
          <section>
            <div className="d-flex align-items-center justify-content-between mb-3">
              <div className="d-flex align-items-center gap-2">
                <Clock size={20} style={{ color: 'var(--dn-cyan)' }} />
                <h3 className="h5 fw-bold dn-heading mb-0">
                  Recently Opened
                </h3>
              </div>
              <Link
                to="/projects?view=recent"
                className="small fw-semibold text-decoration-none d-inline-flex align-items-center gap-1"
                style={{ color: 'var(--dn-primary)' }}
              >
                <span>View history</span>
                <ArrowRight size={14} />
              </Link>
            </div>

            {recentlyOpenedProjects.length > 0 ? (
              <div className="dn-card p-3 p-md-4">
                {renderIconGrid(recentlyOpenedProjects)}
              </div>
            ) : (
              <div
                className="dn-card p-4 text-center"
                style={{ color: 'var(--dn-text-muted)' }}
              >
                <p className="small mb-0">
                  No projects opened yet. Click any app icon with a configured URL to launch and track it here.
                </p>
              </div>
            )}
          </section>

          {/* Recently Added Projects & Recent Activity */}
          <div className="row g-4">
            <div className="col-12 col-xxl-8">
              <section className="dn-card p-3 p-md-4 h-100">
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <div className="d-flex align-items-center gap-2">
                    <FolderKanban size={20} style={{ color: 'var(--dn-primary)' }} />
                    <h3 className="h5 fw-bold dn-heading mb-0">
                      Recently Added
                    </h3>
                  </div>
                  <Link
                    to="/projects"
                    className="small fw-semibold text-decoration-none d-inline-flex align-items-center gap-1"
                    style={{ color: 'var(--dn-primary)' }}
                  >
                    <span>All projects</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>

                {renderIconGrid(recentlyAddedProjects)}
              </section>
            </div>

            <div className="col-12 col-xxl-4">
              <section className="dn-card p-4 h-100 d-flex flex-column">
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <div className="d-flex align-items-center gap-2">
                    <Activity size={19} style={{ color: '#10b981' }} />
                    <h3 className="h5 fw-bold dn-heading mb-0">Recent Activity</h3>
                  </div>
                  <span
                    className="badge rounded-pill"
                    style={{
                      backgroundColor: 'var(--dn-surface-subtle)',
                      border: '1px solid var(--dn-border)',
                      color: 'var(--dn-text-muted)',
                    }}
                  >
                    Live Log
                  </span>
                </div>

                <div className="d-flex flex-column gap-2 flex-grow-1">
                  {recentActivity.map((event) => {
                    const catStyle = getCategoryStyle(event.project.category);
                    const EventIcon =
                      event.type === 'opened'
                        ? ExternalLink
                        : event.type === 'updated'
                        ? Pencil
                        : FolderPlus;
                    const iconColor =
                      event.type === 'opened'
                        ? 'var(--dn-cyan)'
                        : event.type === 'updated'
                        ? '#f59e0b'
                        : 'var(--dn-primary)';

                    return (
                      <div key={event.id} className="dn-activity-item">
                        <div className="d-flex align-items-center gap-3 min-w-0">
                          <div
                            className="d-flex align-items-center justify-content-center flex-shrink-0"
                            style={{
                              width: 34,
                              height: 34,
                              borderRadius: 10,
                              backgroundColor: 'var(--dn-surface)',
                              border: '1px solid var(--dn-border)',
                              color: iconColor,
                            }}
                          >
                            <EventIcon size={15} />
                          </div>
                          <div className="min-w-0">
                            <div className="small fw-semibold text-truncate">
                              {event.project.name}
                            </div>
                            <div
                              className="d-flex align-items-center gap-2 flex-wrap"
                              style={{
                                fontSize: '0.75rem',
                                color: 'var(--dn-text-muted)',
                              }}
                            >
                              <span>{event.label}</span>
                              <span>&middot;</span>
                              <span
                                className="fw-medium"
                                style={{ color: catStyle.color }}
                              >
                                {event.project.category}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="text-end flex-shrink-0">
                          <div
                            className="mb-1"
                            style={{
                              fontSize: '0.72rem',
                              color: 'var(--dn-text-faint)',
                            }}
                          >
                            {formatRelativeTime(event.timestamp)}
                          </div>
                          <button
                            type="button"
                            className="btn btn-link btn-sm p-0 text-decoration-none fw-semibold"
                            style={{
                              fontSize: '0.74rem',
                              color: 'var(--dn-primary)',
                            }}
                            onClick={() => onOpenProject(event.project)}
                          >
                            {event.project.url ? 'Open' : 'Set URL'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default memo(DashboardPage);

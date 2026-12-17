import {
  memo,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AppWindow,
  Filter,
  FolderKanban,
  LayoutGrid,
  List,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Tag,
  X,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import ProjectAppTile from '../components/ProjectAppTile';
import ProjectCard from '../components/ProjectCard';
import ProjectListRow from '../components/ProjectListRow';
import {
  loadViewModePreference,
  saveViewModePreference,
} from '../services/storageService';
import {
  COLOR_LABELS,
  PROJECT_STATUSES,
  SORT_OPTIONS,
} from '../utils/constants';
import { filterAndSortProjects } from '../utils/projectUtils';

const VALID_VIEWS = ['all', 'pinned', 'featured', 'favorites', 'recent'];

function ProjectsPage({
  projects,
  availableCategories,
  availableTags = [],
  onOpenAddModal,
  onOpenProject,
  onCopyUrl,
  onViewDetails,
  onEditProject,
  onDuplicateProject,
  onDeleteProject,
  onToggleFeatured,
  onToggleFavorite,
  onTogglePinned,
  onRestoreSamples,
}) {
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = searchParams.get('q') || '';
  const initialView = searchParams.get('view') || 'all';
  const initialCategory = searchParams.get('category') || 'All';

  const [viewMode, setViewMode] = useState(() => loadViewModePreference());
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [viewFilter, setViewFilter] = useState(
    VALID_VIEWS.includes(initialView) ? initialView : 'all'
  );
  const [categoryFilter, setCategoryFilter] = useState(initialCategory);
  const [tagFilter, setTagFilter] = useState('All');
  const [colorFilter, setColorFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState(
    initialView === 'recent' ? 'recently_opened' : 'pinned_first'
  );
  const prevUrlParamsRef = useRef({
    q: initialQuery,
    view: initialView,
    category: initialCategory,
  });

  useEffect(() => {
    saveViewModePreference(viewMode);
  }, [viewMode]);

  useEffect(() => {
    const qParam = searchParams.get('q') || '';
    const viewParam = searchParams.get('view') || 'all';
    const catParam = searchParams.get('category') || 'All';
    const prev = prevUrlParamsRef.current;

    if (qParam !== prev.q) {
      setSearchQuery(qParam);
    }

    if (viewParam !== prev.view && VALID_VIEWS.includes(viewParam)) {
      setViewFilter(viewParam);
      if (viewParam === 'recent') {
        setSortBy('recently_opened');
      } else if (prev.view === 'recent') {
        setSortBy('pinned_first');
      }
    }

    if (catParam !== prev.category) {
      setCategoryFilter(catParam);
    }

    prevUrlParamsRef.current = {
      q: qParam,
      view: viewParam,
      category: catParam,
    };
  }, [searchParams]);

  const handleCategoryChange = (nextCategory) => {
    setCategoryFilter(nextCategory);
    const nextParams = new URLSearchParams(searchParams);
    if (nextCategory === 'All') {
      nextParams.delete('category');
    } else {
      nextParams.set('category', nextCategory);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const handleViewChange = (nextView) => {
    setViewFilter(nextView);
    const nextParams = new URLSearchParams(searchParams);
    if (nextView === 'all') {
      nextParams.delete('view');
    } else {
      nextParams.set('view', nextView);
    }
    if (nextView === 'recent') {
      setSortBy('recently_opened');
    }
    setSearchParams(nextParams, { replace: true });
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setViewFilter('all');
    setCategoryFilter('All');
    setTagFilter('All');
    setColorFilter('All');
    setStatusFilter('All');
    setSortBy('pinned_first');
    setSearchParams({}, { replace: true });
  };

  const deferredSearchQuery = useDeferredValue(searchQuery);

  const counts = useMemo(() => {
    let pinned = 0;
    let featured = 0;
    let favorites = 0;
    let recent = 0;
    for (const p of projects) {
      if (p.pinned) pinned += 1;
      if (p.featured) featured += 1;
      if (p.favorite) favorites += 1;
      if (p.lastOpenedAt) recent += 1;
    }
    return { pinned, featured, favorites, recent };
  }, [projects]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    viewFilter !== 'all' ||
    categoryFilter !== 'All' ||
    tagFilter !== 'All' ||
    colorFilter !== 'All' ||
    statusFilter !== 'All';

  const filteredProjects = useMemo(
    () =>
      filterAndSortProjects(projects, {
        searchQuery: deferredSearchQuery,
        viewFilter,
        categoryFilter,
        tagFilter,
        colorFilter,
        statusFilter,
        sortBy,
      }),
    [
      projects,
      deferredSearchQuery,
      viewFilter,
      categoryFilter,
      tagFilter,
      colorFilter,
      statusFilter,
      sortBy,
    ]
  );

  return (
    <div className="d-flex flex-column gap-4">
      {/* Header Row */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div>
          <h2 className="h3 fw-bold dn-heading mb-1">All Projects</h2>
          <p className="small mb-0" style={{ color: 'var(--dn-text-muted)' }}>
            Launch projects directly from App Icons, or switch to detailed Cards and List views anytime.
          </p>
        </div>

        <div className="d-flex align-items-center gap-2">
          <div
            className="btn-group p-1 rounded-3"
            style={{
              backgroundColor: 'var(--dn-surface)',
              border: '1px solid var(--dn-border)',
            }}
            role="group"
            aria-label="Toggle layout view"
          >
            <button
              type="button"
              className={`btn btn-sm rounded-2 d-inline-flex align-items-center gap-1 ${
                viewMode === 'icons' ? 'dn-btn-gradient' : 'btn-link text-reset text-decoration-none'
              }`}
              onClick={() => setViewMode('icons')}
              aria-pressed={viewMode === 'icons'}
              title="App Icons View"
            >
              <AppWindow size={15} />
              <span className="d-none d-sm-inline">Icons</span>
            </button>
            <button
              type="button"
              className={`btn btn-sm rounded-2 d-inline-flex align-items-center gap-1 ${
                viewMode === 'grid' ? 'dn-btn-gradient' : 'btn-link text-reset text-decoration-none'
              }`}
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              title="Cards Grid View"
            >
              <LayoutGrid size={15} />
              <span className="d-none d-sm-inline">Cards</span>
            </button>
            <button
              type="button"
              className={`btn btn-sm rounded-2 d-inline-flex align-items-center gap-1 ${
                viewMode === 'list' ? 'dn-btn-gradient' : 'btn-link text-reset text-decoration-none'
              }`}
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              title="List View"
            >
              <List size={15} />
              <span className="d-none d-sm-inline">List</span>
            </button>
          </div>

          <button
            type="button"
            className="btn dn-btn-gradient d-inline-flex align-items-center gap-2 px-3 px-md-4 py-2"
            onClick={onOpenAddModal}
          >
            <Plus size={18} />
            <span>Add Project</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <section className="dn-card p-3 p-md-4">
        {/* Quick View Pills */}
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className={`dn-pill-tab ${viewFilter === 'all' ? 'active' : ''}`}
              onClick={() => handleViewChange('all')}
            >
              All ({projects.length})
            </button>
            <button
              type="button"
              className={`dn-pill-tab ${viewFilter === 'pinned' ? 'active' : ''}`}
              onClick={() => handleViewChange('pinned')}
            >
              Pinned ({counts.pinned})
            </button>
            <button
              type="button"
              className={`dn-pill-tab ${viewFilter === 'featured' ? 'active' : ''}`}
              onClick={() => handleViewChange('featured')}
            >
              Featured ({counts.featured})
            </button>
            <button
              type="button"
              className={`dn-pill-tab ${viewFilter === 'favorites' ? 'active' : ''}`}
              onClick={() => handleViewChange('favorites')}
            >
              Favorites ({counts.favorites})
            </button>
            <button
              type="button"
              className={`dn-pill-tab ${viewFilter === 'recent' ? 'active' : ''}`}
              onClick={() => handleViewChange('recent')}
            >
              Recently Opened ({counts.recent})
            </button>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn-sm dn-btn-surface d-inline-flex align-items-center gap-1"
              onClick={handleResetFilters}
            >
              <RotateCcw size={14} />
              <span>Clear Filters</span>
            </button>
          )}
        </div>

        {/* Search + Dropdowns */}
        <div className="row g-2 g-md-3">
          <div className="col-12 col-xl-4">
            <div className="dn-search-box position-relative">
              <Search size={16} className="dn-search-icon" />
              <input
                type="text"
                className="form-control dn-input pe-5"
                placeholder="Search name, tags, notes, or URL..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search projects"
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
          </div>

          <div className="col-12 col-sm-6 col-md-3 col-xl-2">
            <div className="input-group">
              <span
                className="input-group-text dn-input border-end-0 d-none d-sm-flex"
                style={{ color: 'var(--dn-text-faint)' }}
              >
                <Filter size={14} aria-hidden="true" />
              </span>
              <select
                className="form-select dn-input"
                value={categoryFilter}
                onChange={(e) => handleCategoryChange(e.target.value)}
                aria-label="Filter by category"
              >
                <option value="All">All Categories</option>
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="col-12 col-sm-6 col-md-3 col-xl-2">
            <div className="input-group">
              <span
                className="input-group-text dn-input border-end-0 d-none d-sm-flex"
                style={{ color: 'var(--dn-text-faint)' }}
              >
                <Tag size={14} aria-hidden="true" />
              </span>
              <select
                className="form-select dn-input"
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value)}
                aria-label="Filter by tag"
              >
                <option value="All">All Tags</option>
                {availableTags.map((tag) => (
                  <option key={tag} value={tag}>
                    #{tag}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="col-6 col-sm-4 col-md-2 col-xl-1">
            <select
              className="form-select dn-input"
              value={colorFilter}
              onChange={(e) => setColorFilter(e.target.value)}
              aria-label="Filter by color label"
              title="Filter by color label"
            >
              <option value="All">Colors</option>
              {COLOR_LABELS.filter((c) => c.value).map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-sm-4 col-md-2 col-xl-1">
            <select
              className="form-select dn-input"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              title="Filter by status"
            >
              <option value="All">Status</option>
              {Object.values(PROJECT_STATUSES).map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="col-12 col-sm-4 col-md-2 col-xl-2">
            <div className="input-group">
              <span
                className="input-group-text dn-input border-end-0 d-none d-xxl-flex"
                style={{ color: 'var(--dn-text-faint)' }}
              >
                <SlidersHorizontal size={14} aria-hidden="true" />
              </span>
              <select
                className="form-select dn-input"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort projects"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Results Count */}
      {projects.length > 0 && (
        <div
          className="d-flex align-items-center justify-content-between small px-1"
          style={{ color: 'var(--dn-text-muted)' }}
        >
          <span>
            Showing <strong>{filteredProjects.length}</strong> of{' '}
            <strong>{projects.length}</strong> projects ({viewMode} view)
          </span>
        </div>
      )}

      {/* Projects Grid / List or Empty State */}
      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects in your hub yet"
          description="Create a new project entry with its website URL, or load the 6 starter sample projects to customize."
          actionLabel="Add New Project"
          onAction={onOpenAddModal}
          secondaryActionLabel="Load Sample Projects"
          onSecondaryAction={onRestoreSamples}
        />
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          icon={Search}
          title={
            viewFilter === 'recent'
              ? 'No recently opened projects yet'
              : 'No projects match your filters'
          }
          description={
            viewFilter === 'recent'
              ? 'Once you launch a project using the Open button, it will appear in your recently opened list.'
              : 'Try adjusting your search query, category, tag, color, or status filter.'
          }
          actionLabel="Clear Filters"
          onAction={handleResetFilters}
          secondaryActionLabel="Add New Project"
          onSecondaryAction={onOpenAddModal}
        />
      ) : viewMode === 'icons' ? (
        <div className="dn-app-launcher-grid">
          {filteredProjects.map((project) => (
            <ProjectAppTile
              key={project.id}
              project={project}
              onOpenProject={onOpenProject}
              onViewDetails={onViewDetails}
              onEdit={onEditProject}
            />
          ))}
        </div>
      ) : viewMode === 'list' ? (
        <div className="d-flex flex-column gap-3">
          {filteredProjects.map((project) => (
            <ProjectListRow
              key={project.id}
              project={project}
              onOpenProject={onOpenProject}
              onCopyUrl={onCopyUrl}
              onViewDetails={onViewDetails}
              onEdit={onEditProject}
              onDuplicate={onDuplicateProject}
              onDelete={onDeleteProject}
              onToggleFeatured={onToggleFeatured}
              onToggleFavorite={onToggleFavorite}
              onTogglePinned={onTogglePinned}
            />
          ))}
        </div>
      ) : (
        <div className="row g-4">
          {filteredProjects.map((project) => (
            <div key={project.id} className="col-12 col-md-6 col-xl-4">
              <ProjectCard
                project={project}
                onOpenProject={onOpenProject}
                onCopyUrl={onCopyUrl}
                onViewDetails={onViewDetails}
                onEdit={onEditProject}
                onDuplicate={onDuplicateProject}
                onDelete={onDeleteProject}
                onToggleFeatured={onToggleFeatured}
                onToggleFavorite={onToggleFavorite}
                onTogglePinned={onTogglePinned}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default memo(ProjectsPage);

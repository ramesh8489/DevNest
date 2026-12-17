import { memo, useMemo, useState } from 'react';
import { ArrowRight, FolderKanban, Layers, Plus, Search, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getCategoryStyle } from '../utils/categoryUtils';
import { PROJECT_STATUSES } from '../utils/constants';

function CategoriesPage({
  projects,
  availableCategories,
  onOpenAddModal,
}) {
  const [filterText, setFilterText] = useState('');

  const categorySummaries = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return availableCategories
      .filter((cat) => !q || cat.toLowerCase().includes(q))
      .map((cat) => {
        const items = projects.filter((p) => p.category === cat);
        const activeCount = items.filter(
          (p) => p.status === PROJECT_STATUSES.ACTIVE
        ).length;
        const featuredCount = items.filter((p) => p.featured).length;
        return {
          name: cat,
          total: items.length,
          activeCount,
          featuredCount,
          sampleNames: items.slice(0, 3).map((p) => p.name),
          style: getCategoryStyle(cat),
        };
      });
  }, [availableCategories, projects, filterText]);

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div>
          <h2 className="h3 fw-bold dn-heading mb-1">Project Categories</h2>
          <p className="small mb-0" style={{ color: 'var(--dn-text-muted)' }}>
            Browse projects grouped by technology stack, domain, and custom categories.
          </p>
        </div>

        <button
          type="button"
          className="btn dn-btn-gradient d-inline-flex align-items-center gap-2 px-4 py-2"
          onClick={onOpenAddModal}
        >
          <Plus size={18} />
          <span>Add Project</span>
        </button>
      </div>

      {/* Quick Category Search */}
      <div className="dn-card p-3">
        <div className="dn-search-box" style={{ maxWidth: 380 }}>
          <Search size={16} className="dn-search-icon" />
          <input
            type="text"
            className="form-control dn-input"
            placeholder="Filter categories..."
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            aria-label="Filter categories"
          />
        </div>
      </div>

      <div className="row g-4">
        {categorySummaries.map((cat) => (
          <div key={cat.name} className="col-12 col-md-6 col-xl-4">
            <div className="dn-card dn-card-interactive p-4 h-100 d-flex flex-column">
              <div className="d-flex align-items-start justify-content-between gap-3 mb-3">
                <div
                  className="dn-stat-icon"
                  style={{ background: cat.style.gradient }}
                >
                  <Layers size={20} />
                </div>

                <span
                  className="badge rounded-pill px-3 py-1 fw-semibold"
                  style={{
                    backgroundColor: cat.style.bg,
                    color: cat.style.color,
                  }}
                >
                  {cat.total} project{cat.total === 1 ? '' : 's'}
                </span>
              </div>

              <h3 className="h5 fw-bold dn-heading mb-2">{cat.name}</h3>

              <div
                className="d-flex align-items-center gap-3 small mb-3"
                style={{ color: 'var(--dn-text-muted)' }}
              >
                <span className="d-inline-flex align-items-center gap-1">
                  <FolderKanban size={14} />
                  <span>{cat.activeCount} active</span>
                </span>
                <span className="d-inline-flex align-items-center gap-1">
                  <Star size={14} style={{ color: '#fbbf24' }} />
                  <span>{cat.featuredCount} featured</span>
                </span>
              </div>

              {cat.sampleNames.length > 0 ? (
                <div className="d-flex flex-wrap gap-1 mb-4">
                  {cat.sampleNames.map((name) => (
                    <span
                      key={name}
                      className="badge rounded-pill fw-normal px-2 py-1"
                      style={{
                        backgroundColor: 'var(--dn-surface-subtle)',
                        border: '1px solid var(--dn-border)',
                        color: 'var(--dn-text-muted)',
                      }}
                    >
                      {name}
                    </span>
                  ))}
                  {cat.total > 3 && (
                    <span
                      className="badge rounded-pill fw-normal px-2 py-1"
                      style={{
                        backgroundColor: 'var(--dn-surface-subtle)',
                        color: 'var(--dn-text-faint)',
                      }}
                    >
                      +{cat.total - 3} more
                    </span>
                  )}
                </div>
              ) : (
                <p
                  className="small fst-italic mb-4"
                  style={{ color: 'var(--dn-text-faint)' }}
                >
                  No projects assigned yet.
                </p>
              )}

              <Link
                to={`/projects?category=${encodeURIComponent(cat.name)}`}
                className="btn dn-btn-surface mt-auto w-100 d-inline-flex align-items-center justify-content-center gap-2 py-2"
              >
                <span>View {cat.name} Projects</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default memo(CategoriesPage);

import { memo, useEffect, useRef } from 'react';
import {
  Briefcase,
  Clock,
  FolderKanban,
  Heart,
  Layers,
  LayoutDashboard,
  LogOut,
  Moon,
  Plus,
  Settings,
  ShieldCheck,
  Star,
  Sun,
  User,
  X,
} from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import BrandLogo from './BrandLogo';
import { isSupabaseConfigured } from '../services/supabaseClient';

function Sidebar({
  isOpen,
  onClose,
  stats,
  categoriesCount,
  isDark,
  onToggleTheme,
  onOpenAddModal,
  currentUser,
  onLogout,
}) {
  const closeBtnRef = useRef(null);
  const location = useLocation();
  const currentView =
    location.pathname === '/projects'
      ? new URLSearchParams(location.search).get('view') || 'all'
      : '';

  useEffect(() => {
    if (!isOpen) return undefined;
    const frame = requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  const isAllProjectsRoute =
    location.pathname === '/projects' && currentView === 'all';
  const isFeaturedRoute =
    location.pathname === '/projects' && currentView === 'featured';
  const isFavoritesRoute =
    location.pathname === '/projects' && currentView === 'favorites';
  const isRecentRoute =
    location.pathname === '/projects' && currentView === 'recent';

  return (
    <>
      {isOpen && (
        <div
          className="dn-sidebar-backdrop d-lg-none"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        id="devnest-sidebar"
        className={`dn-sidebar ${isOpen ? 'is-open' : ''}`}
        aria-label="Primary Navigation"
      >
        <div
          className="d-flex align-items-center justify-content-between px-3 py-3"
          style={{ borderBottom: '1px solid var(--dn-border)', minHeight: 70 }}
        >
          <NavLink
            to="/"
            onClick={onClose}
            className="text-decoration-none"
          >
            <BrandLogo />
          </NavLink>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn btn-sm dn-btn-surface d-lg-none p-1"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="p-3">
          <button
            type="button"
            className="btn dn-btn-gradient w-100 d-flex align-items-center justify-content-center gap-2"
            onClick={() => {
              onClose();
              onOpenAddModal();
            }}
          >
            <Plus size={18} />
            <span>Add New Project</span>
          </button>
        </div>

        <nav className="px-3 flex-grow-1 d-flex flex-column gap-1">
          <div
            className="text-uppercase fw-semibold px-2 mb-1"
            style={{
              fontSize: '0.68rem',
              letterSpacing: '0.08em',
              color: 'var(--dn-text-faint)',
            }}
          >
            Workspace
          </div>

          <NavLink
            to="/"
            end
            onClick={onClose}
            className={({ isActive }) =>
              `dn-nav-link ${isActive ? 'active' : ''}`
            }
          >
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </NavLink>

          <NavLink
            to="/projects"
            onClick={onClose}
            className={`dn-nav-link ${isAllProjectsRoute ? 'active' : ''}`}
          >
            <FolderKanban size={18} />
            <span>All Projects</span>
            <span className="dn-nav-badge">{stats.total}</span>
          </NavLink>

          <NavLink
            to="/projects?view=featured"
            onClick={onClose}
            className={`dn-nav-link ${isFeaturedRoute ? 'active' : ''}`}
          >
            <Star size={18} />
            <span>Featured Projects</span>
            <span className="dn-nav-badge">{stats.featured}</span>
          </NavLink>

          <NavLink
            to="/projects?view=favorites"
            onClick={onClose}
            className={`dn-nav-link ${isFavoritesRoute ? 'active' : ''}`}
          >
            <Heart size={18} />
            <span>Favorites</span>
            <span className="dn-nav-badge">{stats.favorites}</span>
          </NavLink>

          <NavLink
            to="/projects?view=recent"
            onClick={onClose}
            className={`dn-nav-link ${isRecentRoute ? 'active' : ''}`}
          >
            <Clock size={18} />
            <span>Recently Opened</span>
            <span className="dn-nav-badge">{stats.recentlyOpened}</span>
          </NavLink>

          <NavLink
            to="/categories"
            onClick={onClose}
            className={({ isActive }) =>
              `dn-nav-link ${isActive ? 'active' : ''}`
            }
          >
            <Layers size={18} />
            <span>Categories</span>
            <span className="dn-nav-badge">{categoriesCount}</span>
          </NavLink>

          <NavLink
            to="/portfolio"
            onClick={onClose}
            className={({ isActive }) =>
              `dn-nav-link ${isActive ? 'active' : ''}`
            }
          >
            <Briefcase size={18} />
            <span>Portfolio</span>
          </NavLink>

          <div
            className="text-uppercase fw-semibold px-2 mt-3 mb-1"
            style={{
              fontSize: '0.68rem',
              letterSpacing: '0.08em',
              color: 'var(--dn-text-faint)',
            }}
          >
            System
          </div>

          <NavLink
            to="/settings"
            onClick={onClose}
            className={({ isActive }) =>
              `dn-nav-link ${isActive ? 'active' : ''}`
            }
          >
            <Settings size={18} />
            <span>Settings</span>
          </NavLink>
        </nav>

        <div
          className="p-3 mt-auto"
          style={{ borderTop: '1px solid var(--dn-border)' }}
        >
          <div
            className="p-3 mb-3 rounded-4"
            style={{
              backgroundColor: 'var(--dn-surface-subtle)',
              border: '1px solid var(--dn-border)',
            }}
          >
            <div className="d-flex justify-content-between align-items-center mb-1">
              <span className="small fw-semibold">Configured Links</span>
              <span className="small fw-bold dn-text-gradient">
                {stats.configured}/{stats.total}
              </span>
            </div>
            <div
              className="progress"
              style={{ height: 6, backgroundColor: 'var(--dn-border)' }}
            >
              <div
                className="progress-bar"
                role="progressbar"
                style={{
                  width: `${
                    stats.total > 0
                      ? Math.round((stats.configured / stats.total) * 100)
                      : 0
                  }%`,
                  background: 'var(--dn-gradient)',
                }}
                aria-valuenow={stats.configured}
                aria-valuemin={0}
                aria-valuemax={Math.max(stats.total, 1)}
              />
            </div>
            <div
              className="mt-2"
              style={{ fontSize: '0.73rem', color: 'var(--dn-text-muted)' }}
            >
              {isSupabaseConfigured
                ? 'Synced with Supabase Cloud'
                : 'Stored locally in browser LocalStorage'}
            </div>
          </div>

          {currentUser && (
            <div
              className="p-2 mb-2 rounded-3 d-flex align-items-center justify-content-between gap-2"
              style={{
                backgroundColor: 'var(--dn-surface-subtle)',
                border: '1px solid var(--dn-border)',
              }}
            >
              <div className="d-flex align-items-center gap-2 min-w-0">
                <div
                  className="dn-stat-icon flex-shrink-0"
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    background:
                      currentUser.role === 'admin'
                        ? 'var(--dn-gradient)'
                        : 'rgba(148, 163, 184, 0.24)',
                  }}
                >
                  {currentUser.role === 'admin' ? (
                    <ShieldCheck size={16} />
                  ) : (
                    <User size={16} />
                  )}
                </div>
                <div className="min-w-0 lh-sm">
                  <div className="small fw-semibold text-truncate">
                    {currentUser.name}
                  </div>
                  <div
                    className="text-truncate"
                    style={{ fontSize: '0.7rem', color: 'var(--dn-text-faint)' }}
                  >
                    {currentUser.role === 'admin' ? 'Admin' : 'User'} &middot;{' '}
                    {currentUser.email}
                  </div>
                </div>
              </div>
              {onLogout && (
                <button
                  type="button"
                  className="btn btn-sm dn-btn-surface p-1 flex-shrink-0"
                  onClick={() => {
                    onClose();
                    onLogout();
                  }}
                  title="Sign Out"
                  aria-label="Sign Out"
                >
                  <LogOut size={15} />
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            className="btn dn-btn-surface w-100 d-flex align-items-center justify-content-between px-3 py-2"
            onClick={onToggleTheme}
          >
            <span className="d-flex align-items-center gap-2 small fw-medium">
              {isDark ? <Moon size={16} /> : <Sun size={16} />}
              <span>{isDark ? 'Dark Theme' : 'Light Theme'}</span>
            </span>
            <span
              className="badge rounded-pill"
              style={{
                backgroundColor: 'var(--dn-border)',
                color: 'var(--dn-text)',
                fontSize: '0.7rem',
              }}
            >
              Switch
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}

export default memo(Sidebar);

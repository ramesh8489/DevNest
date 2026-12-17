import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Download,
  ExternalLink,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  ShieldCheck,
  Sun,
  User,
  WifiOff,
  X,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getCategoryStyle } from '../utils/categoryUtils';
import { searchProjects } from '../utils/projectUtils';

function Navbar({
  projects = [],
  sidebarOpen = false,
  onOpenSidebar,
  onOpenAddModal,
  onOpenProject,
  isDark,
  onToggleTheme,
  canInstall = false,
  onInstallApp,
  isOnline = true,
  currentUser,
  onLogout,
}) {
  const [quickQuery, setQuickQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const searchContainerRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const instantMatches = useMemo(
    () => searchProjects(projects, quickQuery).slice(0, 5),
    [projects, quickQuery]
  );

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = quickQuery.trim();
    setDropdownOpen(false);
    if (trimmed) {
      navigate(`/projects?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/projects');
    }
  };

  const pageTitle = (() => {
    if (location.pathname === '/settings') return 'Settings & Backups';
    if (location.pathname === '/categories') return 'Categories';
    if (location.pathname.startsWith('/portfolio')) return 'Developer Portfolio';
    if (location.pathname === '/projects') return 'All Projects';
    return 'Dashboard';
  })();

  return (
    <header className="dn-navbar d-flex align-items-center px-3 px-lg-4 gap-2 gap-sm-3">
      <button
        type="button"
        className="btn dn-btn-surface d-lg-none p-2 d-inline-flex align-items-center justify-content-center"
        onClick={onOpenSidebar}
        aria-label="Open navigation menu"
        aria-expanded={sidebarOpen}
        aria-controls="devnest-sidebar"
      >
        <Menu size={20} aria-hidden="true" />
      </button>

      <div className="d-none d-sm-block">
        <h1 className="h5 mb-0 fw-bold dn-heading">{pageTitle}</h1>
      </div>

      <div
        ref={searchContainerRef}
        className="position-relative ms-auto flex-grow-1 flex-sm-grow-0"
        style={{ maxWidth: 340, width: '100%', minWidth: 0 }}
      >
        <form onSubmit={handleSearchSubmit} className="dn-search-box" role="search">
          <Search size={16} className="dn-search-icon" aria-hidden="true" />
          <input
            type="text"
            className="form-control dn-input form-control-sm pe-4"
            placeholder="Search projects..."
            value={quickQuery}
            onFocus={() => {
              if (quickQuery.trim()) setDropdownOpen(true);
            }}
            onChange={(e) => {
              const val = e.target.value;
              setQuickQuery(val);
              setDropdownOpen(Boolean(val.trim()));
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setDropdownOpen(false);
            }}
            aria-label="Instant search projects"
            aria-expanded={Boolean(dropdownOpen && quickQuery.trim())}
            aria-controls="navbar-search-suggestions"
          />
          {quickQuery && (
            <button
              type="button"
              className="btn btn-sm btn-link position-absolute end-0 top-50 translate-middle-y text-reset p-1 me-1"
              onClick={() => {
                setQuickQuery('');
                setDropdownOpen(false);
              }}
              aria-label="Clear search"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </form>

        {dropdownOpen && quickQuery.trim() && (
          <div
            id="navbar-search-suggestions"
            className="dn-instant-dropdown"
            role="region"
            aria-label="Search suggestions"
          >
            {instantMatches.length > 0 ? (
              <>
                {instantMatches.map((proj) => {
                  const catStyle = getCategoryStyle(proj.category);
                  return (
                    <div key={proj.id} className="dn-instant-item">
                      <button
                        type="button"
                        className="btn btn-link p-0 text-start text-decoration-none min-w-0 flex-grow-1"
                        style={{ color: 'var(--dn-text)' }}
                        onClick={() => {
                          setDropdownOpen(false);
                          navigate(`/projects?q=${encodeURIComponent(proj.name)}`);
                        }}
                      >
                        <div className="fw-semibold small text-truncate">
                          {proj.name}
                        </div>
                        <div className="d-flex align-items-center gap-2">
                          <span
                            className="badge rounded-pill"
                            style={{
                              backgroundColor: catStyle.bg,
                              color: catStyle.color,
                              fontSize: '0.68rem',
                            }}
                          >
                            {proj.category}
                          </span>
                        </div>
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm dn-btn-surface py-1 px-2 d-inline-flex align-items-center gap-1 flex-shrink-0"
                        onClick={() => {
                          setDropdownOpen(false);
                          onOpenProject(proj);
                        }}
                        aria-label={`${
                          proj.url ? 'Open' : 'Configure URL for'
                        } ${proj.name}`}
                      >
                        <ExternalLink size={12} aria-hidden="true" />
                        <span style={{ fontSize: '0.74rem' }}>
                          {proj.url ? 'Open' : 'Set URL'}
                        </span>
                      </button>
                    </div>
                  );
                })}
                <button
                  type="button"
                  className="btn btn-link w-100 text-decoration-none small fw-semibold py-2 d-flex align-items-center justify-content-center gap-1"
                  style={{
                    color: 'var(--dn-primary)',
                    backgroundColor: 'var(--dn-surface-subtle)',
                  }}
                  onClick={handleSearchSubmit}
                >
                  <span>View all matches in All Projects</span>
                  <ArrowRight size={13} />
                </button>
              </>
            ) : (
              <div
                className="p-3 text-center small"
                style={{ color: 'var(--dn-text-muted)' }}
              >
                No projects match &ldquo;{quickQuery.trim()}&rdquo;
              </div>
            )}
          </div>
        )}
      </div>

      <div className="d-flex align-items-center gap-2 flex-shrink-0">
        {!isOnline && (
          <span
            className="badge rounded-pill d-none d-md-inline-flex align-items-center gap-1 px-2 py-1"
            style={{
              backgroundColor: 'rgba(245, 158, 11, 0.16)',
              color: '#f59e0b',
            }}
            title="Offline mode active"
          >
            <WifiOff size={12} aria-hidden="true" />
            <span>Offline</span>
          </span>
        )}

        {canInstall && onInstallApp && (
          <button
            type="button"
            className="btn dn-btn-surface d-inline-flex align-items-center gap-1 py-2 px-2 px-md-3"
            onClick={onInstallApp}
            title="Install DevNest App"
            aria-label="Install DevNest App"
          >
            <Download size={16} aria-hidden="true" />
            <span className="d-none d-xl-inline small">Install</span>
          </button>
        )}

        <button
          type="button"
          className="btn dn-btn-surface p-2 d-inline-flex align-items-center justify-content-center"
          onClick={onToggleTheme}
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <button
          type="button"
          className="btn dn-btn-gradient d-inline-flex align-items-center gap-2 py-2 px-3"
          onClick={onOpenAddModal}
        >
          <Plus size={17} />
          <span className="d-none d-md-inline">Quick Add</span>
        </button>

        {currentUser && (
          <Link
            to="/settings"
            className="btn dn-btn-surface d-none d-md-inline-flex align-items-center gap-2 py-1 px-2 text-decoration-none"
            title={`${currentUser.name} (${currentUser.role}) — Account Settings`}
            aria-label="Account Settings"
          >
            {currentUser.role === 'admin' ? (
              <ShieldCheck size={15} style={{ color: 'var(--dn-primary)' }} aria-hidden="true" />
            ) : (
              <User size={15} aria-hidden="true" />
            )}
            <span className="d-none d-xl-inline small fw-semibold text-truncate" style={{ maxWidth: 110 }}>
              {currentUser.role === 'admin' ? 'Admin' : currentUser.name}
            </span>
          </Link>
        )}

        {onLogout && (
          <button
            type="button"
            className="btn dn-btn-surface p-2 d-inline-flex align-items-center justify-content-center"
            onClick={onLogout}
            title="Sign Out"
            aria-label="Sign Out"
          >
            <LogOut size={17} aria-hidden="true" />
          </button>
        )}
      </div>
    </header>
  );
}

export default memo(Navbar);

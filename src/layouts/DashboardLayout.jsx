import { memo, useCallback, useState } from 'react';
import { AlertTriangle, RefreshCw, ShieldAlert, WifiOff, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';

function DashboardLayout({
  children,
  projects,
  stats,
  categoriesCount,
  isDark,
  onToggleTheme,
  onOpenAddModal,
  onOpenProject,
  canInstall,
  onInstallApp,
  isOnline = true,
  updateAvailable = false,
  onApplyUpdate,
  storageWarning,
  storageUnavailable,
  storageSaveError,
  onDismissStorageWarning,
  onDismissStorageSaveError,
  currentUser,
  onLogout,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const openSidebar = useCallback(() => setSidebarOpen(true), []);
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);

  return (
    <div className="dn-app-shell">
      <a href="#main-content" className="dn-skip-link">
        Skip to main content
      </a>

      <Sidebar
        isOpen={sidebarOpen}
        onClose={closeSidebar}
        stats={stats}
        categoriesCount={categoriesCount}
        isDark={isDark}
        onToggleTheme={onToggleTheme}
        onOpenAddModal={onOpenAddModal}
        currentUser={currentUser}
        onLogout={onLogout}
      />

      <div className="dn-main-wrapper">
        <Navbar
          projects={projects}
          sidebarOpen={sidebarOpen}
          onOpenSidebar={openSidebar}
          onOpenAddModal={onOpenAddModal}
          onOpenProject={onOpenProject}
          isDark={isDark}
          onToggleTheme={onToggleTheme}
          canInstall={canInstall}
          onInstallApp={onInstallApp}
          isOnline={isOnline}
          currentUser={currentUser}
          onLogout={onLogout}
        />

        <main id="main-content" tabIndex={-1} className="dn-content">
          {currentUser?.isDefaultPassword && (
            <div
              className="alert alert-warning d-flex flex-wrap align-items-center justify-content-between gap-2 rounded-4 mb-4"
              role="status"
            >
              <div className="d-flex align-items-center gap-2">
                <ShieldAlert size={18} className="flex-shrink-0" aria-hidden="true" />
                <span className="small">
                  Signed in with the default Admin password. For safety, change it in Account Settings.
                </span>
              </div>
              <Link
                to="/settings"
                className="btn btn-sm btn-warning fw-semibold px-3"
              >
                Change Password
              </Link>
            </div>
          )}
          {!isOnline && (
            <div
              className="alert alert-info d-flex align-items-center gap-2 rounded-4 mb-4"
              role="status"
            >
              <WifiOff size={18} className="flex-shrink-0" aria-hidden="true" />
              <span className="small">
                You are currently offline. DevNest is running from its local app cache; external project links require an internet connection.
              </span>
            </div>
          )}

          {updateAvailable && (
            <div
              className="alert alert-primary d-flex flex-wrap align-items-center justify-content-between gap-3 rounded-4 mb-4"
              role="status"
            >
              <div className="d-flex align-items-center gap-2">
                <RefreshCw size={18} className="flex-shrink-0" aria-hidden="true" />
                <span className="small fw-medium">
                  A newer version of DevNest is ready. Reload to update without losing any LocalStorage data.
                </span>
              </div>
              <button
                type="button"
                className="btn btn-sm dn-btn-gradient px-3"
                onClick={onApplyUpdate}
              >
                Reload to Update
              </button>
            </div>
          )}
          {storageUnavailable && (
            <div
              className="alert alert-danger d-flex align-items-center gap-2 rounded-4 mb-4"
              role="alert"
            >
              <AlertTriangle size={18} className="flex-shrink-0" />
              <span className="small">
                Browser LocalStorage is unavailable or blocked in this session. Changes will work temporarily in memory but cannot persist after refresh.
              </span>
            </div>
          )}

          {storageSaveError && (
            <div
              className="alert alert-danger d-flex align-items-center justify-content-between gap-3 rounded-4 mb-4"
              role="alert"
            >
              <div className="d-flex align-items-center gap-2">
                <AlertTriangle size={18} className="flex-shrink-0" />
                <span className="small">{storageSaveError}</span>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-link text-reset p-0"
                onClick={onDismissStorageSaveError}
                aria-label="Dismiss storage error"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {storageWarning && (
            <div
              className="alert alert-warning d-flex align-items-center justify-content-between gap-3 rounded-4 mb-4"
              role="alert"
            >
              <div className="d-flex align-items-center gap-2">
                <AlertTriangle size={18} className="flex-shrink-0" />
                <span className="small">
                  Previously saved LocalStorage data was unreadable and has been backed up and safely reset to prevent crashes.
                </span>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-link text-reset p-0"
                onClick={onDismissStorageWarning}
                aria-label="Dismiss warning"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {children}
        </main>
      </div>
    </div>
  );
}

export default memo(DashboardLayout);

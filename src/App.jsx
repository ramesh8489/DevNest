import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ToastContainer from './components/ToastContainer';
import { useAuth } from './hooks/useAuth';
import { useProfile } from './hooks/useProfile';
import { useProjects } from './hooks/useProjects';
import { usePwa } from './hooks/usePwa';
import { useTheme } from './hooks/useTheme';
import { useToast } from './hooks/useToast';
import DashboardLayout from './layouts/DashboardLayout';
import DashboardPage from './pages/DashboardPage';
import { openExternalUrlSafely, parseSafeHttpUrl } from './utils/validation';

const AuthPage = lazy(() => import('./pages/AuthPage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const CategoriesPage = lazy(() => import('./pages/CategoriesPage'));
const PortfolioPage = lazy(() => import('./pages/PortfolioPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const ProjectFormModal = lazy(() => import('./components/ProjectFormModal'));
const ProjectDetailsModal = lazy(() =>
  import('./components/ProjectDetailsModal')
);
const ProfileFormModal = lazy(() => import('./components/ProfileFormModal'));
const ConfirmModal = lazy(() => import('./components/ConfirmModal'));

function RouteLoader() {
  return (
    <div
      className="dn-card p-5 text-center small"
      style={{ color: 'var(--dn-text-muted)' }}
    >
      Loading view...
    </div>
  );
}

export default function App() {
  const { theme, isDark, setTheme, toggleTheme } = useTheme();
  const { toasts, showToast, dismissToast } = useToast();
  const {
    authReady,
    currentUser,
    users,
    isSupabaseMode,
    isAuthenticated,
    isAdmin,
    login,
    register,
    logout,
    updatePassword,
    removeUser,
  } = useAuth();
  const {
    canInstall,
    isInstalled,
    isOnline,
    swReady,
    updateAvailable,
    promptInstall,
    applyUpdate,
    checkForUpdates,
  } = usePwa();
  const { profile, isProfileConfigured, updateProfile, resetProfile } =
    useProfile(currentUser?.id || null);
  const {
    projects,
    customCategories,
    availableCategories,
    availableTags,
    stats,
    storageWarning,
    storageUnavailable,
    storageSaveError,
    dismissStorageWarning,
    dismissStorageSaveError,
    addProject,
    updateProject,
    duplicateProject,
    deleteProject,
    toggleFeatured,
    toggleFavorite,
    togglePinned,
    updateProjectStatus,
    updateProjectNotes,
    markProjectOpened,
    exportProjectsJson,
    exportProjectsCsv,
    exportSingleProjectJson,
    importProjectsJson,
    clearAllProjects,
    restoreSampleProjects,
  } = useProjects(currentUser?.id || null);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [detailsProjectId, setDetailsProjectId] = useState(null);
  const [projectToDelete, setProjectToDelete] = useState(null);

  const detailsProject = useMemo(
    () =>
      detailsProjectId
        ? projects.find((p) => p.id === detailsProjectId) || null
        : null,
    [projects, detailsProjectId]
  );

  const openAddModal = useCallback(() => {
    setEditingProject(null);
    setFormModalOpen(true);
  }, []);

  const openEditModal = useCallback((project) => {
    setEditingProject(project);
    setFormModalOpen(true);
  }, []);

  const closeFormModal = useCallback(() => {
    setFormModalOpen(false);
    setEditingProject(null);
  }, []);

  const openProfileModal = useCallback(() => setProfileModalOpen(true), []);
  const closeProfileModal = useCallback(() => setProfileModalOpen(false), []);

  const openDetailsModal = useCallback((project) => {
    setDetailsProjectId(project.id);
  }, []);

  const closeDetailsModal = useCallback(() => {
    setDetailsProjectId(null);
  }, []);

  const handleSaveProject = useCallback(
    (formValues, existingId) => {
      if (existingId) {
        updateProject(existingId, formValues);
        showToast({
          type: 'success',
          title: 'Project Updated',
          message: `"${formValues.name.trim()}" has been updated.`,
        });
      } else {
        addProject(formValues);
        showToast({
          type: 'success',
          title: 'Project Added',
          message: `"${formValues.name.trim()}" is now in your DevNest hub.`,
        });
      }
      closeFormModal();
    },
    [addProject, updateProject, showToast, closeFormModal]
  );

  const handleSaveProfile = useCallback(
    (formValues) => {
      updateProfile(formValues);
      closeProfileModal();
      showToast({
        type: 'success',
        title: 'Profile Updated',
        message: 'Your developer portfolio profile was saved locally.',
      });
    },
    [updateProfile, closeProfileModal, showToast]
  );

  const handleResetProfile = useCallback(() => {
    resetProfile();
    showToast({
      type: 'info',
      title: 'Profile Cleared',
      message: 'Developer profile fields have been reset.',
    });
  }, [resetProfile, showToast]);

  const handleOpenProject = useCallback(
    (project) => {
      const safeUrl = parseSafeHttpUrl(project.url);
      if (!safeUrl) {
        showToast({
          type: 'info',
          title: 'Configure Project URL',
          message: `Add a valid http:// or https:// URL for "${project.name}" to open it.`,
        });
        openEditModal(project);
        return;
      }

      const opened = openExternalUrlSafely(safeUrl);
      if (opened) {
        markProjectOpened(project.id);
        showToast({
          type: 'success',
          title: 'Project Launched',
          message: `Opened "${project.name}" in a new tab.`,
        });
      } else {
        showToast({
          type: 'error',
          title: 'Unable to Open URL',
          message: 'The configured project URL is invalid.',
        });
      }
    },
    [markProjectOpened, openEditModal, showToast]
  );

  const handleCopyProjectUrl = useCallback(
    (project) => {
      showToast({
        type: 'success',
        title: 'URL Copied',
        message: `Copied link for "${project.name}" to clipboard.`,
      });
    },
    [showToast]
  );

  const handleDuplicateProject = useCallback(
    (project) => {
      const copy = duplicateProject(project.id);
      if (copy) {
        showToast({
          type: 'success',
          title: 'Project Duplicated',
          message: `Created "${copy.name}" from "${project.name}".`,
        });
      }
    },
    [duplicateProject, showToast]
  );

  const handleDownloadSingleProject = useCallback(
    (project) => {
      const exported = exportSingleProjectJson(project);
      if (exported) {
        showToast({
          type: 'success',
          title: 'Project Downloaded',
          message: `Downloaded JSON backup for "${exported.name}".`,
        });
      }
    },
    [exportSingleProjectJson, showToast]
  );

  const handleToggleFeatured = useCallback(
    (project) => {
      toggleFeatured(project.id);
      showToast({
        type: 'info',
        title: project.featured ? 'Removed from Featured' : 'Marked as Featured',
        message: `"${project.name}" ${
          project.featured ? 'unpinned from' : 'pinned to'
        } Featured Projects.`,
      });
    },
    [toggleFeatured, showToast]
  );

  const handleToggleFavorite = useCallback(
    (project) => {
      toggleFavorite(project.id);
      showToast({
        type: 'info',
        title: project.favorite ? 'Removed Favorite' : 'Added to Favorites',
        message: `"${project.name}" ${
          project.favorite ? 'removed from' : 'saved to'
        } Favorites.`,
      });
    },
    [toggleFavorite, showToast]
  );

  const handleTogglePinned = useCallback(
    (project) => {
      togglePinned(project.id);
      showToast({
        type: 'info',
        title: project.pinned ? 'Project Unpinned' : 'Project Pinned',
        message: `"${project.name}" ${
          project.pinned ? 'unpinned' : 'pinned to top'
        }.`,
      });
    },
    [togglePinned, showToast]
  );

  const handleUpdateStatus = useCallback(
    (projectId, nextStatus) => {
      updateProjectStatus(projectId, nextStatus);
      showToast({
        type: 'success',
        title: 'Status Updated',
        message: `Project status changed to "${nextStatus}".`,
      });
    },
    [updateProjectStatus, showToast]
  );

  const handleUpdateNotes = useCallback(
    (projectId, nextNotes) => {
      updateProjectNotes(projectId, nextNotes);
      showToast({
        type: 'success',
        title: 'Notes Saved',
        message: 'Project notes have been updated in LocalStorage.',
      });
    },
    [updateProjectNotes, showToast]
  );

  const handleConfirmDelete = useCallback(() => {
    setProjectToDelete((current) => {
      if (!current) return null;
      deleteProject(current.id);
      setDetailsProjectId((openId) => (openId === current.id ? null : openId));
      showToast({
        type: 'info',
        title: 'Project Deleted',
        message: `"${current.name}" was removed from DevNest.`,
      });
      return null;
    });
  }, [deleteProject, showToast]);

  const handleCancelDelete = useCallback(() => setProjectToDelete(null), []);

  const handleRestoreSamples = useCallback(() => {
    restoreSampleProjects();
    showToast({
      type: 'success',
      title: 'Sample Projects Loaded',
      message: 'Added the starter DevNest project entries.',
    });
  }, [restoreSampleProjects, showToast]);

  const handleInstallApp = useCallback(async () => {
    const choice = await promptInstall();
    if (choice?.outcome === 'accepted') {
      showToast({
        type: 'success',
        title: 'DevNest Installed',
        message: 'DevNest has been added to your device.',
      });
    }
  }, [promptInstall, showToast]);

  const handleCheckUpdates = useCallback(async () => {
    const checked = await checkForUpdates();
    showToast({
      type: 'info',
      title: checked ? 'Update Check Complete' : 'Offline / Preview Mode',
      message: checked
        ? 'Checked for a newer DevNest service worker.'
        : 'Could not reach the network to check for updates.',
    });
  }, [checkForUpdates, showToast]);

  const handleLogout = useCallback(() => {
    logout();
    showToast({
      type: 'info',
      title: 'Signed Out',
      message: 'You have been signed out of DevNest.',
    });
  }, [logout, showToast]);

  const authSettingsState = useMemo(
    () => ({
      currentUser,
      isAdmin,
      users,
      onChangePassword: updatePassword,
      onRemoveUser: removeUser,
      onLogout: handleLogout,
    }),
    [currentUser, isAdmin, users, updatePassword, removeUser, handleLogout]
  );

  const pwaState = useMemo(
    () => ({
      canInstall,
      isInstalled,
      isOnline,
      swReady,
      updateAvailable,
      onInstallApp: handleInstallApp,
      onApplyUpdate: applyUpdate,
      onCheckForUpdates: handleCheckUpdates,
    }),
    [
      canInstall,
      isInstalled,
      isOnline,
      swReady,
      updateAvailable,
      handleInstallApp,
      applyUpdate,
      handleCheckUpdates,
    ]
  );

  const wrapLayout = (pageElement) => (
    <DashboardLayout
      projects={projects}
      stats={stats}
      categoriesCount={availableCategories.length}
      isDark={isDark}
      onToggleTheme={toggleTheme}
      onOpenAddModal={openAddModal}
      onOpenProject={handleOpenProject}
      canInstall={canInstall}
      onInstallApp={handleInstallApp}
      isOnline={isOnline}
      updateAvailable={updateAvailable}
      onApplyUpdate={applyUpdate}
      storageWarning={storageWarning}
      storageUnavailable={storageUnavailable}
      storageSaveError={storageSaveError}
      onDismissStorageWarning={dismissStorageWarning}
      onDismissStorageSaveError={dismissStorageSaveError}
      currentUser={currentUser}
      onLogout={handleLogout}
    >
      <Suspense fallback={<RouteLoader />}>{pageElement}</Suspense>
    </DashboardLayout>
  );

  if (!authReady) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center p-4">
        <div
          className="dn-card p-4 text-center small"
          style={{ color: 'var(--dn-text-muted)' }}
        >
          Initializing DevNest workspace...
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route
          path="/login"
          element={
            isAuthenticated ? (
              <Navigate to="/" replace />
            ) : (
              <Suspense fallback={<RouteLoader />}>
                <AuthPage
                  mode="login"
                  isSupabaseMode={isSupabaseMode}
                  isDark={isDark}
                  onToggleTheme={toggleTheme}
                  onLogin={login}
                  onRegister={register}
                  showToast={showToast}
                />
              </Suspense>
            )
          }
        />

        <Route
          path="/register"
          element={
            isAuthenticated ? (
              <Navigate to="/" replace />
            ) : (
              <Suspense fallback={<RouteLoader />}>
                <AuthPage
                  mode="register"
                  isSupabaseMode={isSupabaseMode}
                  isDark={isDark}
                  onToggleTheme={toggleTheme}
                  onLogin={login}
                  onRegister={register}
                  showToast={showToast}
                />
              </Suspense>
            )
          }
        />

        <Route
          path="/portfolio/preview"
          element={
            !isAuthenticated ? (
              <Navigate to="/login" replace />
            ) : (
              <Suspense fallback={<RouteLoader />}>
                <PortfolioPage
                  previewMode
                  profile={profile}
                  isProfileConfigured={isProfileConfigured}
                  projects={projects}
                  isDark={isDark}
                  onToggleTheme={toggleTheme}
                  onOpenProfileModal={openProfileModal}
                  onOpenProject={handleOpenProject}
                  onCopyUrl={handleCopyProjectUrl}
                  onEditProject={openEditModal}
                  onViewDetails={openDetailsModal}
                />
              </Suspense>
            )
          }
        />

        <Route
          path="/"
          element={
            !isAuthenticated ? (
              <Navigate to="/login" replace />
            ) : (
              wrapLayout(
                <DashboardPage
                  projects={projects}
                  stats={stats}
                  onOpenAddModal={openAddModal}
                  onOpenProject={handleOpenProject}
                  onCopyUrl={handleCopyProjectUrl}
                  onViewDetails={openDetailsModal}
                  onEditProject={openEditModal}
                  onDuplicateProject={handleDuplicateProject}
                  onDeleteProject={setProjectToDelete}
                  onToggleFeatured={handleToggleFeatured}
                  onToggleFavorite={handleToggleFavorite}
                  onTogglePinned={handleTogglePinned}
                  onRestoreSamples={handleRestoreSamples}
                />
              )
            )
          }
        />

        <Route
          path="/projects"
          element={
            !isAuthenticated ? (
              <Navigate to="/login" replace />
            ) : (
              wrapLayout(
                <ProjectsPage
                  projects={projects}
                  availableCategories={availableCategories}
                  availableTags={availableTags}
                  onOpenAddModal={openAddModal}
                  onOpenProject={handleOpenProject}
                  onCopyUrl={handleCopyProjectUrl}
                  onViewDetails={openDetailsModal}
                  onEditProject={openEditModal}
                  onDuplicateProject={handleDuplicateProject}
                  onDeleteProject={setProjectToDelete}
                  onToggleFeatured={handleToggleFeatured}
                  onToggleFavorite={handleToggleFavorite}
                  onTogglePinned={handleTogglePinned}
                  onRestoreSamples={handleRestoreSamples}
                />
              )
            )
          }
        />

        <Route
          path="/categories"
          element={
            !isAuthenticated ? (
              <Navigate to="/login" replace />
            ) : (
              wrapLayout(
                <CategoriesPage
                  projects={projects}
                  availableCategories={availableCategories}
                  onOpenAddModal={openAddModal}
                />
              )
            )
          }
        />

        <Route
          path="/portfolio"
          element={
            !isAuthenticated ? (
              <Navigate to="/login" replace />
            ) : (
              wrapLayout(
                <PortfolioPage
                  previewMode={false}
                  profile={profile}
                  isProfileConfigured={isProfileConfigured}
                  projects={projects}
                  isDark={isDark}
                  onToggleTheme={toggleTheme}
                  onOpenProfileModal={openProfileModal}
                  onOpenProject={handleOpenProject}
                  onCopyUrl={handleCopyProjectUrl}
                  onEditProject={openEditModal}
                  onViewDetails={openDetailsModal}
                />
              )
            )
          }
        />

        <Route
          path="/settings"
          element={
            !isAuthenticated ? (
              <Navigate to="/login" replace />
            ) : (
              wrapLayout(
                <SettingsPage
                  theme={theme}
                  onSetTheme={setTheme}
                  projects={projects}
                  stats={stats}
                  projectsCount={projects.length}
                  customCategories={customCategories}
                  onExportJson={exportProjectsJson}
                  onExportCsv={exportProjectsCsv}
                  onExportSingleProject={handleDownloadSingleProject}
                  onImportJson={importProjectsJson}
                  onClearAllData={clearAllProjects}
                  onRestoreSamples={handleRestoreSamples}
                  showToast={showToast}
                  pwa={pwaState}
                  auth={authSettingsState}
                />
              )
            )
          }
        />

        <Route
          path="*"
          element={
            !isAuthenticated ? (
              <Navigate to="/login" replace />
            ) : (
              wrapLayout(<NotFoundPage />)
            )
          }
        />
      </Routes>

      <Suspense fallback={null}>
        {formModalOpen && (
          <ProjectFormModal
            isOpen={formModalOpen}
            editingProject={editingProject}
            existingProjects={projects}
            availableCategories={availableCategories}
            onClose={closeFormModal}
            onSave={handleSaveProject}
          />
        )}

        {profileModalOpen && (
          <ProfileFormModal
            isOpen={profileModalOpen}
            profile={profile}
            onClose={closeProfileModal}
            onSave={handleSaveProfile}
            onReset={handleResetProfile}
          />
        )}

        {detailsProject && (
          <ProjectDetailsModal
            project={detailsProject}
            onClose={closeDetailsModal}
            onOpenProject={handleOpenProject}
            onEdit={openEditModal}
            onDuplicate={handleDuplicateProject}
            onDownloadProject={handleDownloadSingleProject}
            onDelete={setProjectToDelete}
            onToggleFeatured={handleToggleFeatured}
            onToggleFavorite={handleToggleFavorite}
            onTogglePinned={handleTogglePinned}
            onUpdateStatus={handleUpdateStatus}
            onUpdateNotes={handleUpdateNotes}
          />
        )}

        {projectToDelete && (
          <ConfirmModal
            isOpen
            title="Delete Project?"
            message={`Are you sure you want to delete "${projectToDelete.name}"? This action cannot be undone.`}
            confirmLabel="Delete Project"
            onConfirm={handleConfirmDelete}
            onCancel={handleCancelDelete}
          />
        )}
      </Suspense>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </BrowserRouter>
  );
}

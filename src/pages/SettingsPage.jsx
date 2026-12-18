import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  HardDrive,
  KeyRound,
  LogOut,
  Moon,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  User,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal';
import {
  getLocalStorageUsageBytes,
  parseAndValidateImportJson,
} from '../services/storageService';
import { isSupabaseConfigured } from '../services/supabaseClient';
import { APP_INFO } from '../utils/constants';
import { formatDateTime } from '../utils/dateUtils';

const MAX_IMPORT_BYTES = 5 * 1024 * 1024; // 5 MB safety limit

function SettingsPage({
  theme,
  onSetTheme,
  projects = [],
  stats = {},
  projectsCount,
  customCategories,
  onExportJson,
  onExportCsv,
  onExportSingleProject,
  onImportJson,
  onClearAllData,
  onRestoreSamples,
  showToast,
  pwa = {},
  auth = {},
}) {
  const fileInputRef = useRef(null);
  const [importMode, setImportMode] = useState('merge');
  const [selectedProjectId, setSelectedProjectId] = useState(
    () => projects[0]?.id || ''
  );
  const [importSummary, setImportSummary] = useState(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [pendingReplaceImport, setPendingReplaceImport] = useState(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwErrors, setPwErrors] = useState({});
  const [pwSubmitting, setPwSubmitting] = useState(false);
  const [userToRemove, setUserToRemove] = useState(null);

  useEffect(() => {
    if (projects.length === 0) {
      setSelectedProjectId('');
    } else if (!projects.some((p) => p.id === selectedProjectId)) {
      setSelectedProjectId(projects[0].id);
    }
  }, [projects, selectedProjectId]);

  const storageUsageKb = useMemo(() => {
    const bytes = getLocalStorageUsageBytes();
    return (bytes / 1024).toFixed(1);
    // Recompute when projectsCount or customCategories changes
  }, [projectsCount, customCategories.length]);

  const handleExportJson = () => {
    const count = onExportJson();
    showToast({
      type: 'success',
      title: 'JSON Backup Exported',
      message: `Exported ${count} project${count === 1 ? '' : 's'} as JSON.`,
    });
  };

  const handleExportCsv = () => {
    if (!onExportCsv) return;
    const count = onExportCsv();
    showToast({
      type: 'success',
      title: 'CSV Exported',
      message: `Exported ${count} project${count === 1 ? '' : 's'} to CSV.`,
    });
  };

  const handleExportSingle = () => {
    if (!selectedProjectId || !onExportSingleProject) return;
    const target = projects.find((p) => p.id === selectedProjectId);
    if (target) {
      onExportSingleProject(target);
    }
  };

  const applyImport = (text, mode, fileName) => {
    const result = onImportJson(text, mode);
    if (!result.ok) {
      showToast({
        type: 'error',
        title: 'Import Failed',
        message: result.error,
      });
      return;
    }

    setImportSummary({
      fileName,
      ...result,
    });

    const notes = [];
    if (result.duplicateCount > 0) {
      notes.push(
        `${result.duplicateCount} duplicate${
          result.duplicateCount === 1 ? '' : 's'
        } skipped`
      );
    }
    if (result.skippedCount > 0) {
      notes.push(
        `${result.skippedCount} invalid item${
          result.skippedCount === 1 ? '' : 's'
        } skipped`
      );
    }
    const extraNote = notes.length > 0 ? ` (${notes.join(', ')})` : '';
    showToast({
      type: 'success',
      title: 'Import Complete',
      message: `Imported ${result.importedCount} project${
        result.importedCount === 1 ? '' : 's'
      }${extraNote}.`,
    });
  };

  const handleFileSelected = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > MAX_IMPORT_BYTES) {
      showToast({
        type: 'error',
        title: 'File Too Large',
        message: 'Backup JSON files must be 5 MB or smaller.',
      });
      return;
    }

    try {
      const text = await file.text();
      if (importMode === 'replace' && projectsCount > 0) {
        const preview = parseAndValidateImportJson(text, new Set(), []);
        if (!preview.ok) {
          showToast({
            type: 'error',
            title: 'Import Failed',
            message: preview.error,
          });
          return;
        }
        setPendingReplaceImport({
          fileName: file.name,
          text,
          incomingCount: preview.projects.length,
          skippedCount: preview.skippedCount,
          regeneratedIdCount: preview.regeneratedIdCount || 0,
        });
        return;
      }

      applyImport(text, importMode, file.name);
    } catch {
      showToast({
        type: 'error',
        title: 'Import Error',
        message: 'Could not read the selected file.',
      });
    }
  };

  const handleConfirmReplaceImport = () => {
    if (!pendingReplaceImport) return;
    const { text, fileName } = pendingReplaceImport;
    setPendingReplaceImport(null);
    applyImport(text, 'replace', fileName);
  };

  const handleConfirmClear = () => {
    onClearAllData();
    setImportSummary(null);
    setConfirmClearOpen(false);
    showToast({
      type: 'info',
      title: 'Data Cleared',
      message: 'All projects and custom categories have been removed.',
    });
  };

  const handleRestoreSamples = () => {
    onRestoreSamples();
    showToast({
      type: 'success',
      title: 'Sample Projects Restored',
      message: 'Initial sample project entries are available in your workspace.',
    });
  };

  const handlePasswordChangeSubmit = async (e) => {
    e.preventDefault();
    if (!auth.onChangePassword) return;
    setPwErrors({});
    setPwSubmitting(true);
    try {
      const res = await auth.onChangePassword({
        currentPassword,
        newPassword,
        confirmNewPassword,
      });
      if (!res.ok) {
        setPwErrors(res.errors || { currentPassword: res.error || 'Unable to update password.' });
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      showToast({
        type: 'success',
        title: 'Password Updated',
        message: 'Your account password has been updated securely.',
      });
    } finally {
      setPwSubmitting(false);
    }
  };

  const handleConfirmRemoveUser = async () => {
    if (!userToRemove || !auth.onRemoveUser) return;
    const target = userToRemove;
    setUserToRemove(null);
    const res = await auth.onRemoveUser(target.id);
    if (res.ok) {
      showToast({
        type: 'info',
        title: 'User Removed',
        message: `Removed account "${target.email}".`,
      });
    } else if (res.error) {
      showToast({
        type: 'error',
        title: 'Action Blocked',
        message: res.error,
      });
    }
  };

  return (
    <div className="d-flex flex-column gap-4" style={{ maxWidth: 960 }}>
      <div>
        <h2 className="h3 fw-bold dn-heading mb-1">
          Settings, Backup &amp; Data Management
        </h2>
        <p className="small mb-0" style={{ color: 'var(--dn-text-muted)' }}>
          Customize DevNest appearance, export JSON/CSV backups, download individual projects, or restore saved data.
        </p>
      </div>

      {/* Stored Data Summary Bar */}
      <section className="row g-3">
        <div className="col-6 col-md-3">
          <div className="dn-stat-card h-100">
            <div className="small" style={{ color: 'var(--dn-text-muted)' }}>
              Total Stored Projects
            </div>
            <div className="fs-3 fw-bold dn-heading mt-1">{projectsCount}</div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="dn-stat-card h-100">
            <div className="small" style={{ color: 'var(--dn-text-muted)' }}>
              Configured URLs
            </div>
            <div className="fs-3 fw-bold dn-heading mt-1">
              {stats.configured ?? projects.filter((p) => Boolean(p.url)).length}
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="dn-stat-card h-100">
            <div className="small" style={{ color: 'var(--dn-text-muted)' }}>
              Custom Categories
            </div>
            <div className="fs-3 fw-bold dn-heading mt-1">
              {customCategories.length}
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="dn-stat-card h-100">
            <div className="small d-inline-flex align-items-center gap-1" style={{ color: 'var(--dn-text-muted)' }}>
              <HardDrive size={13} />
              <span>Storage Used</span>
            </div>
            <div className="fs-3 fw-bold dn-heading mt-1">
              {storageUsageKb} KB
            </div>
          </div>
        </div>
      </section>

      {/* Appearance */}
      <section className="dn-card p-4">
        <div className="mb-3">
          <h3 className="h5 fw-bold dn-heading mb-1">Appearance</h3>
          <p className="small mb-0" style={{ color: 'var(--dn-text-muted)' }}>
            Choose your preferred dashboard theme. Saved automatically in LocalStorage.
          </p>
        </div>

        <div className="row g-3">
          <div className="col-12 col-sm-6">
            <button
              type="button"
              onClick={() => onSetTheme('dark')}
              className="w-100 text-start p-3 rounded-4 d-flex align-items-center justify-content-between"
              style={{
                backgroundColor:
                  theme === 'dark'
                    ? 'rgba(99, 102, 241, 0.14)'
                    : 'var(--dn-surface-subtle)',
                border:
                  theme === 'dark'
                    ? '2px solid var(--dn-primary)'
                    : '1px solid var(--dn-border)',
                color: 'var(--dn-text)',
                cursor: 'pointer',
              }}
            >
              <div className="d-flex align-items-center gap-3">
                <div
                  className="dn-stat-icon"
                  style={{
                    width: 40,
                    height: 40,
                    background: 'linear-gradient(135deg, #1e293b, #0f172a)',
                  }}
                >
                  <Moon size={18} />
                </div>
                <div>
                  <div className="fw-semibold small">Dark Mode</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--dn-text-muted)' }}>
                    Low-glare developer workspace
                  </div>
                </div>
              </div>
              {theme === 'dark' && (
                <Check size={18} style={{ color: 'var(--dn-primary)' }} />
              )}
            </button>
          </div>

          <div className="col-12 col-sm-6">
            <button
              type="button"
              onClick={() => onSetTheme('light')}
              className="w-100 text-start p-3 rounded-4 d-flex align-items-center justify-content-between"
              style={{
                backgroundColor:
                  theme === 'light'
                    ? 'rgba(79, 70, 229, 0.1)'
                    : 'var(--dn-surface-subtle)',
                border:
                  theme === 'light'
                    ? '2px solid var(--dn-primary)'
                    : '1px solid var(--dn-border)',
                color: 'var(--dn-text)',
                cursor: 'pointer',
              }}
            >
              <div className="d-flex align-items-center gap-3">
                <div
                  className="dn-stat-icon"
                  style={{
                    width: 40,
                    height: 40,
                    background: 'linear-gradient(135deg, #f59e0b, #fbbf24)',
                  }}
                >
                  <Sun size={18} />
                </div>
                <div>
                  <div className="fw-semibold small">Light Mode</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--dn-text-muted)' }}>
                    Crisp high-contrast daylight UI
                  </div>
                </div>
              </div>
              {theme === 'light' && (
                <Check size={18} style={{ color: 'var(--dn-primary)' }} />
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Backup & Restore Center */}
      <section className="dn-card p-4">
        <div className="d-flex align-items-start justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h3 className="h5 fw-bold dn-heading mb-1">
              Backup &amp; Restore Center
            </h3>
            <p className="small mb-0" style={{ color: 'var(--dn-text-muted)' }}>
              Export all {projectsCount} stored project{projectsCount === 1 ? '' : 's'} to JSON or CSV, download single projects, or safely import backups.
            </p>
          </div>
          <span
            className="badge rounded-pill d-inline-flex align-items-center gap-1 px-3 py-2"
            style={{
              backgroundColor: 'rgba(16, 185, 129, 0.14)',
              color: '#10b981',
            }}
          >
            <ShieldCheck size={14} />
            <span>Schema &amp; Protocol Validated</span>
          </span>
        </div>

        <div className="row g-3 mb-3">
          {/* Full JSON Export */}
          <div className="col-12 col-md-6">
            <div
              className="p-3 rounded-4 h-100 d-flex flex-column justify-content-between"
              style={{
                backgroundColor: 'var(--dn-surface-subtle)',
                border: '1px solid var(--dn-border)',
              }}
            >
              <div className="mb-3">
                <div className="d-flex align-items-center gap-2 fw-semibold small mb-1">
                  <FileJson size={16} style={{ color: 'var(--dn-primary)' }} />
                  <span>Full JSON Backup</span>
                </div>
                <p
                  className="mb-0"
                  style={{ fontSize: '0.8rem', color: 'var(--dn-text-muted)' }}
                >
                  Download a complete <code className="dn-mono">.json</code> archive containing all projects, tags, notes, timestamps, and custom categories.
                </p>
              </div>
              <button
                type="button"
                className="btn dn-btn-gradient d-inline-flex align-items-center justify-content-center gap-2"
                onClick={handleExportJson}
              >
                <Download size={16} />
                <span>Export All Projects (JSON)</span>
              </button>
            </div>
          </div>

          {/* CSV Export */}
          <div className="col-12 col-md-6">
            <div
              className="p-3 rounded-4 h-100 d-flex flex-column justify-content-between"
              style={{
                backgroundColor: 'var(--dn-surface-subtle)',
                border: '1px solid var(--dn-border)',
              }}
            >
              <div className="mb-3">
                <div className="d-flex align-items-center gap-2 fw-semibold small mb-1">
                  <FileSpreadsheet size={16} style={{ color: 'var(--dn-cyan)' }} />
                  <span>Spreadsheet Export (CSV)</span>
                </div>
                <p
                  className="mb-0"
                  style={{ fontSize: '0.8rem', color: 'var(--dn-text-muted)' }}
                >
                  Export project details to an Excel- and Google Sheets-ready <code className="dn-mono">.csv</code> file with formula-injection protection.
                </p>
              </div>
              <button
                type="button"
                className="btn dn-btn-surface d-inline-flex align-items-center justify-content-center gap-2"
                onClick={handleExportCsv}
                disabled={projectsCount === 0}
              >
                <FileSpreadsheet size={16} />
                <span>Export Project Details (CSV)</span>
              </button>
            </div>
          </div>

          {/* Individual Project Download */}
          <div className="col-12 col-md-6">
            <div
              className="p-3 rounded-4 h-100 d-flex flex-column justify-content-between"
              style={{
                backgroundColor: 'var(--dn-surface-subtle)',
                border: '1px solid var(--dn-border)',
              }}
            >
              <div className="mb-3">
                <div className="fw-semibold small mb-1">
                  Download Individual Project
                </div>
                <p
                  className="mb-2"
                  style={{ fontSize: '0.8rem', color: 'var(--dn-text-muted)' }}
                >
                  Export a single project&apos;s configuration and notes as a portable JSON file.
                </p>
                <select
                  className="form-select form-select-sm dn-input"
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  disabled={projects.length === 0}
                  aria-label="Select project to download"
                >
                  {projects.length === 0 ? (
                    <option value="">No projects available</option>
                  ) : (
                    projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.category})
                      </option>
                    ))
                  )}
                </select>
              </div>
              <button
                type="button"
                className="btn dn-btn-surface d-inline-flex align-items-center justify-content-center gap-2"
                onClick={handleExportSingle}
                disabled={!selectedProjectId}
              >
                <Download size={16} />
                <span>Download Selected Project</span>
              </button>
            </div>
          </div>

          {/* JSON Import */}
          <div className="col-12 col-md-6">
            <div
              className="p-3 rounded-4 h-100 d-flex flex-column justify-content-between"
              style={{
                backgroundColor: 'var(--dn-surface-subtle)',
                border: '1px solid var(--dn-border)',
              }}
            >
              <div className="mb-3">
                <div className="fw-semibold small mb-1">
                  Import Projects from JSON
                </div>
                <p
                  className="mb-2"
                  style={{ fontSize: '0.8rem', color: 'var(--dn-text-muted)' }}
                >
                  Validates JSON schema, blocks unsafe URLs, and prevents duplicate IDs. Replacing requires confirmation.
                </p>
                <div className="d-flex flex-wrap gap-3 small">
                  <label className="d-inline-flex align-items-center gap-1 cursor-pointer">
                    <input
                      type="radio"
                      name="importMode"
                      value="merge"
                      checked={importMode === 'merge'}
                      onChange={() => setImportMode('merge')}
                    />
                    <span>Merge with existing</span>
                  </label>
                  <label className="d-inline-flex align-items-center gap-1 cursor-pointer">
                    <input
                      type="radio"
                      name="importMode"
                      value="replace"
                      checked={importMode === 'replace'}
                      onChange={() => setImportMode('replace')}
                    />
                    <span>Replace all</span>
                  </label>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="d-none"
                onChange={handleFileSelected}
              />
              <button
                type="button"
                className="btn dn-btn-surface d-inline-flex align-items-center justify-content-center gap-2"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={16} />
                <span>Import Projects (JSON)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Import Summary Panel */}
        {importSummary && (
          <div
            className="p-3 rounded-4 mb-3"
            style={{
              backgroundColor: 'rgba(16, 185, 129, 0.08)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
            }}
            role="status"
          >
            <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
              <div className="d-flex align-items-center gap-2">
                <CheckCircle2 size={18} style={{ color: '#10b981' }} />
                <div>
                  <div className="fw-bold small">
                    Import Summary &middot; {importSummary.fileName}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--dn-text-muted)' }}>
                    Mode: <strong className="text-capitalize">{importSummary.mode}</strong> &middot;{' '}
                    {formatDateTime(importSummary.completedAt)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-link text-reset p-0"
                onClick={() => setImportSummary(null)}
                aria-label="Dismiss import summary"
              >
                <X size={16} />
              </button>
            </div>

            <div className="row g-2 small">
              <div className="col-6 col-sm-3">
                <span style={{ color: 'var(--dn-text-muted)' }}>Read:</span>{' '}
                <strong>{importSummary.totalRead}</strong>
              </div>
              <div className="col-6 col-sm-3">
                <span style={{ color: 'var(--dn-text-muted)' }}>Imported:</span>{' '}
                <strong className="text-success">
                  {importSummary.importedCount}
                </strong>
              </div>
              <div className="col-6 col-sm-3">
                <span style={{ color: 'var(--dn-text-muted)' }}>Duplicates Skipped:</span>{' '}
                <strong>{importSummary.duplicateCount}</strong>
              </div>
              <div className="col-6 col-sm-3">
                <span style={{ color: 'var(--dn-text-muted)' }}>Invalid Skipped:</span>{' '}
                <strong>{importSummary.skippedCount}</strong>
              </div>
            </div>

            {(importSummary.duplicateIdCount > 0 ||
              importSummary.regeneratedIdCount > 0 ||
              importSummary.customCategoriesAdded > 0) && (
              <div
                className="mt-2 pt-2 d-flex flex-wrap gap-3"
                style={{
                  borderTop: '1px solid rgba(16, 185, 129, 0.2)',
                  fontSize: '0.75rem',
                  color: 'var(--dn-text-muted)',
                }}
              >
                {importSummary.duplicateIdCount > 0 && (
                  <span>
                    Duplicate IDs detected &amp; skipped:{' '}
                    <strong>{importSummary.duplicateIdCount}</strong>
                  </span>
                )}
                {importSummary.regeneratedIdCount > 0 && (
                  <span>
                    Colliding IDs regenerated:{' '}
                    <strong>{importSummary.regeneratedIdCount}</strong>
                  </span>
                )}
                {importSummary.customCategoriesAdded > 0 && (
                  <span>
                    Custom categories added:{' '}
                    <strong>{importSummary.customCategoriesAdded}</strong>
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {/* Backup Instructions */}
        <div
          className="p-3 rounded-4"
          style={{
            backgroundColor: 'var(--dn-surface-subtle)',
            border: '1px solid var(--dn-border)',
          }}
        >
          <div className="d-flex align-items-center gap-2 fw-semibold small mb-2">
            <BookOpen size={15} style={{ color: 'var(--dn-primary)' }} />
            <span>Backup &amp; Restore Instructions</span>
          </div>
          <ul
            className="mb-0 ps-3 d-flex flex-column gap-1"
            style={{ fontSize: '0.8rem', color: 'var(--dn-text-muted)' }}
          >
            <li>
              <strong>JSON Backup (Recommended for Restore):</strong> Use{' '}
              <em>Export All Projects (JSON)</em> regularly before clearing browser data or switching browsers.
            </li>
            <li>
              <strong>CSV Export (Reporting):</strong> Use{' '}
              <em>Export Project Details (CSV)</em> to view or archive your portfolio in Excel, LibreOffice, or Google Sheets.
            </li>
            <li>
              <strong>Merge vs. Replace:</strong> <em>Merge</em> keeps your current projects and skips duplicate IDs/names. <em>Replace</em> asks for confirmation before overwriting your workspace.
            </li>
            <li>
              <strong>Single Project Sharing:</strong> Download any individual project as JSON from above or from its Project Details modal; single-project files can also be re-imported via Merge.
            </li>
          </ul>
        </div>
      </section>

      {/* Workspace Info & Custom Categories */}
      <section className="dn-card p-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
          <div className="d-flex align-items-center gap-2">
            <Database size={18} style={{ color: 'var(--dn-primary)' }} />
            <h3 className="h5 fw-bold dn-heading mb-0">
              Workspace &amp; Categories
            </h3>
          </div>
          <button
            type="button"
            className="btn btn-sm dn-btn-surface d-inline-flex align-items-center gap-2"
            onClick={handleRestoreSamples}
          >
            <RotateCcw size={14} />
            <span>Restore Sample Projects</span>
          </button>
        </div>

        <p className="small mb-2" style={{ color: 'var(--dn-text-muted)' }}>
          Custom categories you create in the Add/Edit Project form are saved locally:
        </p>

        {customCategories.length > 0 ? (
          <div className="d-flex flex-wrap gap-2">
            {customCategories.map((cat) => (
              <span
                key={cat}
                className="badge rounded-pill px-3 py-2"
                style={{
                  backgroundColor: 'rgba(99, 102, 241, 0.14)',
                  color: 'var(--dn-primary-hover)',
                }}
              >
                {cat}
              </span>
            ))}
          </div>
        ) : (
          <div className="small fst-italic" style={{ color: 'var(--dn-text-faint)' }}>
            No custom categories created yet.
          </div>
        )}
      </section>

      {/* Progressive Web App & Offline Status */}
      <section className="dn-card p-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div className="d-flex align-items-center gap-2">
            <Smartphone size={18} style={{ color: 'var(--dn-cyan)' }} />
            <h3 className="h5 fw-bold dn-heading mb-0">
              Progressive Web App &amp; Offline Access
            </h3>
          </div>
          <span
            className="badge rounded-pill d-inline-flex align-items-center gap-1 px-3 py-1"
            style={{
              backgroundColor: pwa.isOnline
                ? 'rgba(16, 185, 129, 0.14)'
                : 'rgba(245, 158, 11, 0.16)',
              color: pwa.isOnline ? '#10b981' : '#f59e0b',
            }}
          >
            {pwa.isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
            <span>{pwa.isOnline ? 'Online' : 'Offline Mode'}</span>
          </span>
        </div>

        <p className="small mb-3" style={{ color: 'var(--dn-text-muted)' }}>
          DevNest caches only its own application shell for offline access and never caches external project websites. Your LocalStorage data remains preserved across app updates.
        </p>

        <div className="d-flex flex-wrap gap-2">
          {pwa.isInstalled ? (
            <span
              className="badge rounded-pill px-3 py-2 d-inline-flex align-items-center gap-1"
              style={{
                backgroundColor: 'rgba(99, 102, 241, 0.14)',
                color: 'var(--dn-primary-hover)',
              }}
            >
              <Check size={14} />
              <span>Installed on Device</span>
            </span>
          ) : pwa.canInstall ? (
            <button
              type="button"
              className="btn btn-sm dn-btn-gradient d-inline-flex align-items-center gap-2 px-3"
              onClick={pwa.onInstallApp}
            >
              <Download size={14} />
              <span>Install DevNest App</span>
            </button>
          ) : (
            <span className="small" style={{ color: 'var(--dn-text-faint)' }}>
              Use your browser&apos;s address-bar Install icon or menu (&ldquo;Add to Home Screen&rdquo;) when served over HTTPS or localhost preview.
            </span>
          )}

          {pwa.updateAvailable ? (
            <button
              type="button"
              className="btn btn-sm dn-btn-gradient d-inline-flex align-items-center gap-2 px-3"
              onClick={pwa.onApplyUpdate}
            >
              <RefreshCw size={14} />
              <span>Reload to Apply Update</span>
            </button>
          ) : (
            pwa.swReady &&
            pwa.onCheckForUpdates && (
              <button
                type="button"
                className="btn btn-sm dn-btn-surface d-inline-flex align-items-center gap-2 px-3"
                onClick={pwa.onCheckForUpdates}
              >
                <RefreshCw size={14} />
                <span>Check for Updates</span>
              </button>
            )
          )}
        </div>
      </section>

      {/* Account, Password & Admin Management */}
      {auth.currentUser && (
        <section className="dn-card p-4">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4 pb-3" style={{ borderBottom: '1px solid var(--dn-border)' }}>
            <div className="d-flex align-items-center gap-3">
              <div
                className="dn-stat-icon"
                style={{
                  width: 44,
                  height: 44,
                  background: auth.isAdmin
                    ? 'var(--dn-gradient)'
                    : 'linear-gradient(135deg, #475569, #334155)',
                }}
              >
                {auth.isAdmin ? <ShieldCheck size={20} /> : <User size={20} />}
              </div>
              <div>
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <h3 className="h5 fw-bold dn-heading mb-0">
                    {auth.currentUser.name}
                  </h3>
                  <span
                    className="badge rounded-pill"
                    style={{
                      backgroundColor: auth.isAdmin
                        ? 'rgba(99, 102, 241, 0.16)'
                        : 'rgba(148, 163, 184, 0.16)',
                      color: auth.isAdmin
                        ? 'var(--dn-primary-hover)'
                        : 'var(--dn-text-muted)',
                    }}
                  >
                    {auth.isAdmin ? 'Admin Account' : 'Member Account'}
                  </span>
                </div>
                <div className="small" style={{ color: 'var(--dn-text-muted)' }}>
                  {auth.currentUser.email}
                </div>
              </div>
            </div>

            {auth.onLogout && (
              <button
                type="button"
                className="btn dn-btn-surface d-inline-flex align-items-center gap-2 px-3"
                onClick={auth.onLogout}
              >
                <LogOut size={15} />
                <span>Sign Out</span>
              </button>
            )}
          </div>

          <div className="row g-4">
            <div className={auth.isAdmin ? 'col-12 col-lg-6' : 'col-12'}>
              <h4 className="h6 fw-bold dn-heading d-flex align-items-center gap-2 mb-3">
                <KeyRound size={16} style={{ color: 'var(--dn-primary)' }} />
                <span>Change Password</span>
              </h4>
              <form
                onSubmit={handlePasswordChangeSubmit}
                noValidate
                className="d-flex flex-column gap-3"
              >
                <div>
                  <label htmlFor="settings-cur-pw" className="form-label small fw-semibold">
                    Current Password
                  </label>
                  <input
                    id="settings-cur-pw"
                    type="password"
                    className={`form-control form-control-sm dn-input ${
                      pwErrors.currentPassword ? 'is-invalid' : ''
                    }`}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                  {pwErrors.currentPassword && (
                    <div className="invalid-feedback">{pwErrors.currentPassword}</div>
                  )}
                </div>

                <div>
                  <label htmlFor="settings-new-pw" className="form-label small fw-semibold">
                    New Password
                  </label>
                  <input
                    id="settings-new-pw"
                    type="password"
                    className={`form-control form-control-sm dn-input ${
                      pwErrors.newPassword ? 'is-invalid' : ''
                    }`}
                    placeholder="Minimum 6 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                  {pwErrors.newPassword && (
                    <div className="invalid-feedback">{pwErrors.newPassword}</div>
                  )}
                </div>

                <div>
                  <label htmlFor="settings-confirm-pw" className="form-label small fw-semibold">
                    Confirm New Password
                  </label>
                  <input
                    id="settings-confirm-pw"
                    type="password"
                    className={`form-control form-control-sm dn-input ${
                      pwErrors.confirmNewPassword ? 'is-invalid' : ''
                    }`}
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                  {pwErrors.confirmNewPassword && (
                    <div className="invalid-feedback">
                      {pwErrors.confirmNewPassword}
                    </div>
                  )}
                </div>

                <div>
                  <button
                    type="submit"
                    className="btn dn-btn-gradient btn-sm px-3 py-2"
                    disabled={pwSubmitting}
                  >
                    {pwSubmitting ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            </div>

            {auth.isAdmin && (
              <div className="col-12 col-lg-6">
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <h4 className="h6 fw-bold dn-heading d-flex align-items-center gap-2 mb-0">
                    <Users size={16} style={{ color: 'var(--dn-cyan)' }} />
                    <span>
                      {isSupabaseConfigured ? 'Registered Accounts' : 'Local Accounts'} ({(auth.users || []).length})
                    </span>
                  </h4>
                </div>
                <div className="d-flex flex-column gap-2">
                  {(auth.users || []).map((u) => (
                    <div
                      key={u.id}
                      className="p-2 px-3 rounded-3 d-flex align-items-center justify-content-between gap-2"
                      style={{
                        backgroundColor: 'var(--dn-surface-subtle)',
                        border: '1px solid var(--dn-border)',
                      }}
                    >
                      <div className="min-w-0">
                        <div className="d-flex align-items-center gap-2">
                          <span className="small fw-semibold text-truncate">
                            {u.name}
                          </span>
                          <span
                            className="badge rounded-pill"
                            style={{
                              fontSize: '0.68rem',
                              backgroundColor:
                                u.role === 'admin'
                                  ? 'rgba(99, 102, 241, 0.16)'
                                  : 'rgba(148, 163, 184, 0.16)',
                              color:
                                u.role === 'admin'
                                  ? 'var(--dn-primary-hover)'
                                  : 'var(--dn-text-muted)',
                            }}
                          >
                            {u.role === 'admin' ? 'Admin' : 'User'}
                          </span>
                        </div>
                        <div
                          className="text-truncate"
                          style={{ fontSize: '0.73rem', color: 'var(--dn-text-faint)' }}
                        >
                          {u.email} &middot;{' '}
                          {u.lastLoginAt
                            ? `Last login ${formatDateTime(u.lastLoginAt)}`
                            : 'Never signed in'}
                        </div>
                      </div>

                      {u.role !== 'admin' && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger rounded-2 p-1 flex-shrink-0"
                          onClick={() => setUserToRemove(u)}
                          title={`Remove ${u.email}`}
                          aria-label={`Remove user ${u.email}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Danger Zone */}
      <section
        className="dn-card p-4"
        style={{ borderColor: 'rgba(239, 68, 68, 0.35)' }}
      >
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div>
            <h3 className="h5 fw-bold dn-heading text-danger mb-1">
              Danger Zone
            </h3>
            <p className="small mb-0" style={{ color: 'var(--dn-text-muted)' }}>
              Permanently remove all {projectsCount} saved project{projectsCount === 1 ? '' : 's'} and custom categories{isSupabaseConfigured ? ' from your Supabase workspace' : ' from browser LocalStorage'}.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline-danger rounded-3 d-inline-flex align-items-center gap-2 px-3"
            onClick={() => setConfirmClearOpen(true)}
            disabled={projectsCount === 0 && customCategories.length === 0}
          >
            <Trash2 size={16} />
            <span>Clear All Project Data</span>
          </button>
        </div>
      </section>

      <div className="text-center small" style={{ color: 'var(--dn-text-faint)' }}>
        {APP_INFO.name} v{APP_INFO.version} &middot;{' '}
        {isSupabaseConfigured
          ? 'Cloud-synced Supabase Workspace'
          : 'Frontend-only LocalStorage Workspace'}
      </div>

      <ConfirmModal
        isOpen={confirmClearOpen}
        title="Clear All Project Data?"
        message={`This will permanently delete all ${projectsCount} stored project${
          projectsCount === 1 ? '' : 's'
        } and custom categories in your browser. Export a JSON backup first if you want to keep a copy.`}
        confirmLabel="Yes, Clear All Data"
        onConfirm={handleConfirmClear}
        onCancel={() => setConfirmClearOpen(false)}
      />

      <ConfirmModal
        isOpen={Boolean(userToRemove)}
        title="Remove User Account?"
        message={
          userToRemove
            ? `Remove "${userToRemove.name}" (${userToRemove.email}) from local browser accounts?`
            : ''
        }
        confirmLabel="Remove User"
        onConfirm={handleConfirmRemoveUser}
        onCancel={() => setUserToRemove(null)}
      />

      <ConfirmModal
        isOpen={Boolean(pendingReplaceImport)}
        title="Replace Existing Projects?"
        message={
          pendingReplaceImport
            ? `Replacing will overwrite your current ${projectsCount} project${
                projectsCount === 1 ? '' : 's'
              } with ${pendingReplaceImport.incomingCount} valid project${
                pendingReplaceImport.incomingCount === 1 ? '' : 's'
              } from "${pendingReplaceImport.fileName}"${
                pendingReplaceImport.skippedCount > 0
                  ? ` (${pendingReplaceImport.skippedCount} invalid record${
                      pendingReplaceImport.skippedCount === 1 ? '' : 's'
                    } will be skipped)`
                  : ''
              }. This cannot be undone.`
            : ''
        }
        confirmLabel="Yes, Replace All"
        variant="warning"
        onConfirm={handleConfirmReplaceImport}
        onCancel={() => setPendingReplaceImport(null)}
      />
    </div>
  );
}

export default memo(SettingsPage);

import { useEffect, useRef, useState } from 'react';
import {
  Cpu,
  FolderPlus,
  Heart,
  ImagePlus,
  ListChecks,
  Pencil,
  Pin,
  Plus,
  RotateCcw,
  Star,
  Tag,
  Upload,
  X,
} from 'lucide-react';
import { GithubIcon } from './BrandIcons';
import ProjectAppIcon from './ProjectAppIcon';
import { useFocusTrap } from '../hooks/useFocusTrap';
import {
  COLOR_LABELS,
  PROJECT_ICON_GRADIENTS,
  PROJECT_STATUSES,
} from '../utils/constants';
import { PROJECT_ICON_OPTIONS } from '../utils/iconCatalog';
import {
  parseSafeImageSource,
  sanitizeHighlights,
  sanitizeScreenshots,
  sanitizeTags,
  sanitizeTechnologies,
  validateImageFile,
  validateProjectForm,
} from '../utils/validation';

const CUSTOM_CATEGORY_VALUE = '__custom__';

const EMPTY_FORM = {
  name: '',
  description: '',
  url: '',
  repoUrl: '',
  category: 'Web Development',
  thumbnailUrl: '',
  logoUrl: '',
  iconKey: '',
  iconColor: '',
  screenshots: [],
  technologies: [],
  highlights: [],
  status: PROJECT_STATUSES.ACTIVE,
  featured: false,
  favorite: false,
  pinned: false,
  tags: [],
  notes: '',
  colorLabel: '',
};

export default function ProjectFormModal({
  isOpen,
  editingProject,
  existingProjects = [],
  availableCategories,
  onClose,
  onSave,
}) {
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [tagInput, setTagInput] = useState('');
  const [techInput, setTechInput] = useState('');
  const [highlightInput, setHighlightInput] = useState('');
  const [screenshotInput, setScreenshotInput] = useState('');
  const [screenshotError, setScreenshotError] = useState('');
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customCategoryInput, setCustomCategoryInput] = useState('');
  const [errors, setErrors] = useState({});
  const logoFileRef = useRef(null);
  const categoriesRef = useRef(availableCategories);
  categoriesRef.current = availableCategories;
  const modalRef = useRef(null);

  useFocusTrap(modalRef, isOpen, onClose);

  useEffect(() => {
    if (!isOpen) return;

    const cats = categoriesRef.current;
    if (editingProject) {
      const cat = editingProject.category || 'Web Development';
      const inList = cats.includes(cat);
      setFormData({
        name: editingProject.name || '',
        description: editingProject.description || '',
        url: editingProject.url || '',
        repoUrl: editingProject.repoUrl || '',
        category: inList ? cat : CUSTOM_CATEGORY_VALUE,
        thumbnailUrl: editingProject.thumbnailUrl || '',
        logoUrl: editingProject.logoUrl || '',
        iconKey: editingProject.iconKey || '',
        iconColor: editingProject.iconColor || '',
        screenshots: sanitizeScreenshots(editingProject.screenshots),
        technologies: sanitizeTechnologies(editingProject.technologies),
        highlights: sanitizeHighlights(editingProject.highlights),
        status: editingProject.status || PROJECT_STATUSES.ACTIVE,
        featured: Boolean(editingProject.featured),
        favorite: Boolean(editingProject.favorite),
        pinned: Boolean(editingProject.pinned),
        tags: sanitizeTags(editingProject.tags),
        notes: editingProject.notes || '',
        colorLabel: editingProject.colorLabel || '',
      });
      setIsCustomCategory(!inList);
      setCustomCategoryInput(inList ? '' : cat);
    } else {
      setFormData({
        ...EMPTY_FORM,
        category: cats[0] || 'Web Development',
      });
      setIsCustomCategory(false);
      setCustomCategoryInput('');
    }
    setTagInput('');
    setTechInput('');
    setHighlightInput('');
    setScreenshotInput('');
    setScreenshotError('');
    setErrors({});
  }, [isOpen, editingProject]);

  if (!isOpen) return null;

  const isEditing = Boolean(editingProject);

  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleCategorySelect = (value) => {
    if (value === CUSTOM_CATEGORY_VALUE) {
      setIsCustomCategory(true);
      handleFieldChange('category', CUSTOM_CATEGORY_VALUE);
    } else {
      setIsCustomCategory(false);
      setCustomCategoryInput('');
      handleFieldChange('category', value);
    }
  };

  const handleAddTag = () => {
    const trimmed = tagInput.trim().slice(0, 24);
    if (!trimmed) return;
    const nextTags = sanitizeTags([...formData.tags, trimmed]);
    handleFieldChange('tags', nextTags);
    setTagInput('');
  };

  const handleRemoveTag = (tagToRemove) => {
    handleFieldChange(
      'tags',
      formData.tags.filter((t) => t !== tagToRemove)
    );
  };

  const handleAddTech = () => {
    const trimmed = techInput.trim().slice(0, 32);
    if (!trimmed) return;
    handleFieldChange(
      'technologies',
      sanitizeTechnologies([...formData.technologies, trimmed])
    );
    setTechInput('');
  };

  const handleRemoveTech = (techToRemove) => {
    handleFieldChange(
      'technologies',
      formData.technologies.filter((t) => t !== techToRemove)
    );
  };

  const handleAddHighlight = () => {
    const trimmed = highlightInput.trim().slice(0, 160);
    if (!trimmed) return;
    handleFieldChange(
      'highlights',
      sanitizeHighlights([...formData.highlights, trimmed])
    );
    setHighlightInput('');
  };

  const handleRemoveHighlight = (indexToRemove) => {
    handleFieldChange(
      'highlights',
      formData.highlights.filter((_, i) => i !== indexToRemove)
    );
  };

  const handleAddScreenshotUrl = () => {
    setScreenshotError('');
    const trimmed = screenshotInput.trim();
    if (!trimmed) return;
    const safe = parseSafeImageSource(trimmed);
    if (!safe || trimmed.startsWith('data:')) {
      setScreenshotError(
        'Enter a valid screenshot URL starting with http:// or https://.'
      );
      return;
    }
    handleFieldChange(
      'screenshots',
      sanitizeScreenshots([...formData.screenshots, safe])
    );
    setScreenshotInput('');
  };

  const handleUploadScreenshot = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setScreenshotError('');
    if (!file) return;

    const check = validateImageFile(file);
    if (!check.ok) {
      setScreenshotError(check.error);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleFieldChange(
          'screenshots',
          sanitizeScreenshots([...formData.screenshots, reader.result])
        );
      }
    };
    reader.onerror = () => {
      setScreenshotError('Could not read screenshot image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveScreenshot = (idx) => {
    handleFieldChange(
      'screenshots',
      formData.screenshots.filter((_, i) => i !== idx)
    );
  };

  const handleUploadLogoFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const check = validateImageFile(file);
    if (!check.ok) {
      setErrors((prev) => ({ ...prev, logoUrl: check.error }));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleFieldChange('logoUrl', reader.result);
      }
    };
    reader.onerror = () => {
      setErrors((prev) => ({
        ...prev,
        logoUrl: 'Could not read the selected icon file.',
      }));
    };
    reader.readAsDataURL(file);
  };

  const hasUploadedLogoData =
    typeof formData.logoUrl === 'string' &&
    formData.logoUrl.trim().startsWith('data:');

  const previewCategory = isCustomCategory
    ? customCategoryInput.trim() || 'Other'
    : formData.category;

  const handleSubmit = (e) => {
    e.preventDefault();
    const rawCategory = isCustomCategory
      ? customCategoryInput.trim()
      : formData.category;

    const canonicalMatch = availableCategories.find(
      (c) => c.toLowerCase() === rawCategory.toLowerCase()
    );
    const resolvedCategory = canonicalMatch || rawCategory;

    const pendingTags = tagInput.trim()
      ? sanitizeTags([...formData.tags, tagInput.trim()])
      : formData.tags;
    const pendingTechs = techInput.trim()
      ? sanitizeTechnologies([...formData.technologies, techInput.trim()])
      : formData.technologies;
    const pendingHighlights = highlightInput.trim()
      ? sanitizeHighlights([...formData.highlights, highlightInput.trim()])
      : formData.highlights;

    const payload = {
      ...formData,
      tags: pendingTags,
      technologies: pendingTechs,
      highlights: pendingHighlights,
      category: resolvedCategory,
    };

    const validationErrors = validateProjectForm(
      payload,
      existingProjects,
      editingProject?.id || null
    );
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    onSave(payload, editingProject?.id || null);
  };

  return (
    <div
      className="dn-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-form-modal-title"
      onClick={onClose}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="dn-modal-card p-4"
        style={{ maxWidth: 660 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="d-flex align-items-center justify-content-between pb-3 mb-3"
          style={{ borderBottom: '1px solid var(--dn-border)' }}
        >
          <div className="d-flex align-items-center gap-2">
            <div
              className="dn-stat-icon"
              style={{
                width: 38,
                height: 38,
                background: 'var(--dn-gradient)',
              }}
            >
              {isEditing ? <Pencil size={18} /> : <FolderPlus size={18} />}
            </div>
            <div>
              <h2
                id="project-form-modal-title"
                className="h5 fw-bold dn-heading mb-0"
              >
                {isEditing ? 'Edit Project' : 'Add New Project'}
              </h2>
              <div style={{ fontSize: '0.78rem', color: 'var(--dn-text-muted)' }}>
                {isEditing
                  ? 'Update project details, tags, notes, and live URL'
                  : 'Register a project link in your DevNest workspace'}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-sm dn-btn-surface p-1"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="row g-3">
            {/* Project Name */}
            <div className="col-12">
              <label htmlFor="proj-name" className="form-label small fw-semibold">
                Project Name <span className="text-danger">*</span>
              </label>
              <input
                id="proj-name"
                type="text"
                className={`form-control dn-input ${
                  errors.name ? 'is-invalid' : ''
                }`}
                placeholder="e.g., PingUp, DevForge AI"
                value={formData.name}
                onChange={(e) => handleFieldChange('name', e.target.value)}
                maxLength={80}
                required
              />
              {errors.name && (
                <div className="invalid-feedback">{errors.name}</div>
              )}
            </div>

            {/* Project URL (Live Demo) & GitHub Repo URL */}
            <div className="col-12 col-md-6">
              <label htmlFor="proj-url" className="form-label small fw-semibold">
                Live Demo / Project URL <span className="text-danger">*</span>
              </label>
              <input
                id="proj-url"
                type="url"
                className={`form-control dn-input dn-mono ${
                  errors.url ? 'is-invalid' : ''
                }`}
                placeholder="https://my-project.vercel.app"
                value={formData.url}
                onChange={(e) => handleFieldChange('url', e.target.value)}
                required
              />
              {errors.url ? (
                <div className="invalid-feedback">{errors.url}</div>
              ) : (
                <div className="form-text" style={{ color: 'var(--dn-text-faint)' }}>
                  Valid http:// or https:// link.
                </div>
              )}
            </div>

            <div className="col-12 col-md-6">
              <label htmlFor="proj-repo" className="form-label small fw-semibold">
                <GithubIcon size={13} className="me-1" />
                GitHub Repository URL <span className="fw-normal opacity-75">(optional)</span>
              </label>
              <input
                id="proj-repo"
                type="url"
                className={`form-control dn-input dn-mono ${
                  errors.repoUrl ? 'is-invalid' : ''
                }`}
                placeholder="https://github.com/user/repo"
                value={formData.repoUrl}
                onChange={(e) => handleFieldChange('repoUrl', e.target.value)}
              />
              {errors.repoUrl && (
                <div className="invalid-feedback">{errors.repoUrl}</div>
              )}
            </div>

            {/* Description */}
            <div className="col-12">
              <label
                htmlFor="proj-desc"
                className="form-label small fw-semibold"
              >
                Project Description
              </label>
              <textarea
                id="proj-desc"
                rows={2}
                className={`form-control dn-input ${
                  errors.description ? 'is-invalid' : ''
                }`}
                placeholder="Brief summary of what this project does..."
                value={formData.description}
                onChange={(e) =>
                  handleFieldChange('description', e.target.value)
                }
                maxLength={300}
              />
              {errors.description && (
                <div className="invalid-feedback">{errors.description}</div>
              )}
            </div>

            {/* Category & Status */}
            <div className="col-12 col-md-6">
              <label
                htmlFor="proj-category"
                className="form-label small fw-semibold"
              >
                Project Category
              </label>
              <select
                id="proj-category"
                className={`form-select dn-input ${
                  errors.category && !isCustomCategory ? 'is-invalid' : ''
                }`}
                value={
                  isCustomCategory ? CUSTOM_CATEGORY_VALUE : formData.category
                }
                onChange={(e) => handleCategorySelect(e.target.value)}
              >
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                <option value={CUSTOM_CATEGORY_VALUE}>
                  + Add Custom Category...
                </option>
              </select>
              {isCustomCategory && (
                <div className="mt-2">
                  <input
                    type="text"
                    className={`form-control dn-input form-control-sm ${
                      errors.category ? 'is-invalid' : ''
                    }`}
                    placeholder="Enter custom category name"
                    value={customCategoryInput}
                    onChange={(e) => {
                      setCustomCategoryInput(e.target.value);
                      if (errors.category) {
                        setErrors((prev) => {
                          const next = { ...prev };
                          delete next.category;
                          return next;
                        });
                      }
                    }}
                    maxLength={40}
                  />
                  {errors.category && (
                    <div className="invalid-feedback">{errors.category}</div>
                  )}
                </div>
              )}
            </div>

            <div className="col-12 col-md-6">
              <label
                htmlFor="proj-status"
                className="form-label small fw-semibold"
              >
                Project Status
              </label>
              <select
                id="proj-status"
                className="form-select dn-input"
                value={formData.status}
                onChange={(e) => handleFieldChange('status', e.target.value)}
              >
                {Object.values(PROJECT_STATUSES).map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {/* Project Tags */}
            <div className="col-12">
              <label htmlFor="proj-tag-input" className="form-label small fw-semibold">
                Project Tags <span className="fw-normal opacity-75">(up to 12)</span>
              </label>
              <div className="input-group">
                <span
                  className="input-group-text dn-input border-end-0"
                  style={{ color: 'var(--dn-text-faint)' }}
                >
                  <Tag size={15} />
                </span>
                <input
                  id="proj-tag-input"
                  type="text"
                  className="form-control dn-input border-start-0"
                  placeholder="Type a tag and press Enter (e.g., SaaS, API, v2)"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  maxLength={24}
                  disabled={formData.tags.length >= 12}
                />
                <button
                  type="button"
                  className="btn dn-btn-surface"
                  onClick={handleAddTag}
                  disabled={!tagInput.trim() || formData.tags.length >= 12}
                >
                  Add
                </button>
              </div>
              {formData.tags.length > 0 && (
                <div className="d-flex flex-wrap gap-1 mt-2">
                  {formData.tags.map((tag) => (
                    <span
                      key={tag}
                      className="badge rounded-pill d-inline-flex align-items-center gap-1 px-2 py-1"
                      style={{
                        backgroundColor: 'rgba(99, 102, 241, 0.14)',
                        color: 'var(--dn-primary-hover)',
                      }}
                    >
                      <span>#{tag}</span>
                      <button
                        type="button"
                        className="btn btn-link btn-sm p-0 text-reset lh-1"
                        onClick={() => handleRemoveTag(tag)}
                        aria-label={`Remove tag ${tag}`}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Color Label */}
            <div className="col-12">
              <div className="form-label small fw-semibold">Color Label</div>
              <div className="d-flex flex-wrap gap-2">
                {COLOR_LABELS.map((color) => {
                  const selected = formData.colorLabel === color.value;
                  return (
                    <button
                      key={color.label}
                      type="button"
                      onClick={() =>
                        handleFieldChange('colorLabel', color.value)
                      }
                      className="btn btn-sm dn-btn-surface d-inline-flex align-items-center gap-2 px-3 py-1"
                      style={{
                        borderColor: selected
                          ? 'var(--dn-primary)'
                          : 'var(--dn-border)',
                        backgroundColor: selected
                          ? 'rgba(99, 102, 241, 0.14)'
                          : 'var(--dn-surface-subtle)',
                      }}
                    >
                      <span
                        style={{
                          width: 12,
                          height: 12,
                          borderRadius: '50%',
                          backgroundColor:
                            color.value ? color.hex : 'var(--dn-text-faint)',
                          opacity: color.value ? 1 : 0.35,
                        }}
                      />
                      <span className="small">{color.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Project App Icon Studio */}
            <div className="col-12">
              <div
                className="rounded-4 p-3"
                style={{
                  backgroundColor: 'var(--dn-surface-subtle)',
                  border: '1px solid var(--dn-border)',
                }}
              >
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                  <div>
                    <div className="form-label small fw-semibold mb-0">
                      Project App Icon
                    </div>
                    <div
                      style={{ fontSize: '0.75rem', color: 'var(--dn-text-muted)' }}
                    >
                      Pick a built-in icon &amp; color, upload PNG/JPG/WebP/GIF, or paste an image URL.
                    </div>
                  </div>
                  {(formData.logoUrl || formData.iconKey || formData.iconColor) && (
                    <button
                      type="button"
                      className="btn btn-sm dn-btn-surface d-inline-flex align-items-center gap-1 px-2 py-1"
                      onClick={() => {
                        handleFieldChange('logoUrl', '');
                        handleFieldChange('iconKey', '');
                        handleFieldChange('iconColor', '');
                      }}
                    >
                      <RotateCcw size={12} />
                      <span className="small">Reset</span>
                    </button>
                  )}
                </div>

                <div className="d-flex flex-column flex-sm-row align-items-start gap-3">
                  {/* Live App Icon Preview */}
                  <div className="d-flex flex-column align-items-center gap-2 flex-shrink-0 mx-auto mx-sm-0">
                    <ProjectAppIcon
                      name={formData.name || 'DevNest App'}
                      category={previewCategory}
                      logoUrl={formData.logoUrl}
                      iconKey={formData.iconKey}
                      iconColor={formData.iconColor}
                      size={74}
                      radius={20}
                    />
                    <span
                      style={{ fontSize: '0.7rem', color: 'var(--dn-text-faint)' }}
                    >
                      Live Preview
                    </span>
                  </div>

                  {/* Upload / URL + Presets */}
                  <div className="flex-grow-1 w-100 d-flex flex-column gap-3">
                    {/* Custom Image Upload or URL */}
                    <div className="d-flex flex-wrap gap-2 align-items-start">
                      <input
                        ref={logoFileRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        className="d-none"
                        onChange={handleUploadLogoFile}
                        aria-label="Upload project app icon image"
                      />
                      <button
                        type="button"
                        className="btn btn-sm dn-btn-surface d-inline-flex align-items-center gap-1 px-3 py-2"
                        onClick={() => logoFileRef.current?.click()}
                      >
                        <Upload size={14} />
                        <span>Upload Icon</span>
                      </button>

                      {hasUploadedLogoData ? (
                        <div
                          className="d-inline-flex align-items-center gap-2 px-3 py-2 rounded-3 small flex-grow-1"
                          style={{
                            backgroundColor: 'var(--dn-surface)',
                            border: '1px solid var(--dn-border)',
                            color: 'var(--dn-text)',
                          }}
                        >
                          <span className="text-truncate flex-grow-1">
                            Custom image uploaded
                          </span>
                          <button
                            type="button"
                            className="btn btn-link btn-sm p-0 text-danger text-decoration-none"
                            onClick={() => handleFieldChange('logoUrl', '')}
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <div className="flex-grow-1 w-100" style={{ minWidth: 0, flexBasis: 190 }}>
                          <input
                            id="proj-logo"
                            type="url"
                            className={`form-control form-control-sm dn-input ${
                              errors.logoUrl ? 'is-invalid' : ''
                            }`}
                            placeholder="Or paste icon URL (https://example.com/icon.png)"
                            value={formData.logoUrl}
                            onChange={(e) =>
                              handleFieldChange('logoUrl', e.target.value)
                            }
                            aria-label="Project icon image URL"
                          />
                          {errors.logoUrl && (
                            <div className="invalid-feedback d-block">
                              {errors.logoUrl}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {hasUploadedLogoData && errors.logoUrl && (
                      <div className="small text-danger">{errors.logoUrl}</div>
                    )}

                    {/* Icon Glyph Picker */}
                    <div>
                      <div
                        className="mb-1 fw-semibold"
                        style={{ fontSize: '0.73rem', color: 'var(--dn-text-faint)' }}
                      >
                        Preset App Icons
                      </div>
                      <div className="d-flex flex-wrap gap-1">
                        {PROJECT_ICON_OPTIONS.map((opt) => {
                          const IconComp = opt.Component;
                          const isSelected =
                            !formData.logoUrl && formData.iconKey === opt.key;
                          return (
                            <button
                              key={opt.key || 'auto'}
                              type="button"
                              className="btn btn-sm dn-btn-surface d-inline-flex align-items-center justify-content-center p-0"
                              style={{
                                width: 34,
                                height: 34,
                                borderRadius: 10,
                                borderColor: isSelected
                                  ? 'var(--dn-primary)'
                                  : 'var(--dn-border)',
                                backgroundColor: isSelected
                                  ? 'rgba(99, 102, 241, 0.2)'
                                  : 'var(--dn-surface)',
                                color: isSelected
                                  ? 'var(--dn-primary-hover)'
                                  : 'var(--dn-text-muted)',
                              }}
                              title={opt.label}
                              aria-label={`Select ${opt.label} icon`}
                              aria-pressed={isSelected}
                              onClick={() => {
                                handleFieldChange('iconKey', opt.key);
                                if (formData.logoUrl) {
                                  handleFieldChange('logoUrl', '');
                                }
                              }}
                            >
                              <IconComp size={15} aria-hidden="true" />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Icon Background Gradient Picker */}
                    <div>
                      <div
                        className="mb-1 fw-semibold"
                        style={{ fontSize: '0.73rem', color: 'var(--dn-text-faint)' }}
                      >
                        Icon Background
                      </div>
                      <div className="d-flex flex-wrap gap-2">
                        {PROJECT_ICON_GRADIENTS.map((grad) => {
                          const isSelected = formData.iconColor === grad.value;
                          return (
                            <button
                              key={grad.value || 'auto'}
                              type="button"
                              onClick={() =>
                                handleFieldChange('iconColor', grad.value)
                              }
                              className="btn btn-sm dn-btn-surface d-inline-flex align-items-center gap-1 px-2 py-1"
                              style={{
                                borderRadius: 999,
                                fontSize: '0.72rem',
                                borderColor: isSelected
                                  ? 'var(--dn-primary)'
                                  : 'var(--dn-border)',
                                backgroundColor: isSelected
                                  ? 'rgba(99, 102, 241, 0.16)'
                                  : 'var(--dn-surface)',
                              }}
                              aria-pressed={isSelected}
                            >
                              <span
                                style={{
                                  width: 11,
                                  height: 11,
                                  borderRadius: '50%',
                                  background:
                                    grad.gradient || 'var(--dn-gradient)',
                                  opacity: grad.value ? 1 : 0.7,
                                }}
                              />
                              <span>{grad.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Optional Cover Thumbnail URL */}
            <div className="col-12">
              <label
                htmlFor="proj-thumb"
                className="form-label small fw-semibold"
              >
                Cover Thumbnail URL <span className="fw-normal opacity-75">(optional — used in Card/Details views)</span>
              </label>
              <input
                id="proj-thumb"
                type="url"
                className={`form-control dn-input ${
                  errors.thumbnailUrl ? 'is-invalid' : ''
                }`}
                placeholder="https://example.com/cover.png"
                value={formData.thumbnailUrl}
                onChange={(e) =>
                  handleFieldChange('thumbnailUrl', e.target.value)
                }
              />
              {errors.thumbnailUrl && (
                <div className="invalid-feedback">{errors.thumbnailUrl}</div>
              )}
            </div>

            {/* Technologies Used */}
            <div className="col-12">
              <label htmlFor="proj-tech-input" className="form-label small fw-semibold">
                <Cpu size={13} className="me-1" />
                Technologies Used <span className="fw-normal opacity-75">(up to 15)</span>
              </label>
              <div className="input-group">
                <input
                  id="proj-tech-input"
                  type="text"
                  className="form-control dn-input"
                  placeholder="e.g., React, Bootstrap 5, Django, PostgreSQL"
                  value={techInput}
                  onChange={(e) => setTechInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      handleAddTech();
                    }
                  }}
                  maxLength={32}
                  disabled={formData.technologies.length >= 15}
                />
                <button
                  type="button"
                  className="btn dn-btn-surface"
                  onClick={handleAddTech}
                  disabled={!techInput.trim() || formData.technologies.length >= 15}
                >
                  Add
                </button>
              </div>
              {formData.technologies.length > 0 && (
                <div className="d-flex flex-wrap gap-1 mt-2">
                  {formData.technologies.map((tech) => (
                    <span
                      key={tech}
                      className="badge rounded-pill d-inline-flex align-items-center gap-1 px-2 py-1"
                      style={{
                        backgroundColor: 'rgba(6, 182, 212, 0.14)',
                        color: 'var(--dn-cyan)',
                      }}
                    >
                      <span>{tech}</span>
                      <button
                        type="button"
                        className="btn btn-link btn-sm p-0 text-reset lh-1"
                        onClick={() => handleRemoveTech(tech)}
                        aria-label={`Remove technology ${tech}`}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Project Highlights */}
            <div className="col-12">
              <label htmlFor="proj-highlight-input" className="form-label small fw-semibold">
                <ListChecks size={13} className="me-1" />
                Project Highlights <span className="fw-normal opacity-75">(up to 8)</span>
              </label>
              <div className="input-group">
                <input
                  id="proj-highlight-input"
                  type="text"
                  className="form-control dn-input"
                  placeholder="Add a key feature or highlight you built..."
                  value={highlightInput}
                  onChange={(e) => setHighlightInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddHighlight();
                    }
                  }}
                  maxLength={160}
                  disabled={formData.highlights.length >= 8}
                />
                <button
                  type="button"
                  className="btn dn-btn-surface"
                  onClick={handleAddHighlight}
                  disabled={!highlightInput.trim() || formData.highlights.length >= 8}
                >
                  Add
                </button>
              </div>
              {formData.highlights.length > 0 && (
                <ul className="list-unstyled d-flex flex-column gap-1 mt-2 mb-0">
                  {formData.highlights.map((hl, idx) => (
                    <li
                      key={`${hl}-${idx}`}
                      className="d-flex align-items-center justify-content-between gap-2 px-2 py-1 rounded-3 small"
                      style={{
                        backgroundColor: 'var(--dn-surface-subtle)',
                        border: '1px solid var(--dn-border)',
                      }}
                    >
                      <span className="text-truncate">&bull; {hl}</span>
                      <button
                        type="button"
                        className="btn btn-link btn-sm p-0 text-danger lh-1 flex-shrink-0"
                        onClick={() => handleRemoveHighlight(idx)}
                        aria-label="Remove highlight"
                      >
                        <X size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Project Screenshots */}
            <div className="col-12">
              <label htmlFor="proj-screenshot-input" className="form-label small fw-semibold">
                <ImagePlus size={13} className="me-1" />
                Project Screenshots <span className="fw-normal opacity-75">(up to 6 URLs or uploads)</span>
              </label>
              <div className="input-group">
                <input
                  id="proj-screenshot-input"
                  type="url"
                  className="form-control dn-input"
                  placeholder="https://example.com/screenshot.png"
                  value={screenshotInput}
                  onChange={(e) => {
                    setScreenshotInput(e.target.value);
                    if (screenshotError) setScreenshotError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddScreenshotUrl();
                    }
                  }}
                  disabled={formData.screenshots.length >= 6}
                />
                <button
                  type="button"
                  className="btn dn-btn-surface"
                  onClick={handleAddScreenshotUrl}
                  disabled={!screenshotInput.trim() || formData.screenshots.length >= 6}
                >
                  Add URL
                </button>
                <label
                  className={`btn dn-btn-surface mb-0 cursor-pointer ${
                    formData.screenshots.length >= 6 ? 'disabled' : ''
                  }`}
                >
                  Upload
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="d-none"
                    onChange={handleUploadScreenshot}
                    disabled={formData.screenshots.length >= 6}
                  />
                </label>
              </div>
              {screenshotError && (
                <div className="text-danger small mt-1">{screenshotError}</div>
              )}
              {formData.screenshots.length > 0 && (
                <div className="d-flex flex-wrap gap-2 mt-2">
                  {formData.screenshots.map((shot, idx) => (
                    <div
                      key={`${shot.slice(0, 32)}-${idx}`}
                      className="position-relative rounded-3 overflow-hidden"
                      style={{
                        width: 92,
                        height: 58,
                        border: '1px solid var(--dn-border)',
                      }}
                    >
                      <img
                        src={shot}
                        alt={`Screenshot ${idx + 1}`}
                        className="w-100 h-100 object-fit-cover"
                      />
                      <button
                        type="button"
                        className="btn btn-sm btn-dark position-absolute top-0 end-0 p-0 lh-1 m-1 rounded-circle"
                        style={{ width: 18, height: 18 }}
                        onClick={() => handleRemoveScreenshot(idx)}
                        aria-label={`Remove screenshot ${idx + 1}`}
                      >
                        <X size={11} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Project Notes */}
            <div className="col-12">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <label htmlFor="proj-notes" className="form-label small fw-semibold mb-0">
                  Project Notes <span className="fw-normal opacity-75">(optional)</span>
                </label>
                <span style={{ fontSize: '0.72rem', color: 'var(--dn-text-faint)' }}>
                  {formData.notes.length}/2000
                </span>
              </div>
              <textarea
                id="proj-notes"
                rows={3}
                className={`form-control dn-input ${
                  errors.notes ? 'is-invalid' : ''
                }`}
                placeholder="Deployment instructions, repo links, env notes, TODOs..."
                value={formData.notes}
                onChange={(e) => handleFieldChange('notes', e.target.value)}
                maxLength={2000}
              />
              {errors.notes && (
                <div className="invalid-feedback">{errors.notes}</div>
              )}
            </div>

            {/* Quick Organization Flags: Featured / Favorite / Pinned */}
            <div className="col-12">
              <div className="row g-2">
                <div className="col-12 col-sm-4">
                  <label
                    htmlFor="proj-featured"
                    className="d-flex align-items-center justify-content-between p-2 px-3 rounded-3 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--dn-surface-subtle)',
                      border: '1px solid var(--dn-border)',
                    }}
                  >
                    <span className="d-inline-flex align-items-center gap-2 small fw-semibold">
                      <Star
                        size={15}
                        style={{
                          color: formData.featured
                            ? '#fbbf24'
                            : 'var(--dn-text-faint)',
                        }}
                        fill={formData.featured ? '#fbbf24' : 'none'}
                      />
                      <span>Featured</span>
                    </span>
                    <input
                      id="proj-featured"
                      className="form-check-input m-0"
                      type="checkbox"
                      checked={formData.featured}
                      onChange={(e) =>
                        handleFieldChange('featured', e.target.checked)
                      }
                    />
                  </label>
                </div>

                <div className="col-12 col-sm-4">
                  <label
                    htmlFor="proj-favorite"
                    className="d-flex align-items-center justify-content-between p-2 px-3 rounded-3 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--dn-surface-subtle)',
                      border: '1px solid var(--dn-border)',
                    }}
                  >
                    <span className="d-inline-flex align-items-center gap-2 small fw-semibold">
                      <Heart
                        size={15}
                        style={{
                          color: formData.favorite
                            ? '#f43f5e'
                            : 'var(--dn-text-faint)',
                        }}
                        fill={formData.favorite ? '#f43f5e' : 'none'}
                      />
                      <span>Favorite</span>
                    </span>
                    <input
                      id="proj-favorite"
                      className="form-check-input m-0"
                      type="checkbox"
                      checked={formData.favorite}
                      onChange={(e) =>
                        handleFieldChange('favorite', e.target.checked)
                      }
                    />
                  </label>
                </div>

                <div className="col-12 col-sm-4">
                  <label
                    htmlFor="proj-pinned"
                    className="d-flex align-items-center justify-content-between p-2 px-3 rounded-3 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--dn-surface-subtle)',
                      border: '1px solid var(--dn-border)',
                    }}
                  >
                    <span className="d-inline-flex align-items-center gap-2 small fw-semibold">
                      <Pin
                        size={15}
                        style={{
                          color: formData.pinned
                            ? 'var(--dn-cyan)'
                            : 'var(--dn-text-faint)',
                        }}
                      />
                      <span>Pin Top</span>
                    </span>
                    <input
                      id="proj-pinned"
                      className="form-check-input m-0"
                      type="checkbox"
                      checked={formData.pinned}
                      onChange={(e) =>
                        handleFieldChange('pinned', e.target.checked)
                      }
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div
            className="d-flex justify-content-end gap-2 mt-4 pt-3"
            style={{ borderTop: '1px solid var(--dn-border)' }}
          >
            <button
              type="button"
              className="btn dn-btn-surface px-4"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn dn-btn-gradient px-4 d-inline-flex align-items-center gap-2"
            >
              {isEditing ? <Pencil size={16} /> : <Plus size={16} />}
              <span>{isEditing ? 'Save Changes' : 'Create Project'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

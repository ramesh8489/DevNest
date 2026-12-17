import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Globe,
  ImagePlus,
  MapPin,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { GithubIcon, LinkedinIcon } from './BrandIcons';
import { createEmptyProfile } from '../utils/constants';
import {
  sanitizeStringList,
  validateImageFile,
  validateProfileForm,
} from '../utils/validation';

export default function ProfileFormModal({
  isOpen,
  profile,
  onClose,
  onSave,
  onReset,
}) {
  const [formData, setFormData] = useState(createEmptyProfile);
  const [skillInput, setSkillInput] = useState('');
  const [errors, setErrors] = useState({});
  const [uploadError, setUploadError] = useState('');
  const modalRef = useRef(null);

  useFocusTrap(modalRef, isOpen, onClose);

  useEffect(() => {
    if (!isOpen) return;
    setFormData({
      ...createEmptyProfile(),
      ...profile,
      skills: Array.isArray(profile?.skills) ? [...profile.skills] : [],
    });
    setSkillInput('');
    setErrors({});
    setUploadError('');
  }, [isOpen, profile]);

  if (!isOpen) return null;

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

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setUploadError('');
    if (!file) return;

    const check = validateImageFile(file);
    if (!check.ok) {
      setUploadError(check.error);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleFieldChange('avatarDataUrl', reader.result);
      }
    };
    reader.onerror = () => {
      setUploadError('Could not read the selected image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleAddSkill = () => {
    const trimmed = skillInput.trim().slice(0, 32);
    if (!trimmed) return;
    handleFieldChange(
      'skills',
      sanitizeStringList([...formData.skills, trimmed], 30, 32)
    );
    setSkillInput('');
  };

  const handleRemoveSkill = (skillToRemove) => {
    handleFieldChange(
      'skills',
      formData.skills.filter((s) => s !== skillToRemove)
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const pendingSkills = skillInput.trim()
      ? sanitizeStringList([...formData.skills, skillInput.trim()], 30, 32)
      : formData.skills;

    const payload = {
      ...formData,
      skills: pendingSkills,
    };

    const validationErrors = validateProfileForm(payload);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    onSave(payload);
  };

  return (
    <div
      className="dn-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onClick={onClose}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="dn-modal-card p-4"
        style={{ maxWidth: 680 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="d-flex align-items-center justify-content-between pb-3 mb-3"
          style={{ borderBottom: '1px solid var(--dn-border)' }}
        >
          <div className="d-flex align-items-center gap-2">
            <div
              className="dn-stat-icon"
              style={{ width: 38, height: 38, background: 'var(--dn-gradient)' }}
            >
              <User size={18} />
            </div>
            <div>
              <h2 id="profile-modal-title" className="h5 fw-bold dn-heading mb-0">
                Developer Portfolio Profile
              </h2>
              <div style={{ fontSize: '0.78rem', color: 'var(--dn-text-muted)' }}>
                Stored locally in your browser. Enter only the details you want to showcase.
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
            {/* Avatar Upload */}
            <div className="col-12">
              <div
                className="p-3 rounded-4 d-flex flex-wrap align-items-center gap-3"
                style={{
                  backgroundColor: 'var(--dn-surface-subtle)',
                  border: '1px solid var(--dn-border)',
                }}
              >
                <div
                  className="d-flex align-items-center justify-content-center flex-shrink-0 overflow-hidden"
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: '50%',
                    background: 'var(--dn-gradient)',
                    color: '#ffffff',
                    border: '2px solid var(--dn-border-strong)',
                  }}
                >
                  {formData.avatarDataUrl ? (
                    <img
                      src={formData.avatarDataUrl}
                      alt="Profile avatar preview"
                      className="w-100 h-100 object-fit-cover"
                    />
                  ) : (
                    <User size={28} />
                  )}
                </div>

                <div className="flex-grow-1 min-w-0">
                  <div className="small fw-semibold mb-1">Profile Photo</div>
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    <label className="btn btn-sm dn-btn-surface d-inline-flex align-items-center gap-1 cursor-pointer mb-0">
                      <ImagePlus size={14} />
                      <span>Upload Image</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        className="d-none"
                        onChange={handleAvatarUpload}
                      />
                    </label>
                    {formData.avatarDataUrl && (
                      <button
                        type="button"
                        className="btn btn-sm dn-btn-surface text-danger d-inline-flex align-items-center gap-1"
                        onClick={() => handleFieldChange('avatarDataUrl', '')}
                      >
                        <Trash2 size={13} />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                  <div
                    className="mt-1"
                    style={{ fontSize: '0.73rem', color: 'var(--dn-text-faint)' }}
                  >
                    PNG, JPG, WebP, or GIF up to 1.5 MB.
                  </div>
                  {(uploadError || errors.avatarDataUrl) && (
                    <div className="text-danger small mt-1">
                      {uploadError || errors.avatarDataUrl}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Name & Location */}
            <div className="col-12 col-md-7">
              <label htmlFor="prof-name" className="form-label small fw-semibold">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                className={`form-control dn-input ${
                  errors.fullName ? 'is-invalid' : ''
                }`}
                placeholder="Enter your name"
                value={formData.fullName}
                onChange={(e) => handleFieldChange('fullName', e.target.value)}
                maxLength={80}
              />
              {errors.fullName && (
                <div className="invalid-feedback">{errors.fullName}</div>
              )}
            </div>

            <div className="col-12 col-md-5">
              <label
                htmlFor="prof-location"
                className="form-label small fw-semibold"
              >
                <MapPin size={13} className="me-1" />
                Location
              </label>
              <input
                id="prof-location"
                type="text"
                className={`form-control dn-input ${
                  errors.location ? 'is-invalid' : ''
                }`}
                placeholder="City, Country"
                value={formData.location}
                onChange={(e) => handleFieldChange('location', e.target.value)}
                maxLength={80}
              />
              {errors.location && (
                <div className="invalid-feedback">{errors.location}</div>
              )}
            </div>

            {/* Headline */}
            <div className="col-12">
              <label
                htmlFor="prof-headline"
                className="form-label small fw-semibold"
              >
                Professional Title / Headline
              </label>
              <input
                id="prof-headline"
                type="text"
                className={`form-control dn-input ${
                  errors.headline ? 'is-invalid' : ''
                }`}
                placeholder="e.g., Full Stack React & Python Developer"
                value={formData.headline}
                onChange={(e) => handleFieldChange('headline', e.target.value)}
                maxLength={120}
              />
              {errors.headline && (
                <div className="invalid-feedback">{errors.headline}</div>
              )}
            </div>

            {/* Bio / Intro */}
            <div className="col-12">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <label htmlFor="prof-bio" className="form-label small fw-semibold mb-0">
                  Developer Introduction
                </label>
                <span style={{ fontSize: '0.72rem', color: 'var(--dn-text-faint)' }}>
                  {formData.bio.length}/1000
                </span>
              </div>
              <textarea
                id="prof-bio"
                rows={3}
                className={`form-control dn-input ${
                  errors.bio ? 'is-invalid' : ''
                }`}
                placeholder="Write a brief introduction about your development focus and interests..."
                value={formData.bio}
                onChange={(e) => handleFieldChange('bio', e.target.value)}
                maxLength={1000}
              />
              {errors.bio && <div className="invalid-feedback">{errors.bio}</div>}
            </div>

            {/* Social Links */}
            <div className="col-12 col-md-4">
              <label htmlFor="prof-github" className="form-label small fw-semibold">
                <GithubIcon size={13} className="me-1" />
                GitHub URL
              </label>
              <input
                id="prof-github"
                type="url"
                className={`form-control dn-input ${
                  errors.githubUrl ? 'is-invalid' : ''
                }`}
                placeholder="https://github.com/username"
                value={formData.githubUrl}
                onChange={(e) => handleFieldChange('githubUrl', e.target.value)}
              />
              {errors.githubUrl && (
                <div className="invalid-feedback">{errors.githubUrl}</div>
              )}
            </div>

            <div className="col-12 col-md-4">
              <label
                htmlFor="prof-linkedin"
                className="form-label small fw-semibold"
              >
                <LinkedinIcon size={13} className="me-1" />
                LinkedIn URL
              </label>
              <input
                id="prof-linkedin"
                type="url"
                className={`form-control dn-input ${
                  errors.linkedinUrl ? 'is-invalid' : ''
                }`}
                placeholder="https://linkedin.com/in/username"
                value={formData.linkedinUrl}
                onChange={(e) =>
                  handleFieldChange('linkedinUrl', e.target.value)
                }
              />
              {errors.linkedinUrl && (
                <div className="invalid-feedback">{errors.linkedinUrl}</div>
              )}
            </div>

            <div className="col-12 col-md-4">
              <label htmlFor="prof-site" className="form-label small fw-semibold">
                <Globe size={13} className="me-1" />
                Website URL
              </label>
              <input
                id="prof-site"
                type="url"
                className={`form-control dn-input ${
                  errors.websiteUrl ? 'is-invalid' : ''
                }`}
                placeholder="https://your-site.com"
                value={formData.websiteUrl}
                onChange={(e) =>
                  handleFieldChange('websiteUrl', e.target.value)
                }
              />
              {errors.websiteUrl && (
                <div className="invalid-feedback">{errors.websiteUrl}</div>
              )}
            </div>

            {/* Skills */}
            <div className="col-12">
              <label
                htmlFor="prof-skill-input"
                className="form-label small fw-semibold"
              >
                <Sparkles size={13} className="me-1" />
                Skills <span className="fw-normal opacity-75">(up to 30)</span>
              </label>
              <div className="input-group">
                <input
                  id="prof-skill-input"
                  type="text"
                  className="form-control dn-input"
                  placeholder="Type a skill and press Enter (e.g., React, Django, Docker)"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      handleAddSkill();
                    }
                  }}
                  maxLength={32}
                  disabled={formData.skills.length >= 30}
                />
                <button
                  type="button"
                  className="btn dn-btn-surface"
                  onClick={handleAddSkill}
                  disabled={!skillInput.trim() || formData.skills.length >= 30}
                >
                  Add
                </button>
              </div>
              {formData.skills.length > 0 && (
                <div className="d-flex flex-wrap gap-1 mt-2">
                  {formData.skills.map((skill) => (
                    <span
                      key={skill}
                      className="badge rounded-pill d-inline-flex align-items-center gap-1 px-2 py-1"
                      style={{
                        backgroundColor: 'rgba(99, 102, 241, 0.14)',
                        color: 'var(--dn-primary-hover)',
                      }}
                    >
                      <span>{skill}</span>
                      <button
                        type="button"
                        className="btn btn-link btn-sm p-0 text-reset lh-1"
                        onClick={() => handleRemoveSkill(skill)}
                        aria-label={`Remove skill ${skill}`}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div
            className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-4 pt-3"
            style={{ borderTop: '1px solid var(--dn-border)' }}
          >
            <button
              type="button"
              className="btn btn-sm dn-btn-surface text-danger"
              onClick={() => {
                onReset();
                onClose();
              }}
            >
              Clear Profile
            </button>

            <div className="d-flex gap-2">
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
                <Check size={16} />
                <span>Save Profile</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

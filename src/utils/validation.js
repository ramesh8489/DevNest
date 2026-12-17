import {
  COLOR_LABELS,
  PROJECT_ICON_GRADIENTS,
  PROJECT_ICON_KEYS,
  PROJECT_STATUSES,
} from './constants.js';

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);
const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]/;
const FORBIDDEN_IDS = new Set(['__proto__', 'constructor', 'prototype']);
const VALID_STATUSES = new Set(Object.values(PROJECT_STATUSES));
const VALID_COLOR_VALUES = new Set(COLOR_LABELS.map((c) => c.value));
const VALID_ICON_KEYS = new Set(PROJECT_ICON_KEYS);
const VALID_ICON_COLORS = new Set(PROJECT_ICON_GRADIENTS.map((c) => c.value));
const SAFE_DATA_IMAGE_RE =
  /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);
const MAX_IMAGE_FILE_BYTES = 1.5 * 1024 * 1024; // 1.5 MB for safe LocalStorage storage

export function normalizeStatus(value) {
  return VALID_STATUSES.has(value) ? value : PROJECT_STATUSES.ACTIVE;
}

export function normalizeColorLabel(value) {
  return typeof value === 'string' && VALID_COLOR_VALUES.has(value) ? value : '';
}

export function normalizeIconKey(value) {
  return typeof value === 'string' && VALID_ICON_KEYS.has(value) ? value : '';
}

export function normalizeIconColor(value) {
  return typeof value === 'string' && VALID_ICON_COLORS.has(value) ? value : '';
}

export function sanitizeStringList(rawList, maxItems = 12, maxLength = 24) {
  if (!Array.isArray(rawList)) return [];
  const seen = new Set();
  const cleaned = [];
  for (const item of rawList) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, maxLength);
    const key = trimmed.toLowerCase();
    if (trimmed && !seen.has(key)) {
      seen.add(key);
      cleaned.push(trimmed);
      if (cleaned.length >= maxItems) break;
    }
  }
  return cleaned;
}

export function sanitizeTags(rawTags) {
  return sanitizeStringList(rawTags, 12, 24);
}

export function sanitizeTechnologies(rawTechs) {
  return sanitizeStringList(rawTechs, 15, 32);
}

export function sanitizeHighlights(rawHighlights) {
  return sanitizeStringList(rawHighlights, 8, 160);
}

export function parseSafeImageSource(rawSource) {
  if (typeof rawSource !== 'string') return null;
  const trimmed = rawSource.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('data:')) {
    if (
      trimmed.length <= 2_100_000 &&
      SAFE_DATA_IMAGE_RE.test(trimmed)
    ) {
      return trimmed;
    }
    return null;
  }

  return parseSafeHttpUrl(trimmed);
}

export function sanitizeScreenshots(rawScreenshots) {
  if (!Array.isArray(rawScreenshots)) return [];
  const seen = new Set();
  const cleaned = [];
  for (const item of rawScreenshots) {
    const safe = parseSafeImageSource(item);
    if (safe && !seen.has(safe)) {
      seen.add(safe);
      cleaned.push(safe);
      if (cleaned.length >= 6) break;
    }
  }
  return cleaned;
}

export function validateImageFile(file) {
  if (!file) {
    return { ok: false, error: 'No image file selected.' };
  }
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return {
      ok: false,
      error: 'Unsupported image format. Please choose PNG, JPG, WebP, or GIF.',
    };
  }
  if (file.size > MAX_IMAGE_FILE_BYTES) {
    return {
      ok: false,
      error: 'Image file must be 1.5 MB or smaller so it fits safely in LocalStorage.',
    };
  }
  return { ok: true };
}

/**
 * Validates that a URL string uses strictly HTTP or HTTPS protocol.
 * Rejects control characters, overly long URLs, and unsafe protocols.
 * Returns normalized URL string if valid, or null if invalid.
 */
export function parseSafeHttpUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048 || CONTROL_CHARS_RE.test(trimmed)) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
      return null;
    }
    if (!parsed.hostname) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function isValidHttpUrl(rawUrl) {
  return parseSafeHttpUrl(rawUrl) !== null;
}

/**
 * Opens an external URL safely with noopener,noreferrer after protocol verification.
 */
export function openExternalUrlSafely(rawUrl) {
  const safeUrl = parseSafeHttpUrl(rawUrl);
  if (!safeUrl) {
    return false;
  }
  const newWindow = window.open(safeUrl, '_blank', 'noopener,noreferrer');
  if (newWindow) {
    newWindow.opener = null;
  }
  return true;
}

/**
 * Extracts a clean display hostname from a valid HTTP/HTTPS URL.
 */
export function getDisplayHost(rawUrl) {
  const safeUrl = parseSafeHttpUrl(rawUrl);
  if (!safeUrl) return '';
  try {
    const parsed = new URL(safeUrl);
    return parsed.host + (parsed.pathname !== '/' ? parsed.pathname : '');
  } catch {
    return '';
  }
}

/**
 * Validates project form inputs and returns an errors map.
 */
export function validateProjectForm(
  values,
  existingProjects = [],
  editingId = null
) {
  const errors = {};

  const name = typeof values.name === 'string' ? values.name.trim() : '';
  if (!name) {
    errors.name = 'Project name is required.';
  } else if (name.length < 2) {
    errors.name = 'Project name must be at least 2 characters.';
  } else if (name.length > 80) {
    errors.name = 'Project name must be 80 characters or fewer.';
  } else if (
    Array.isArray(existingProjects) &&
    existingProjects.some(
      (p) =>
        p &&
        p.id !== editingId &&
        typeof p.name === 'string' &&
        p.name.trim().toLowerCase() === name.toLowerCase()
    )
  ) {
    errors.name = 'A project with this name already exists.';
  }

  const description =
    typeof values.description === 'string' ? values.description.trim() : '';
  if (description.length > 300) {
    errors.description = 'Description must be 300 characters or fewer.';
  }

  const url = typeof values.url === 'string' ? values.url.trim() : '';
  if (!url) {
    errors.url = 'Project URL is required (e.g., https://your-project.com).';
  } else if (!isValidHttpUrl(url)) {
    errors.url = 'Enter a valid URL starting with http:// or https://.';
  }

  const category =
    typeof values.category === 'string' ? values.category.trim() : '';
  if (!category) {
    errors.category = 'Please select or enter a project category.';
  } else if (category.length > 40) {
    errors.category = 'Category name must be 40 characters or fewer.';
  }

  const thumbnailUrl =
    typeof values.thumbnailUrl === 'string' ? values.thumbnailUrl.trim() : '';
  if (thumbnailUrl && !isValidHttpUrl(thumbnailUrl)) {
    errors.thumbnailUrl =
      'Thumbnail URL must be a valid http:// or https:// address.';
  }

  const logoUrl =
    typeof values.logoUrl === 'string' ? values.logoUrl.trim() : '';
  if (logoUrl && !parseSafeImageSource(logoUrl)) {
    errors.logoUrl =
      'Project icon must be a valid http(s) image URL or uploaded PNG/JPG/WebP/GIF file.';
  }

  const repoUrl =
    typeof values.repoUrl === 'string' ? values.repoUrl.trim() : '';
  if (repoUrl && !isValidHttpUrl(repoUrl)) {
    errors.repoUrl =
      'GitHub Repository URL must be a valid http:// or https:// address.';
  }

  const notes = typeof values.notes === 'string' ? values.notes.trim() : '';
  if (notes.length > 2000) {
    errors.notes = 'Notes must be 2000 characters or fewer.';
  }

  if (Array.isArray(values.tags) && values.tags.length > 12) {
    errors.tags = 'A maximum of 12 tags is allowed per project.';
  }

  if (Array.isArray(values.technologies) && values.technologies.length > 15) {
    errors.technologies = 'A maximum of 15 technologies is allowed per project.';
  }

  if (Array.isArray(values.highlights) && values.highlights.length > 8) {
    errors.highlights = 'A maximum of 8 highlights is allowed per project.';
  }

  if (Array.isArray(values.screenshots)) {
    if (values.screenshots.length > 6) {
      errors.screenshots = 'A maximum of 6 screenshots is allowed per project.';
    } else if (
      values.screenshots.some((s) => typeof s === 'string' && s.trim() && !parseSafeImageSource(s))
    ) {
      errors.screenshots =
        'All screenshot URLs must be valid http:// or https:// image links.';
    }
  }

  return errors;
}

export function validateProfileForm(values) {
  const errors = {};

  const fullName =
    typeof values.fullName === 'string' ? values.fullName.trim() : '';
  if (fullName.length > 80) {
    errors.fullName = 'Full name must be 80 characters or fewer.';
  }

  const headline =
    typeof values.headline === 'string' ? values.headline.trim() : '';
  if (headline.length > 120) {
    errors.headline = 'Headline must be 120 characters or fewer.';
  }

  const bio = typeof values.bio === 'string' ? values.bio.trim() : '';
  if (bio.length > 1000) {
    errors.bio = 'Introduction must be 1000 characters or fewer.';
  }

  const location =
    typeof values.location === 'string' ? values.location.trim() : '';
  if (location.length > 80) {
    errors.location = 'Location must be 80 characters or fewer.';
  }

  const githubUrl =
    typeof values.githubUrl === 'string' ? values.githubUrl.trim() : '';
  if (githubUrl && !isValidHttpUrl(githubUrl)) {
    errors.githubUrl = 'GitHub URL must start with http:// or https://.';
  }

  const linkedinUrl =
    typeof values.linkedinUrl === 'string' ? values.linkedinUrl.trim() : '';
  if (linkedinUrl && !isValidHttpUrl(linkedinUrl)) {
    errors.linkedinUrl = 'LinkedIn URL must start with http:// or https://.';
  }

  const websiteUrl =
    typeof values.websiteUrl === 'string' ? values.websiteUrl.trim() : '';
  if (websiteUrl && !isValidHttpUrl(websiteUrl)) {
    errors.websiteUrl = 'Website URL must start with http:// or https://.';
  }

  const avatar =
    typeof values.avatarDataUrl === 'string' ? values.avatarDataUrl.trim() : '';
  if (avatar && !parseSafeImageSource(avatar)) {
    errors.avatarDataUrl =
      'Profile image must be a valid uploaded raster image or http/https URL.';
  }

  if (Array.isArray(values.skills) && values.skills.length > 30) {
    errors.skills = 'A maximum of 30 skills is allowed.';
  }

  return errors;
}

export function sanitizeProfileRecord(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      fullName: '',
      headline: '',
      bio: '',
      location: '',
      avatarDataUrl: '',
      githubUrl: '',
      linkedinUrl: '',
      websiteUrl: '',
      skills: [],
      updatedAt: null,
    };
  }

  const avatar =
    typeof raw.avatarDataUrl === 'string'
      ? parseSafeImageSource(raw.avatarDataUrl) || ''
      : '';

  return {
    fullName:
      typeof raw.fullName === 'string' ? raw.fullName.trim().slice(0, 80) : '',
    headline:
      typeof raw.headline === 'string' ? raw.headline.trim().slice(0, 120) : '',
    bio: typeof raw.bio === 'string' ? raw.bio.trim().slice(0, 1000) : '',
    location:
      typeof raw.location === 'string' ? raw.location.trim().slice(0, 80) : '',
    avatarDataUrl: avatar,
    githubUrl:
      typeof raw.githubUrl === 'string'
        ? parseSafeHttpUrl(raw.githubUrl) || ''
        : '',
    linkedinUrl:
      typeof raw.linkedinUrl === 'string'
        ? parseSafeHttpUrl(raw.linkedinUrl) || ''
        : '',
    websiteUrl:
      typeof raw.websiteUrl === 'string'
        ? parseSafeHttpUrl(raw.websiteUrl) || ''
        : '',
    skills: sanitizeStringList(raw.skills, 30, 32),
    updatedAt: normalizeIsoDate(raw.updatedAt, null),
  };
}

/**
 * Generates a unique project ID that won't collide with existing IDs.
 */
export function generateProjectId(existingIds = new Set()) {
  let id = '';
  do {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      id = `proj-${crypto.randomUUID()}`;
    } else {
      id = `proj-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    }
  } while (existingIds.has(id));
  return id;
}

function normalizeIsoDate(value, fallback = null) {
  if (typeof value !== 'string' || !value.trim()) return fallback;
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) return fallback;
  return new Date(timestamp).toISOString();
}

/**
 * Sanitizes and validates a single raw project record (from LocalStorage or JSON import).
 * Returns null if the record is fundamentally invalid.
 */
export function sanitizeProjectRecord(raw, seenIds = new Set()) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }

  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 80) : '';
  if (!name) {
    return null;
  }

  const rawUrl = typeof raw.url === 'string' ? raw.url.trim() : '';
  // Allow empty URL only for unconfigured placeholder entries; reject unsafe protocols like javascript:
  let safeUrl = '';
  if (rawUrl) {
    const parsed = parseSafeHttpUrl(rawUrl);
    if (!parsed) {
      return null;
    }
    safeUrl = parsed;
  }

  const rawThumb =
    typeof raw.thumbnailUrl === 'string' ? raw.thumbnailUrl.trim() : '';
  const safeThumb = rawThumb ? parseSafeHttpUrl(rawThumb) || '' : '';

  const rawLogo = typeof raw.logoUrl === 'string' ? raw.logoUrl.trim() : '';
  const safeLogo = rawLogo ? parseSafeImageSource(rawLogo) || '' : '';

  const rawRepo = typeof raw.repoUrl === 'string' ? raw.repoUrl.trim() : '';
  const safeRepo = rawRepo ? parseSafeHttpUrl(rawRepo) || '' : '';

  const rawId = typeof raw.id === 'string' ? raw.id.trim().slice(0, 100) : '';
  const isSafeId =
    Boolean(rawId) && !FORBIDDEN_IDS.has(rawId) && !seenIds.has(rawId);
  const id = isSafeId ? rawId : generateProjectId(seenIds);
  seenIds.add(id);

  const category =
    typeof raw.category === 'string' && raw.category.trim()
      ? raw.category.trim().slice(0, 40)
      : 'Other';

  const status = normalizeStatus(raw.status);
  const colorLabel = normalizeColorLabel(raw.colorLabel);
  const iconKey = normalizeIconKey(raw.iconKey);
  const iconColor = normalizeIconColor(raw.iconColor);
  const tags = sanitizeTags(raw.tags);
  const technologies = sanitizeTechnologies(raw.technologies);
  const highlights = sanitizeHighlights(raw.highlights);
  const screenshots = sanitizeScreenshots(raw.screenshots);
  const notes =
    typeof raw.notes === 'string' ? raw.notes.trim().slice(0, 2000) : '';

  const nowIso = new Date().toISOString();
  const createdAt = normalizeIsoDate(raw.createdAt, nowIso);
  const updatedAt = normalizeIsoDate(raw.updatedAt, createdAt);
  const lastOpenedAt = normalizeIsoDate(raw.lastOpenedAt, null);

  return {
    id,
    name,
    description:
      typeof raw.description === 'string'
        ? raw.description.trim().slice(0, 300)
        : '',
    url: safeUrl,
    repoUrl: safeRepo,
    category,
    thumbnailUrl: safeThumb,
    logoUrl: safeLogo,
    iconKey,
    iconColor,
    screenshots,
    technologies,
    highlights,
    status,
    featured: Boolean(raw.featured),
    favorite: Boolean(raw.favorite),
    pinned: Boolean(raw.pinned),
    tags,
    notes,
    colorLabel,
    createdAt,
    updatedAt,
    lastOpenedAt,
  };
}

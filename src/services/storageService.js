import {
  APP_INFO,
  STORAGE_KEYS,
  createEmptyProfile,
  createInitialSampleProjects,
} from '../utils/constants.js';
import {
  sanitizeProfileRecord,
  sanitizeProjectRecord,
} from '../utils/validation.js';

function safeGetItem(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key, value) {
  try {
    window.localStorage.setItem(key, value);
    return { ok: true };
  } catch (err) {
    const isQuota =
      err &&
      (err.name === 'QuotaExceededError' ||
        err.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    return { ok: false, errorType: isQuota ? 'quota' : 'unavailable' };
  }
}

export function isLocalStorageAvailable() {
  try {
    const testKey = '__devnest_storage_probe__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

export function loadThemePreference() {
  const saved = safeGetItem(STORAGE_KEYS.THEME);
  if (saved === 'light' || saved === 'dark') {
    return saved;
  }
  if (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: light)').matches
  ) {
    return 'light';
  }
  return 'dark';
}

export function saveThemePreference(theme) {
  const validTheme = theme === 'light' ? 'light' : 'dark';
  return safeSetItem(STORAGE_KEYS.THEME, validTheme).ok;
}

const VALID_VIEW_MODES = new Set(['icons', 'grid', 'list']);

export function loadViewModePreference() {
  const saved = safeGetItem(STORAGE_KEYS.VIEW_MODE);
  return VALID_VIEW_MODES.has(saved) ? saved : 'icons';
}

export function saveViewModePreference(mode) {
  const validMode = VALID_VIEW_MODES.has(mode) ? mode : 'icons';
  return safeSetItem(STORAGE_KEYS.VIEW_MODE, validMode).ok;
}

export function loadProfileFromStorage() {
  const raw = safeGetItem(STORAGE_KEYS.PROFILE);
  if (!raw) return createEmptyProfile();
  try {
    const parsed = JSON.parse(raw);
    return sanitizeProfileRecord(parsed);
  } catch {
    return createEmptyProfile();
  }
}

export function saveProfileToStorage(profile) {
  const sanitized = sanitizeProfileRecord(profile);
  return safeSetItem(STORAGE_KEYS.PROFILE, JSON.stringify(sanitized));
}

export function clearProfileStorage() {
  return safeSetItem(
    STORAGE_KEYS.PROFILE,
    JSON.stringify(createEmptyProfile())
  );
}

export function loadCustomCategories() {
  const raw = safeGetItem(STORAGE_KEYS.CUSTOM_CATEGORIES);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set();
    const cleaned = [];
    for (const item of parsed) {
      if (typeof item === 'string') {
        const trimmed = item.trim().slice(0, 40);
        if (trimmed && !seen.has(trimmed)) {
          seen.add(trimmed);
          cleaned.push(trimmed);
        }
      }
    }
    return cleaned;
  } catch {
    return [];
  }
}

export function saveCustomCategories(categories) {
  const list = Array.isArray(categories) ? categories : [];
  return safeSetItem(STORAGE_KEYS.CUSTOM_CATEGORIES, JSON.stringify(list));
}

export function loadProjectsFromStorage() {
  const storageAvailable = isLocalStorageAvailable();
  if (!storageAvailable) {
    return {
      projects: createInitialSampleProjects(),
      recovered: false,
      unavailable: true,
    };
  }

  const initialized = safeGetItem(STORAGE_KEYS.INITIALIZED);
  const raw = safeGetItem(STORAGE_KEYS.PROJECTS);

  if (!raw && !initialized) {
    const samples = createInitialSampleProjects();
    saveProjectsToStorage(samples);
    safeSetItem(STORAGE_KEYS.INITIALIZED, 'true');
    return { projects: samples, recovered: false, unavailable: false };
  }

  if (!raw) {
    return { projects: [], recovered: false, unavailable: false };
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error('Stored projects data is not an array.');
    }

    const seenIds = new Set();
    const validProjects = [];
    for (const item of parsed) {
      const sanitized = sanitizeProjectRecord(item, seenIds);
      if (sanitized) {
        validProjects.push(sanitized);
      }
    }

    safeSetItem(STORAGE_KEYS.INITIALIZED, 'true');
    return { projects: validProjects, recovered: false, unavailable: false };
  } catch {
    // Preserve raw corrupted payload in a backup key before resetting safely
    safeSetItem(`${STORAGE_KEYS.PROJECTS}_corrupted_backup`, raw);
    return { projects: [], recovered: true, unavailable: false };
  }
}

export function saveProjectsToStorage(projects) {
  const safeList = Array.isArray(projects) ? projects : [];
  safeSetItem(STORAGE_KEYS.INITIALIZED, 'true');
  return safeSetItem(STORAGE_KEYS.PROJECTS, JSON.stringify(safeList));
}

export function clearAllProjectsStorage() {
  safeSetItem(STORAGE_KEYS.INITIALIZED, 'true');
  safeSetItem(STORAGE_KEYS.PROJECTS, JSON.stringify([]));
  safeSetItem(STORAGE_KEYS.CUSTOM_CATEGORIES, JSON.stringify([]));
}

export function createExportPayload(projects, customCategories = []) {
  return {
    app: APP_INFO.name,
    version: APP_INFO.version,
    exportedAt: new Date().toISOString(),
    exportType: 'full-backup',
    customCategories,
    projects,
  };
}

export function createSingleProjectExportPayload(project) {
  return {
    app: APP_INFO.name,
    version: APP_INFO.version,
    exportedAt: new Date().toISOString(),
    exportType: 'single-project',
    customCategories: project?.category ? [project.category] : [],
    projects: project ? [project] : [],
  };
}

function escapeCsvCell(value) {
  let str = value === null || value === undefined ? '' : String(value);
  // Prevent spreadsheet CSV formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function serializeProjectsToCsv(projects) {
  const headers = [
    'ID',
    'Name',
    'Description',
    'URL',
    'Category',
    'Status',
    'Featured',
    'Favorite',
    'Pinned',
    'Color Label',
    'Tags',
    'Notes',
    'Created At',
    'Updated At',
    'Last Opened At',
  ];

  const rows = [headers.map(escapeCsvCell).join(',')];
  const list = Array.isArray(projects) ? projects : [];

  for (const p of list) {
    const row = [
      p.id || '',
      p.name || '',
      p.description || '',
      p.url || '',
      p.category || '',
      p.status || '',
      p.featured ? 'Yes' : 'No',
      p.favorite ? 'Yes' : 'No',
      p.pinned ? 'Yes' : 'No',
      p.colorLabel || '',
      Array.isArray(p.tags) ? p.tags.join('; ') : '',
      p.notes || '',
      p.createdAt || '',
      p.updatedAt || '',
      p.lastOpenedAt || '',
    ];
    rows.push(row.map(escapeCsvCell).join(','));
  }

  return rows.join('\r\n');
}

export function getLocalStorageUsageBytes() {
  try {
    let total = 0;
    for (const key of Object.values(STORAGE_KEYS)) {
      const val = window.localStorage.getItem(key);
      if (val) {
        total += (key.length + val.length) * 2;
      }
    }
    return total;
  } catch {
    return 0;
  }
}

/**
 * Safely parses and validates imported JSON backup content.
 * Supports { projects: [...] } backup format, an array of projects, or a single project object.
 * In merge mode (when existingProjects is non-empty), skips entries matching existing IDs or names.
 */
export function parseAndValidateImportJson(
  jsonText,
  existingIds = new Set(),
  existingProjects = []
) {
  if (typeof jsonText !== 'string' || !jsonText.trim()) {
    return { ok: false, error: 'The selected file is empty.' };
  }

  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'Invalid JSON file. Could not parse contents.' };
  }

  let rawProjects = null;
  let rawCustomCategories = [];

  if (Array.isArray(parsed)) {
    rawProjects = parsed;
  } else if (parsed && typeof parsed === 'object' && Array.isArray(parsed.projects)) {
    rawProjects = parsed.projects;
    if (Array.isArray(parsed.customCategories)) {
      rawCustomCategories = parsed.customCategories
        .filter((c) => typeof c === 'string' && c.trim())
        .map((c) => c.trim().slice(0, 40));
    }
  } else if (
    parsed &&
    typeof parsed === 'object' &&
    typeof parsed.name === 'string'
  ) {
    rawProjects = [parsed];
  } else {
    return {
      ok: false,
      error:
        'Unrecognized backup format. Expected a DevNest export object or an array of projects.',
    };
  }

  const seenIds = new Set(existingIds);
  const existingNames = new Set(
    existingProjects
      .filter((p) => p && typeof p.name === 'string')
      .map((p) => p.name.trim().toLowerCase())
  );
  const validProjects = [];
  let skippedCount = 0;
  let duplicateCount = 0;
  let duplicateIdCount = 0;
  let duplicateNameCount = 0;
  let regeneratedIdCount = 0;

  for (const item of rawProjects) {
    const rawItemId =
      item && typeof item.id === 'string' ? item.id.trim() : '';
    const rawItemName =
      item && typeof item.name === 'string'
        ? item.name.trim().toLowerCase()
        : '';

    const isExistingIdMatch = Boolean(rawItemId && existingIds.has(rawItemId));
    const isExistingNameMatch = Boolean(
      rawItemName && existingNames.has(rawItemName)
    );

    if (isExistingIdMatch || isExistingNameMatch) {
      duplicateCount += 1;
      if (isExistingIdMatch) duplicateIdCount += 1;
      if (isExistingNameMatch) duplicateNameCount += 1;
      continue;
    }

    const hadInternalIdCollision = Boolean(rawItemId && seenIds.has(rawItemId));
    const sanitized = sanitizeProjectRecord(item, seenIds);
    if (sanitized) {
      if (hadInternalIdCollision) {
        regeneratedIdCount += 1;
      }
      existingNames.add(sanitized.name.toLowerCase());
      validProjects.push(sanitized);
    } else {
      skippedCount += 1;
    }
  }

  if (
    validProjects.length === 0 &&
    duplicateCount === 0 &&
    rawProjects.length > 0
  ) {
    return {
      ok: false,
      error:
        'No valid projects were found in the imported file (check project names and http/https URLs).',
    };
  }

  return {
    ok: true,
    totalRead: rawProjects.length,
    projects: validProjects,
    customCategories: rawCustomCategories,
    skippedCount,
    duplicateCount,
    duplicateIdCount,
    duplicateNameCount,
    regeneratedIdCount,
  };
}

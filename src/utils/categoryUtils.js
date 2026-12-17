import {
  COLOR_LABELS,
  DEFAULT_CATEGORIES,
  PROJECT_STATUSES,
} from './constants.js';

export function getColorLabelMeta(colorValue) {
  return (
    COLOR_LABELS.find((c) => c.value === colorValue) || COLOR_LABELS[0]
  );
}

export function getStatusMeta(status) {
  switch (status) {
    case PROJECT_STATUSES.IN_PROGRESS:
      return {
        bg: 'rgba(59, 130, 246, 0.22)',
        color: '#93c5fd',
        dot: '#3b82f6',
      };
    case PROJECT_STATUSES.INACTIVE:
      return {
        bg: 'rgba(100, 116, 139, 0.35)',
        color: '#e2e8f0',
        dot: '#94a3b8',
      };
    case PROJECT_STATUSES.ARCHIVED:
      return {
        bg: 'rgba(245, 158, 11, 0.22)',
        color: '#fcd34d',
        dot: '#f59e0b',
      };
    case PROJECT_STATUSES.ACTIVE:
    default:
      return {
        bg: 'rgba(16, 185, 129, 0.22)',
        color: '#6ee7b7',
        dot: '#34d399',
      };
  }
}

const CATEGORY_ACCENTS = {
  'Web Development': { bg: 'rgba(99, 102, 241, 0.14)', color: '#6366f1', gradient: 'linear-gradient(135deg, #6366f1, #3b82f6)' },
  'AI / Machine Learning': { bg: 'rgba(168, 85, 247, 0.14)', color: '#a855f7', gradient: 'linear-gradient(135deg, #a855f7, #ec4899)' },
  'Full Stack': { bg: 'rgba(14, 165, 233, 0.14)', color: '#0ea5e9', gradient: 'linear-gradient(135deg, #0ea5e9, #6366f1)' },
  Django: { bg: 'rgba(16, 185, 129, 0.14)', color: '#10b981', gradient: 'linear-gradient(135deg, #059669, #10b981)' },
  React: { bg: 'rgba(6, 182, 212, 0.14)', color: '#06b6d4', gradient: 'linear-gradient(135deg, #06b6d4, #3b82f6)' },
  'Mobile Applications': { bg: 'rgba(249, 115, 22, 0.14)', color: '#f97316', gradient: 'linear-gradient(135deg, #f97316, #ef4444)' },
  Other: { bg: 'rgba(100, 116, 139, 0.14)', color: '#64748b', gradient: 'linear-gradient(135deg, #64748b, #475569)' },
};

const CUSTOM_PALETTE = [
  { bg: 'rgba(236, 72, 153, 0.14)', color: '#ec4899', gradient: 'linear-gradient(135deg, #ec4899, #f43f5e)' },
  { bg: 'rgba(20, 184, 166, 0.14)', color: '#14b8a6', gradient: 'linear-gradient(135deg, #14b8a6, #0ea5e9)' },
  { bg: 'rgba(245, 158, 11, 0.14)', color: '#f59e0b', gradient: 'linear-gradient(135deg, #f59e0b, #f97316)' },
  { bg: 'rgba(139, 92, 246, 0.14)', color: '#8b5cf6', gradient: 'linear-gradient(135deg, #8b5cf6, #6366f1)' },
];

export function getCategoryStyle(category) {
  if (CATEGORY_ACCENTS[category]) {
    return CATEGORY_ACCENTS[category];
  }
  const str = String(category || 'Other');
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) % CUSTOM_PALETTE.length;
  }
  return CUSTOM_PALETTE[Math.abs(hash)];
}

export function getAllAvailableCategories(customCategories = [], projects = []) {
  const seen = new Set(DEFAULT_CATEGORIES);
  const merged = [...DEFAULT_CATEGORIES];

  for (const cat of customCategories) {
    if (typeof cat === 'string') {
      const trimmed = cat.trim();
      if (trimmed && !seen.has(trimmed)) {
        seen.add(trimmed);
        merged.push(trimmed);
      }
    }
  }

  for (const proj of projects) {
    if (proj && typeof proj.category === 'string') {
      const trimmed = proj.category.trim();
      if (trimmed && !seen.has(trimmed)) {
        seen.add(trimmed);
        merged.push(trimmed);
      }
    }
  }

  return merged;
}

export function getProjectInitials(name) {
  if (!name || typeof name !== 'string') return 'DN';
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return (words[0][0] + words[1][0]).toUpperCase();
}

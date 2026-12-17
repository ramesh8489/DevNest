import { PROJECT_STATUSES } from './constants.js';
import { generateProjectId } from './validation.js';

export function computeProjectStats(projects = []) {
  const total = projects.length;
  let featured = 0;
  let favorites = 0;
  let pinned = 0;
  let active = 0;
  let inProgress = 0;
  let archived = 0;
  let configured = 0;
  let recentlyOpened = 0;
  const categorySet = new Set();

  for (const p of projects) {
    if (p.featured) featured += 1;
    if (p.favorite) favorites += 1;
    if (p.pinned) pinned += 1;
    if (p.status === PROJECT_STATUSES.ACTIVE) active += 1;
    else if (p.status === PROJECT_STATUSES.IN_PROGRESS) inProgress += 1;
    else if (p.status === PROJECT_STATUSES.ARCHIVED) archived += 1;
    if (p.url) configured += 1;
    if (p.lastOpenedAt) recentlyOpened += 1;
    categorySet.add(p.category || 'Other');
  }

  return {
    total,
    featured,
    favorites,
    pinned,
    active,
    inProgress,
    archived,
    inactive: total - active - inProgress - archived,
    configured,
    recentlyOpened,
    categoriesUsed: categorySet.size,
  };
}

export function matchesProjectSearch(project, rawQuery) {
  const q = typeof rawQuery === 'string' ? rawQuery.trim().toLowerCase() : '';
  if (!q) return true;

  if (project.name && project.name.toLowerCase().includes(q)) return true;
  if (project.description && project.description.toLowerCase().includes(q))
    return true;
  if (project.category && project.category.toLowerCase().includes(q))
    return true;
  if (project.url && project.url.toLowerCase().includes(q)) return true;
  if (project.notes && project.notes.toLowerCase().includes(q)) return true;
  if (
    Array.isArray(project.tags) &&
    project.tags.some((t) => t.toLowerCase().includes(q))
  ) {
    return true;
  }
  if (
    Array.isArray(project.technologies) &&
    project.technologies.some((t) => t.toLowerCase().includes(q))
  ) {
    return true;
  }
  if (
    Array.isArray(project.highlights) &&
    project.highlights.some((h) => h.toLowerCase().includes(q))
  ) {
    return true;
  }

  return false;
}

export function searchProjects(projects = [], rawQuery = '') {
  const q = typeof rawQuery === 'string' ? rawQuery.trim() : '';
  if (!q) return [];
  return projects.filter((project) => matchesProjectSearch(project, q));
}

export function filterAndSortProjects(
  projects = [],
  {
    searchQuery = '',
    viewFilter = 'all',
    categoryFilter = 'All',
    tagFilter = 'All',
    colorFilter = 'All',
    statusFilter = 'All',
    sortBy = 'pinned_first',
  } = {}
) {
  const q = searchQuery.trim();

  const filtered = projects.filter((project) => {
    if (q && !matchesProjectSearch(project, q)) return false;
    if (viewFilter === 'pinned' && !project.pinned) return false;
    if (viewFilter === 'featured' && !project.featured) return false;
    if (viewFilter === 'favorites' && !project.favorite) return false;
    if (viewFilter === 'recent' && !project.lastOpenedAt) return false;
    if (categoryFilter !== 'All' && project.category !== categoryFilter) {
      return false;
    }
    if (
      tagFilter !== 'All' &&
      (!Array.isArray(project.tags) ||
        !project.tags.some(
          (t) => t.toLowerCase() === tagFilter.toLowerCase()
        ))
    ) {
      return false;
    }
    if (colorFilter !== 'All' && (project.colorLabel || '') !== colorFilter) {
      return false;
    }
    if (statusFilter !== 'All' && project.status !== statusFilter) {
      return false;
    }
    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    const createdA = Date.parse(a.createdAt) || 0;
    const createdB = Date.parse(b.createdAt) || 0;
    const updatedA = Date.parse(a.updatedAt) || createdA;
    const updatedB = Date.parse(b.updatedAt) || createdB;

    switch (sortBy) {
      case 'pinned_first': {
        if (Boolean(b.pinned) !== Boolean(a.pinned)) {
          return b.pinned ? 1 : -1;
        }
        return createdB - createdA;
      }
      case 'oldest':
        return createdA - createdB;
      case 'recently_opened': {
        const timeA = a.lastOpenedAt ? Date.parse(a.lastOpenedAt) || 0 : 0;
        const timeB = b.lastOpenedAt ? Date.parse(b.lastOpenedAt) || 0 : 0;
        if (timeB !== timeA) return timeB - timeA;
        return createdB - createdA;
      }
      case 'recently_updated':
        return updatedB - updatedA;
      case 'name_asc':
        return a.name.localeCompare(b.name);
      case 'name_desc':
        return b.name.localeCompare(a.name);
      case 'newest':
      default:
        return createdB - createdA;
    }
  });

  return sorted;
}

export function createDuplicateProjectRecord(source, existingProjects = []) {
  if (!source) return null;

  const existingIds = new Set(existingProjects.map((p) => p.id));
  const existingNames = new Set(
    existingProjects.map((p) => p.name.trim().toLowerCase())
  );

  const baseName = source.name.replace(/\s+\(Copy(?:\s+\d+)?\)$/i, '').trim();
  let candidateName = `${baseName} (Copy)`;
  let counter = 2;
  while (existingNames.has(candidateName.toLowerCase())) {
    candidateName = `${baseName} (Copy ${counter})`;
    counter += 1;
  }

  const nowIso = new Date().toISOString();
  return {
    ...source,
    id: generateProjectId(existingIds),
    name: candidateName.slice(0, 80),
    tags: Array.isArray(source.tags) ? [...source.tags] : [],
    technologies: Array.isArray(source.technologies)
      ? [...source.technologies]
      : [],
    highlights: Array.isArray(source.highlights) ? [...source.highlights] : [],
    screenshots: Array.isArray(source.screenshots)
      ? [...source.screenshots]
      : [],
    pinned: false,
    createdAt: nowIso,
    updatedAt: nowIso,
    lastOpenedAt: null,
  };
}

export function computeRecentActivity(projects = [], limit = 5) {
  const events = [];
  for (const project of projects) {
    if (project.lastOpenedAt) {
      events.push({
        id: `${project.id}-opened`,
        type: 'opened',
        label: 'Launched project',
        timestamp: project.lastOpenedAt,
        project,
      });
    }
    const createdMs = Date.parse(project.createdAt) || 0;
    const updatedMs = Date.parse(project.updatedAt) || 0;
    if (updatedMs - createdMs > 1000) {
      events.push({
        id: `${project.id}-updated`,
        type: 'updated',
        label: 'Updated project details',
        timestamp: project.updatedAt,
        project,
      });
    }
    if (project.createdAt) {
      events.push({
        id: `${project.id}-added`,
        type: 'added',
        label: 'Added to DevNest',
        timestamp: project.createdAt,
        project,
      });
    }
  }

  return events
    .sort(
      (a, b) => (Date.parse(b.timestamp) || 0) - (Date.parse(a.timestamp) || 0)
    )
    .slice(0, limit);
}

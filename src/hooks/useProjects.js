import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  clearAllProjectsStorage,
  createExportPayload,
  createSingleProjectExportPayload,
  loadCustomCategories,
  loadProjectsFromStorage,
  parseAndValidateImportJson,
  saveCustomCategories,
  saveProjectsToStorage,
  serializeProjectsToCsv,
} from '../services/storageService';
import { getAllAvailableCategories } from '../utils/categoryUtils';
import {
  createInitialSampleProjects,
  DEFAULT_CATEGORIES,
  PROJECT_STATUSES,
} from '../utils/constants';
import {
  computeProjectStats,
  createDuplicateProjectRecord,
} from '../utils/projectUtils';
import {
  generateProjectId,
  normalizeColorLabel,
  normalizeIconColor,
  normalizeIconKey,
  normalizeStatus,
  parseSafeHttpUrl,
  parseSafeImageSource,
  sanitizeHighlights,
  sanitizeScreenshots,
  sanitizeTags,
  sanitizeTechnologies,
} from '../utils/validation';

export function useProjects() {
  const initialLoad = useMemo(() => loadProjectsFromStorage(), []);
  const [projects, setProjects] = useState(initialLoad.projects);
  const [customCategories, setCustomCategories] = useState(() =>
    loadCustomCategories()
  );
  const [storageWarning, setStorageWarning] = useState(initialLoad.recovered);
  const [storageUnavailable, setStorageUnavailable] = useState(
    Boolean(initialLoad.unavailable)
  );
  const [storageSaveError, setStorageSaveError] = useState(null);

  const projectsRef = useRef(projects);
  projectsRef.current = projects;
  const customCategoriesRef = useRef(customCategories);
  customCategoriesRef.current = customCategories;

  const isFirstProjectsRender = useRef(true);
  const isFirstCategoriesRender = useRef(true);

  useEffect(() => {
    if (isFirstProjectsRender.current) {
      isFirstProjectsRender.current = false;
      return;
    }
    const result = saveProjectsToStorage(projects);
    if (!result.ok) {
      if (result.errorType === 'quota') {
        setStorageSaveError(
          'Browser LocalStorage quota exceeded. Export a JSON backup or remove unused projects.'
        );
      } else {
        setStorageUnavailable(true);
      }
    } else {
      setStorageSaveError(null);
    }
  }, [projects]);

  useEffect(() => {
    if (isFirstCategoriesRender.current) {
      isFirstCategoriesRender.current = false;
      return;
    }
    saveCustomCategories(customCategories);
  }, [customCategories]);

  const availableCategories = useMemo(
    () => getAllAvailableCategories(customCategories, projects),
    [customCategories, projects]
  );

  const availableTags = useMemo(() => {
    const tagMap = new Map();
    for (const proj of projects) {
      if (!Array.isArray(proj.tags)) continue;
      for (const t of proj.tags) {
        if (typeof t === 'string' && t.trim()) {
          const key = t.trim().toLowerCase();
          if (!tagMap.has(key)) tagMap.set(key, t.trim());
        }
      }
    }
    return Array.from(tagMap.values()).sort((a, b) => a.localeCompare(b));
  }, [projects]);

  const registerCategoryIfCustom = useCallback((categoryName) => {
    const trimmed = typeof categoryName === 'string' ? categoryName.trim() : '';
    if (!trimmed || DEFAULT_CATEGORIES.includes(trimmed)) return;
    setCustomCategories((prev) =>
      prev.includes(trimmed) ? prev : [...prev, trimmed]
    );
  }, []);

  const addProject = useCallback(
    (formValues) => {
      const nowIso = new Date().toISOString();
      const existingIds = new Set(projectsRef.current.map((p) => p.id));
      const category = formValues.category.trim();
      registerCategoryIfCustom(category);

      const newProject = {
        id: generateProjectId(existingIds),
        name: formValues.name.trim(),
        description: (formValues.description || '').trim(),
        url: parseSafeHttpUrl(formValues.url) || '',
        repoUrl: parseSafeHttpUrl(formValues.repoUrl) || '',
        category,
        thumbnailUrl: parseSafeHttpUrl(formValues.thumbnailUrl) || '',
        logoUrl: parseSafeImageSource(formValues.logoUrl) || '',
        iconKey: normalizeIconKey(formValues.iconKey),
        iconColor: normalizeIconColor(formValues.iconColor),
        screenshots: sanitizeScreenshots(formValues.screenshots),
        technologies: sanitizeTechnologies(formValues.technologies),
        highlights: sanitizeHighlights(formValues.highlights),
        status: normalizeStatus(formValues.status),
        featured: Boolean(formValues.featured),
        favorite: Boolean(formValues.favorite),
        pinned: Boolean(formValues.pinned),
        tags: sanitizeTags(formValues.tags),
        notes: (formValues.notes || '').trim().slice(0, 2000),
        colorLabel: normalizeColorLabel(formValues.colorLabel),
        createdAt: nowIso,
        updatedAt: nowIso,
        lastOpenedAt: null,
      };

      setProjects((prev) => [newProject, ...prev]);
      return newProject;
    },
    [registerCategoryIfCustom]
  );

  const updateProject = useCallback(
    (projectId, formValues) => {
      const category = formValues.category.trim();
      registerCategoryIfCustom(category);

      const nowIso = new Date().toISOString();
      setProjects((prev) =>
        prev.map((project) => {
          if (project.id !== projectId) return project;
          return {
            ...project,
            name: formValues.name.trim(),
            description: (formValues.description || '').trim(),
            url: parseSafeHttpUrl(formValues.url) || '',
            repoUrl: parseSafeHttpUrl(formValues.repoUrl) || '',
            category,
            thumbnailUrl: parseSafeHttpUrl(formValues.thumbnailUrl) || '',
            logoUrl: parseSafeImageSource(formValues.logoUrl) || '',
            iconKey: normalizeIconKey(formValues.iconKey),
            iconColor: normalizeIconColor(formValues.iconColor),
            screenshots: sanitizeScreenshots(formValues.screenshots),
            technologies: sanitizeTechnologies(formValues.technologies),
            highlights: sanitizeHighlights(formValues.highlights),
            status: normalizeStatus(formValues.status),
            featured: Boolean(formValues.featured),
            favorite: Boolean(formValues.favorite),
            pinned: Boolean(formValues.pinned),
            tags: sanitizeTags(formValues.tags),
            notes: (formValues.notes || '').trim().slice(0, 2000),
            colorLabel: normalizeColorLabel(formValues.colorLabel),
            updatedAt: nowIso,
          };
        })
      );
    },
    [registerCategoryIfCustom]
  );

  const duplicateProject = useCallback((projectId) => {
    const current = projectsRef.current;
    const source = current.find((p) => p.id === projectId);
    const duplicated = createDuplicateProjectRecord(source, current);
    if (!duplicated) return null;

    setProjects((prev) => [duplicated, ...prev]);
    return duplicated;
  }, []);

  const deleteProject = useCallback((projectId) => {
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
  }, []);

  const toggleFeatured = useCallback((projectId) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? { ...p, featured: !p.featured, updatedAt: new Date().toISOString() }
          : p
      )
    );
  }, []);

  const toggleFavorite = useCallback((projectId) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? { ...p, favorite: !p.favorite, updatedAt: new Date().toISOString() }
          : p
      )
    );
  }, []);

  const togglePinned = useCallback((projectId) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? { ...p, pinned: !p.pinned, updatedAt: new Date().toISOString() }
          : p
      )
    );
  }, []);

  const updateProjectStatus = useCallback((projectId, nextStatus) => {
    const normalized = normalizeStatus(nextStatus);
    const nowIso = new Date().toISOString();
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? { ...p, status: normalized, updatedAt: nowIso }
          : p
      )
    );
  }, []);

  const updateProjectNotes = useCallback((projectId, nextNotes) => {
    const cleaned =
      typeof nextNotes === 'string' ? nextNotes.trim().slice(0, 2000) : '';
    const nowIso = new Date().toISOString();
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId ? { ...p, notes: cleaned, updatedAt: nowIso } : p
      )
    );
  }, []);

  const markProjectOpened = useCallback((projectId) => {
    const nowIso = new Date().toISOString();
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId ? { ...p, lastOpenedAt: nowIso } : p
      )
    );
  }, []);

function triggerBrowserDownload(content, mimeType, filename) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

  const exportProjectsJson = useCallback(() => {
    const currentProjects = projectsRef.current;
    const payload = createExportPayload(
      currentProjects,
      customCategoriesRef.current
    );
    const jsonString = JSON.stringify(payload, null, 2);
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerBrowserDownload(
      jsonString,
      'application/json',
      `devnest-backup-${dateStamp}.json`
    );
    return currentProjects.length;
  }, []);

  const exportProjectsCsv = useCallback(() => {
    const currentProjects = projectsRef.current;
    const csvString = serializeProjectsToCsv(currentProjects);
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerBrowserDownload(
      csvString,
      'text/csv;charset=utf-8;',
      `devnest-projects-${dateStamp}.csv`
    );
    return currentProjects.length;
  }, []);

  const exportSingleProjectJson = useCallback((projectOrId) => {
    const target =
      typeof projectOrId === 'string'
        ? projectsRef.current.find((p) => p.id === projectOrId)
        : projectOrId;
    if (!target) return null;

    const payload = createSingleProjectExportPayload(target);
    const jsonString = JSON.stringify(payload, null, 2);
    const slug =
      target.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'project';
    triggerBrowserDownload(
      jsonString,
      'application/json',
      `${slug}-devnest.json`
    );
    return target;
  }, []);

  const importProjectsJson = useCallback((jsonText, mode = 'merge') => {
    const currentProjects = projectsRef.current;
    const existingIds =
      mode === 'replace'
        ? new Set()
        : new Set(currentProjects.map((p) => p.id));
    const existingList = mode === 'replace' ? [] : currentProjects;

    const result = parseAndValidateImportJson(
      jsonText,
      existingIds,
      existingList
    );
    if (!result.ok) {
      return result;
    }

    if (mode === 'replace') {
      setProjects(result.projects);
    } else if (result.projects.length > 0) {
      setProjects((prev) => [...result.projects, ...prev]);
    }

    const incomingCategories = [
      ...result.customCategories,
      ...result.projects.map((p) => p.category),
    ].filter((cat) => cat && !DEFAULT_CATEGORIES.includes(cat));

    const prevCatSet = new Set(
      mode === 'replace' ? [] : customCategoriesRef.current
    );
    const newlyAddedCategories = incomingCategories.filter(
      (cat) => !prevCatSet.has(cat)
    );

    if (incomingCategories.length > 0) {
      setCustomCategories((prev) => {
        const base = mode === 'replace' ? [] : prev;
        const merged = new Set([...base, ...incomingCategories]);
        return Array.from(merged);
      });
    } else if (mode === 'replace') {
      setCustomCategories([]);
    }

    return {
      ok: true,
      mode,
      totalRead: result.totalRead,
      importedCount: result.projects.length,
      skippedCount: result.skippedCount,
      duplicateCount: result.duplicateCount || 0,
      duplicateIdCount: result.duplicateIdCount || 0,
      duplicateNameCount: result.duplicateNameCount || 0,
      regeneratedIdCount: result.regeneratedIdCount || 0,
      customCategoriesAdded: new Set(newlyAddedCategories).size,
      completedAt: new Date().toISOString(),
    };
  }, []);

  const clearAllProjects = useCallback(() => {
    clearAllProjectsStorage();
    setProjects([]);
    setCustomCategories([]);
  }, []);

  const restoreSampleProjects = useCallback(() => {
    const samples = createInitialSampleProjects();
    setProjects((prev) => {
      if (prev.length === 0) return samples;
      const existingIds = new Set(prev.map((p) => p.id));
      const existingNames = new Set(
        prev.map((p) => p.name.trim().toLowerCase())
      );
      const nonDuplicates = samples.filter(
        (s) =>
          !existingIds.has(s.id) &&
          !existingNames.has(s.name.trim().toLowerCase())
      );
      return [...prev, ...nonDuplicates];
    });
  }, []);

  const stats = useMemo(() => computeProjectStats(projects), [projects]);

  const dismissStorageWarning = useCallback(() => setStorageWarning(false), []);
  const dismissStorageSaveError = useCallback(
    () => setStorageSaveError(null),
    []
  );

  return {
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
  };
}

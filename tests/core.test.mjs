import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

// Mock browser window.localStorage and window.open for Node test environment
const memoryStorage = new Map();
const openedCalls = [];
let storageBlocked = false;

globalThis.window = {
  localStorage: {
    getItem(key) {
      if (storageBlocked) throw new Error('SecurityError: storage disabled');
      return memoryStorage.has(key) ? memoryStorage.get(key) : null;
    },
    setItem(key, value) {
      if (storageBlocked) throw new Error('SecurityError: storage disabled');
      memoryStorage.set(key, String(value));
    },
    removeItem(key) {
      if (storageBlocked) throw new Error('SecurityError: storage disabled');
      memoryStorage.delete(key);
    },
    clear() {
      memoryStorage.clear();
    },
  },
  matchMedia() {
    return { matches: false };
  },
  open(url, target, features) {
    openedCalls.push({ url, target, features });
    return null; // Simulates noopener returning null in modern browsers
  },
};

const {
  createInitialSampleProjects,
  DEFAULT_CATEGORIES,
  PROJECT_STATUSES,
  STORAGE_KEYS,
} = await import('../src/utils/constants.js');
const {
  isValidHttpUrl,
  normalizeColorLabel,
  normalizeStatus,
  openExternalUrlSafely,
  parseSafeHttpUrl,
  parseSafeImageSource,
  sanitizeProfileRecord,
  sanitizeProjectRecord,
  sanitizeTags,
  validateImageFile,
  validateProfileForm,
  validateProjectForm,
} = await import('../src/utils/validation.js');
const {
  clearAllProjectsStorage,
  clearProfileStorage,
  createExportPayload,
  createSingleProjectExportPayload,
  getLocalStorageUsageBytes,
  loadProfileFromStorage,
  loadProjectsFromStorage,
  loadThemePreference,
  loadViewModePreference,
  parseAndValidateImportJson,
  saveProfileToStorage,
  saveProjectsToStorage,
  saveThemePreference,
  saveViewModePreference,
  serializeProjectsToCsv,
} = await import('../src/services/storageService.js');
const { getAllAvailableCategories } = await import(
  '../src/utils/categoryUtils.js'
);

describe('DevNest URL, External Link & Duplicate Form Validation', () => {
  it('allows only http and https protocols and blocks unsafe/malformed URLs', () => {
    assert.equal(isValidHttpUrl('https://devnest.app'), true);
    assert.equal(isValidHttpUrl('http://localhost:3000/app'), true);
    assert.equal(isValidHttpUrl('javascript:alert(1)'), false);
    assert.equal(
      isValidHttpUrl('data:text/html,<script>alert(1)</script>'),
      false
    );
    assert.equal(isValidHttpUrl('file:///C:/Windows/System32'), false);
    assert.equal(isValidHttpUrl('ftp://example.com'), false);
    assert.equal(isValidHttpUrl('https://example.com/a\nb'), false);
    assert.equal(
      isValidHttpUrl(`https://example.com/${'a'.repeat(2050)}`),
      false
    );
    assert.equal(parseSafeHttpUrl('not-a-url'), null);
  });

  it('launches only validated HTTP/HTTPS external URLs with noopener,noreferrer', () => {
    openedCalls.length = 0;
    assert.equal(openExternalUrlSafely('javascript:alert(1)'), false);
    assert.equal(openExternalUrlSafely('file:///etc/passwd'), false);
    assert.equal(openedCalls.length, 0);

    assert.equal(openExternalUrlSafely('https://pingup.example.com'), true);
    assert.equal(openedCalls.length, 1);
    assert.equal(openedCalls[0].url, 'https://pingup.example.com/');
    assert.equal(openedCalls[0].target, '_blank');
    assert.equal(openedCalls[0].features, 'noopener,noreferrer');
  });

  it('validates required fields, optional media URLs, and duplicate project names', () => {
    const existing = [
      { id: 'sample-pingup', name: 'PingUp', url: '' },
      { id: 'sample-omnidesk', name: 'OmniDesk', url: '' },
    ];

    const invalid = validateProjectForm(
      {
        name: '  pingup ',
        url: 'javascript:void(0)',
        category: 'React',
        thumbnailUrl: 'ftp://bad.com/a.png',
        logoUrl: 'bad-logo',
      },
      existing,
      null
    );
    assert.equal(invalid.name, 'A project with this name already exists.');
    assert.ok(invalid.url);
    assert.ok(invalid.thumbnailUrl);
    assert.ok(invalid.logoUrl);

    // Editing PingUp with its own name is allowed
    const validEdit = validateProjectForm(
      {
        name: 'PingUp',
        description: 'Messaging app',
        url: 'https://pingup.example.com',
        category: 'Full Stack',
        thumbnailUrl: '',
        logoUrl: '',
      },
      existing,
      'sample-pingup'
    );
    assert.deepEqual(validEdit, {});
  });
});

describe('DevNest Sample Projects & LocalStorage Security', () => {
  beforeEach(() => {
    storageBlocked = false;
    memoryStorage.clear();
  });

  it('seeds the 6 required sample projects with empty URLs on first load', () => {
    const { projects, recovered, unavailable } = loadProjectsFromStorage();
    assert.equal(recovered, false);
    assert.equal(unavailable, false);
    assert.equal(projects.length, 6);
    assert.deepEqual(
      projects.map((p) => p.name),
      [
        'PingUp',
        'DevForge AI',
        'OmniDesk',
        'ClipMaster AI',
        'Smart Agriculture',
        'Smart College',
      ]
    );
    for (const p of projects) {
      assert.equal(p.url, '');
    }
  });

  it('handles corrupted LocalStorage safely and backs up raw payload', () => {
    memoryStorage.set(STORAGE_KEYS.INITIALIZED, 'true');
    memoryStorage.set(STORAGE_KEYS.PROJECTS, '{bad-json!!!');
    const { projects, recovered } = loadProjectsFromStorage();
    assert.equal(recovered, true);
    assert.deepEqual(projects, []);
    assert.equal(
      memoryStorage.get(`${STORAGE_KEYS.PROJECTS}_corrupted_backup`),
      '{bad-json!!!'
    );
  });

  it('handles unavailable LocalStorage gracefully without crashing', () => {
    storageBlocked = true;
    const { projects, unavailable } = loadProjectsFromStorage();
    assert.equal(unavailable, true);
    assert.equal(projects.length, 6);

    const saveResult = saveProjectsToStorage(projects);
    assert.equal(saveResult.ok, false);
    assert.equal(saveResult.errorType, 'unavailable');
  });

  it('persists theme preference and project updates across reloads', () => {
    saveThemePreference('light');
    assert.equal(loadThemePreference(), 'light');
    saveThemePreference('dark');
    assert.equal(loadThemePreference(), 'dark');

    const samples = createInitialSampleProjects();
    samples[0].url = 'https://pingup.example.com/';
    samples[0].lastOpenedAt = new Date().toISOString();
    const saveResult = saveProjectsToStorage(samples);
    assert.equal(saveResult.ok, true);

    const reloaded = loadProjectsFromStorage();
    assert.equal(reloaded.projects[0].url, 'https://pingup.example.com/');
    assert.ok(reloaded.projects[0].lastOpenedAt);
  });

  it('clears all data cleanly without resurrecting samples on refresh', () => {
    loadProjectsFromStorage();
    clearAllProjectsStorage();
    const afterClear = loadProjectsFromStorage();
    assert.equal(afterClear.projects.length, 0);
  });
});

describe('DevNest JSON Export/Import, Prototype Safety & Filtering Logic', () => {
  it('supports full round-trip export and re-import in replace mode', () => {
    const samples = createInitialSampleProjects();
    samples[0].url = 'https://pingup.example.com/';
    const payload = createExportPayload(samples, ['DevOps']);
    const exportedJson = JSON.stringify(payload);

    const reimported = parseAndValidateImportJson(exportedJson, new Set(), []);
    assert.equal(reimported.ok, true);
    assert.equal(reimported.projects.length, 6);
    assert.equal(reimported.projects[0].url, 'https://pingup.example.com/');
    assert.deepEqual(reimported.customCategories, ['DevOps']);
  });

  it('prevents duplicates during merge import and regenerates colliding IDs on replace import', () => {
    const samples = createInitialSampleProjects();
    const payload = createExportPayload(samples, ['DevOps']);
    const existingIds = new Set(['sample-pingup']);
    const existingProjects = [samples[0]];

    const mergeResult = parseAndValidateImportJson(
      JSON.stringify({
        ...payload,
        projects: [
          ...payload.projects,
          { id: 'new-1', name: 'CloudPulse', url: 'https://cloud.example.com' },
          { name: 'Unsafe', url: 'javascript:alert(1)' },
          { name: '' },
        ],
      }),
      existingIds,
      existingProjects
    );

    assert.equal(mergeResult.ok, true);
    assert.equal(mergeResult.duplicateCount, 1);
    assert.equal(mergeResult.skippedCount, 2);
    assert.equal(mergeResult.projects.length, 6);

    const replaceResult = parseAndValidateImportJson(
      JSON.stringify([
        { id: 'dup-id', name: 'Alpha', url: 'https://alpha.example.com' },
        { id: 'dup-id', name: 'Beta', url: 'https://beta.example.com' },
      ]),
      new Set(),
      []
    );
    assert.equal(replaceResult.ok, true);
    assert.equal(replaceResult.projects.length, 2);
    assert.notEqual(
      replaceResult.projects[0].id,
      replaceResult.projects[1].id
    );
  });

  it('rejects forbidden prototype IDs and unsafe image URLs during sanitization', () => {
    const seen = new Set();
    const rec = sanitizeProjectRecord(
      {
        id: '__proto__',
        name: 'Custom App',
        url: 'https://custom.example.com',
        thumbnailUrl: 'javascript:alert(1)',
        logoUrl: 'data:image/svg+xml,<svg onload=alert(1)>',
        category: 'Blockchain',
      },
      seen
    );
    assert.notEqual(rec.id, '__proto__');
    assert.equal(rec.thumbnailUrl, '');
    assert.equal(rec.logoUrl, '');
    assert.equal(rec.url, 'https://custom.example.com/');

    const withCustomIcon = sanitizeProjectRecord(
      {
        id: 'icon-test',
        name: 'Custom Icon App',
        url: 'https://icon.example.com',
        logoUrl: 'data:image/png;base64,AAAA',
        iconKey: 'rocket',
        iconColor: 'cyan',
        category: 'Web Development',
      },
      seen
    );
    assert.equal(withCustomIcon.logoUrl, 'data:image/png;base64,AAAA');
    assert.equal(withCustomIcon.iconKey, 'rocket');
    assert.equal(withCustomIcon.iconColor, 'cyan');

    const badIconForm = validateProjectForm({
      name: 'SVG Icon Blocked',
      url: 'https://svgblock.example.com',
      category: 'React',
      logoUrl: 'data:image/svg+xml,<svg/>',
    });
    assert.ok(badIconForm.logoUrl);

    const pngIconForm = validateProjectForm({
      name: 'PNG Icon Allowed',
      url: 'https://pngok.example.com',
      category: 'React',
      logoUrl: 'data:image/png;base64,AAAA',
    });
    assert.equal(pngIconForm.logoUrl, undefined);

    const categories = getAllAvailableCategories(['DevOps'], [rec]);
    assert.ok(categories.includes('DevOps'));
    assert.ok(categories.includes('Blockchain'));
    assert.ok(categories.length >= DEFAULT_CATEGORIES.length + 2);
  });

  it('computes accurate dashboard metrics and sorting/filtering behavior', () => {
    const samples = createInitialSampleProjects();
    samples[1].status = PROJECT_STATUSES.INACTIVE;
    samples[0].url = 'https://pingup.example.com/';
    samples[2].lastOpenedAt = new Date().toISOString();

    const activeCount = samples.filter(
      (p) => p.status === PROJECT_STATUSES.ACTIVE
    ).length;
    const featuredCount = samples.filter((p) => p.featured).length;
    const configuredCount = samples.filter((p) => Boolean(p.url)).length;

    assert.equal(samples.length, 6);
    assert.equal(activeCount, 5);
    assert.equal(featuredCount, 3);
    assert.equal(configuredCount, 1);

    const byNameAsc = [...samples].sort((a, b) => a.name.localeCompare(b.name));
    assert.equal(byNameAsc[0].name, 'ClipMaster AI');

    const byOldest = [...samples].sort(
      (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)
    );
    assert.equal(byOldest[0].name, 'PingUp');

    const byNewest = [...samples].sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
    );
    assert.equal(byNewest[0].name, 'Smart College');
  });
});

describe('DevNest Phase 5 – Advanced Project Management & Backward Compatibility', () => {
  beforeEach(() => {
    storageBlocked = false;
    memoryStorage.clear();
  });

  it('preserves backward compatibility with legacy LocalStorage records missing Phase 5 fields', () => {
    const legacyRecord = {
      id: 'legacy-1',
      name: 'Legacy App',
      description: 'Pre-Phase-5 record',
      url: 'https://legacy.example.com',
      category: 'React',
      status: 'Active',
      featured: true,
      createdAt: '2025-01-01T00:00:00.000Z',
      updatedAt: '2025-01-01T00:00:00.000Z',
      lastOpenedAt: null,
    };
    memoryStorage.set(STORAGE_KEYS.INITIALIZED, 'true');
    memoryStorage.set(STORAGE_KEYS.PROJECTS, JSON.stringify([legacyRecord]));

    const { projects } = loadProjectsFromStorage();
    assert.equal(projects.length, 1);
    assert.deepEqual(projects[0].tags, []);
    assert.equal(projects[0].favorite, false);
    assert.equal(projects[0].pinned, false);
    assert.equal(projects[0].notes, '');
    assert.equal(projects[0].colorLabel, '');
  });

  it('sanitizes tags, statuses, color labels, and notes safely', () => {
    const tags = sanitizeTags([
      ' React ',
      'react',
      'SaaS',
      '',
      'A'.repeat(40),
      ...Array.from({ length: 15 }, (_, i) => `tag-${i}`),
    ]);
    assert.equal(tags.length, 12);
    assert.equal(tags[0], 'React');
    assert.equal(tags[1], 'SaaS');
    assert.equal(tags[2].length, 24);

    assert.equal(normalizeStatus(PROJECT_STATUSES.IN_PROGRESS), 'In Progress');
    assert.equal(normalizeStatus(PROJECT_STATUSES.ARCHIVED), 'Archived');
    assert.equal(normalizeStatus('UnknownStatus'), 'Active');

    assert.equal(normalizeColorLabel('indigo'), 'indigo');
    assert.equal(normalizeColorLabel('neon-pink'), '');

    const errors = validateProjectForm({
      name: 'Notes Check',
      url: 'https://notes.example.com',
      category: 'React',
      notes: 'x'.repeat(2005),
      tags: Array.from({ length: 13 }, (_, i) => `t${i}`),
    });
    assert.ok(errors.notes);
    assert.ok(errors.tags);
  });

  it('persists view mode preference and Phase 5 fields across JSON export/import', () => {
    assert.equal(loadViewModePreference(), 'icons');
    saveViewModePreference('list');
    assert.equal(loadViewModePreference(), 'list');
    saveViewModePreference('grid');
    assert.equal(loadViewModePreference(), 'grid');
    saveViewModePreference('icons');
    assert.equal(loadViewModePreference(), 'icons');

    const seen = new Set();
    const richProject = sanitizeProjectRecord(
      {
        id: 'rich-1',
        name: 'Rich Project',
        description: 'Full Phase 5 fields',
        url: 'https://rich.example.com',
        category: 'Full Stack',
        status: PROJECT_STATUSES.IN_PROGRESS,
        featured: true,
        favorite: true,
        pinned: true,
        tags: ['SaaS', 'TypeScript'],
        notes: 'Deploy via Vercel.',
        colorLabel: 'cyan',
      },
      seen
    );

    const payload = createExportPayload([richProject], []);
    const reimported = parseAndValidateImportJson(
      JSON.stringify(payload),
      new Set(),
      []
    );
    assert.equal(reimported.ok, true);
    assert.equal(reimported.projects[0].favorite, true);
    assert.equal(reimported.projects[0].pinned, true);
    assert.equal(reimported.projects[0].colorLabel, 'cyan');
    assert.equal(reimported.projects[0].notes, 'Deploy via Vercel.');
    assert.deepEqual(reimported.projects[0].tags, ['SaaS', 'TypeScript']);
    assert.equal(reimported.projects[0].status, 'In Progress');
  });
});

describe('DevNest Phase 6 – Backup, CSV Export & Individual Project Export', () => {
  beforeEach(() => {
    storageBlocked = false;
    memoryStorage.clear();
  });

  it('exports and re-imports actual sample projects via JSON with duplicate ID detection', () => {
    const { projects: samples } = loadProjectsFromStorage();
    assert.equal(samples.length, 6);
    assert.ok(getLocalStorageUsageBytes() > 0);

    const fullBackupJson = JSON.stringify(
      createExportPayload(samples, ['Platform'])
    );

    // Merge import of same sample backup skips all 6 duplicate IDs cleanly
    const existingIds = new Set(samples.map((p) => p.id));
    const mergeSummary = parseAndValidateImportJson(
      fullBackupJson,
      existingIds,
      samples
    );
    assert.equal(mergeSummary.ok, true);
    assert.equal(mergeSummary.totalRead, 6);
    assert.equal(mergeSummary.importedCount, undefined); // projects.length is 0
    assert.equal(mergeSummary.projects.length, 0);
    assert.equal(mergeSummary.duplicateIdCount, 6);
    assert.equal(mergeSummary.duplicateCount, 6);

    // Replace import of same sample backup restores all 6 sample projects
    const replaceSummary = parseAndValidateImportJson(
      fullBackupJson,
      new Set(),
      []
    );
    assert.equal(replaceSummary.ok, true);
    assert.equal(replaceSummary.projects.length, 6);
    assert.equal(replaceSummary.projects[0].name, 'PingUp');
  });

  it('exports individual project JSON and supports importing it back', () => {
    const samples = createInitialSampleProjects();
    samples[0].url = 'https://pingup.example.com';
    const singlePayload = createSingleProjectExportPayload(samples[0]);
    const singleJson = JSON.stringify(singlePayload);

    const imported = parseAndValidateImportJson(singleJson, new Set(), []);
    assert.equal(imported.ok, true);
    assert.equal(imported.projects.length, 1);
    assert.equal(imported.projects[0].name, 'PingUp');
    assert.equal(imported.projects[0].url, 'https://pingup.example.com/');
  });

  it('exports actual sample projects to CSV with quoting and formula-injection protection', () => {
    const samples = createInitialSampleProjects();
    samples[0].url = 'https://pingup.example.com/';
    samples[0].notes = '=HYPERLINK("https://evil.test","Click"), "quoted"';

    const csv = serializeProjectsToCsv(samples);
    const lines = csv.split('\r\n');
    assert.equal(lines.length, 7); // 1 header + 6 sample projects
    assert.ok(lines[0].startsWith('ID,Name,Description,URL,Category,Status'));
    assert.ok(lines[1].includes('PingUp'));
    assert.ok(lines[1].includes('Realtime; Video; Chat'));
    // Verify spreadsheet formula prefix was neutralized with leading single quote
    assert.ok(lines[1].includes("\"'=HYPERLINK("));
    assert.ok(lines[1].includes('""quoted""'));
    assert.ok(csv.includes('DevForge AI'));
    assert.ok(csv.includes('Smart College'));
  });
});

describe('DevNest Phase 7 – Developer Profile & Portfolio Features', () => {
  beforeEach(() => {
    storageBlocked = false;
    memoryStorage.clear();
  });

  it('starts with an empty developer profile without invented details and persists owner edits', () => {
    const empty = loadProfileFromStorage();
    assert.equal(empty.fullName, '');
    assert.equal(empty.bio, '');
    assert.equal(empty.githubUrl, '');
    assert.equal(empty.linkedinUrl, '');
    assert.deepEqual(empty.skills, []);

    saveProfileToStorage({
      fullName: 'Alex Developer',
      headline: 'Frontend Engineer',
      bio: 'Building React web apps.',
      githubUrl: 'https://github.com/alex',
      linkedinUrl: 'https://linkedin.com/in/alex',
      skills: ['React', 'react', 'Bootstrap 5'],
    });

    const loaded = loadProfileFromStorage();
    assert.equal(loaded.fullName, 'Alex Developer');
    assert.equal(loaded.githubUrl, 'https://github.com/alex');
    assert.equal(loaded.linkedinUrl, 'https://linkedin.com/in/alex');
    assert.deepEqual(loaded.skills, ['React', 'Bootstrap 5']);

    clearProfileStorage();
    assert.equal(loadProfileFromStorage().fullName, '');
  });

  it('validates uploaded profile image files and rejects unsafe SVG data URLs', () => {
    assert.equal(
      validateImageFile({ type: 'image/png', size: 200 * 1024 }).ok,
      true
    );
    assert.equal(
      validateImageFile({ type: 'image/svg+xml', size: 1024 }).ok,
      false
    );
    assert.equal(
      validateImageFile({ type: 'image/jpeg', size: 2 * 1024 * 1024 }).ok,
      false
    );

    const safePng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB';
    assert.equal(parseSafeImageSource(safePng), safePng);
    assert.equal(
      parseSafeImageSource('data:image/svg+xml;base64,PHN2Zz4='),
      null
    );
    assert.equal(parseSafeImageSource('javascript:alert(1)'), null);

    const profileErrors = validateProfileForm({
      githubUrl: 'javascript:alert(1)',
      linkedinUrl: 'ftp://linkedin.com/in/test',
    });
    assert.ok(profileErrors.githubUrl);
    assert.ok(profileErrors.linkedinUrl);
  });

  it('validates and preserves portfolio fields (repoUrl, technologies, highlights, screenshots)', () => {
    const invalidForm = validateProjectForm({
      name: 'Portfolio App',
      url: 'https://demo.example.com',
      repoUrl: 'javascript:alert(1)',
      category: 'React',
      screenshots: ['ftp://bad.example.com/1.png'],
    });
    assert.ok(invalidForm.repoUrl);
    assert.ok(invalidForm.screenshots);

    const seen = new Set();
    const record = sanitizeProjectRecord(
      {
        id: 'port-1',
        name: 'Portfolio App',
        url: 'https://demo.example.com',
        repoUrl: 'https://github.com/user/portfolio',
        technologies: ['React', 'Vite', 'react'],
        highlights: ['Fast static site', 'Accessible UI'],
        screenshots: [
          'https://cdn.example.com/s1.png',
          'data:image/svg+xml;base64,PHN2Zz4=',
        ],
      },
      seen
    );

    assert.equal(record.repoUrl, 'https://github.com/user/portfolio');
    assert.deepEqual(record.technologies, ['React', 'Vite']);
    assert.deepEqual(record.highlights, ['Fast static site', 'Accessible UI']);
    assert.deepEqual(record.screenshots, ['https://cdn.example.com/s1.png']);
  });
});

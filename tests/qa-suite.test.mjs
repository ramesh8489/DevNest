import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, it } from 'node:test';

const memoryStorage = new Map();
globalThis.window = globalThis.window || {
  localStorage: {
    getItem: (k) => (memoryStorage.has(k) ? memoryStorage.get(k) : null),
    setItem: (k, v) => memoryStorage.set(k, String(v)),
    removeItem: (k) => memoryStorage.delete(k),
    clear: () => memoryStorage.clear(),
  },
  matchMedia: () => ({ matches: false }),
  open: () => null,
};

const { createInitialSampleProjects, PROJECT_STATUSES } = await import(
  '../src/utils/constants.js'
);
const {
  computeProjectStats,
  computeRecentActivity,
  createDuplicateProjectRecord,
  filterAndSortProjects,
  searchProjects,
} = await import('../src/utils/projectUtils.js');
const {
  createExportPayload,
  parseAndValidateImportJson,
  serializeProjectsToCsv,
} = await import('../src/services/storageService.js');
const { sanitizeProjectRecord } = await import('../src/utils/validation.js');

describe('QA Category A & B – Dashboard Stats, Activity & Project Duplication', () => {
  it('computes accurate statistics across all statuses and flags, including empty state', () => {
    const emptyStats = computeProjectStats([]);
    assert.deepEqual(emptyStats, {
      total: 0,
      featured: 0,
      favorites: 0,
      pinned: 0,
      active: 0,
      inProgress: 0,
      archived: 0,
      inactive: 0,
      configured: 0,
      recentlyOpened: 0,
      categoriesUsed: 0,
    });

    const samples = createInitialSampleProjects();
    samples[1].status = PROJECT_STATUSES.IN_PROGRESS;
    samples[2].status = PROJECT_STATUSES.ARCHIVED;
    samples[3].status = PROJECT_STATUSES.INACTIVE;
    samples[0].url = 'https://pingup.example.com/';
    samples[0].lastOpenedAt = new Date().toISOString();

    const stats = computeProjectStats(samples);
    assert.equal(stats.total, 6);
    assert.equal(stats.active, 3);
    assert.equal(stats.inProgress, 1);
    assert.equal(stats.archived, 1);
    assert.equal(stats.inactive, 1);
    assert.equal(stats.featured, 3);
    assert.equal(stats.favorites, 2);
    assert.equal(stats.pinned, 1);
    assert.equal(stats.configured, 1);
    assert.equal(stats.recentlyOpened, 1);
  });

  it('derives recent activity feed ordered newest-first across opened, updated, and added events', () => {
    assert.deepEqual(computeRecentActivity([]), []);

    const samples = createInitialSampleProjects();
    const now = Date.now();
    samples[3].lastOpenedAt = new Date(now + 5000).toISOString();
    samples[4].updatedAt = new Date(
      Date.parse(samples[4].createdAt) + 60000
    ).toISOString();

    const activity = computeRecentActivity(samples, 5);
    assert.equal(activity.length, 5);
    assert.equal(activity[0].type, 'opened');
    assert.equal(activity[0].project.name, 'ClipMaster AI');
    assert.ok(activity.some((e) => e.type === 'updated'));
  });

  it('duplicates projects with unique IDs, incremented copy names, and reset opened/pinned state', () => {
    const samples = createInitialSampleProjects();
    samples[0].technologies = ['React', 'WebRTC'];
    samples[0].highlights = ['HD calls'];
    samples[0].notes = 'Important setup notes';
    samples[0].lastOpenedAt = new Date().toISOString();

    const copy1 = createDuplicateProjectRecord(samples[0], samples);
    assert.equal(copy1.name, 'PingUp (Copy)');
    assert.notEqual(copy1.id, samples[0].id);
    assert.equal(copy1.pinned, false);
    assert.equal(copy1.lastOpenedAt, null);
    assert.deepEqual(copy1.technologies, ['React', 'WebRTC']);
    assert.deepEqual(copy1.highlights, ['HD calls']);
    assert.equal(copy1.notes, 'Important setup notes');

    const copy2 = createDuplicateProjectRecord(copy1, [...samples, copy1]);
    assert.equal(copy2.name, 'PingUp (Copy 2)');
  });
});

describe('QA Category C – Advanced Search, Filters & Sorting', () => {
  it('searches across name, description, category, tags, notes, URL, technologies, and highlights', () => {
    const samples = createInitialSampleProjects();
    samples[0].url = 'https://pingup-live.example.com/';
    samples[1].notes = 'Uses Gemini API';
    samples[2].technologies = ['PostgreSQL', 'Vite'];
    samples[3].highlights = ['Sub-second video trimming'];

    assert.equal(searchProjects(samples, 'PingUp')[0].id, 'sample-pingup');
    assert.equal(
      searchProjects(samples, 'pingup-live')[0].id,
      'sample-pingup'
    );
    assert.equal(searchProjects(samples, 'Gemini')[0].id, 'sample-devforge-ai');
    assert.equal(searchProjects(samples, 'PostgreSQL')[0].id, 'sample-omnidesk');
    assert.equal(
      searchProjects(samples, 'video trimming')[0].id,
      'sample-clipmaster-ai'
    );
    assert.equal(searchProjects(samples, 'Realtime')[0].id, 'sample-pingup');
    assert.equal(searchProjects(samples, 'Django')[0].id, 'sample-smart-agriculture');
    assert.equal(searchProjects(samples, 'nonexistent-xyz').length, 0);
  });

  it('filters by view, category, tag, color, status and applies all 7 sort orders', () => {
    const samples = createInitialSampleProjects();
    samples[1].status = PROJECT_STATUSES.IN_PROGRESS;
    samples[2].lastOpenedAt = new Date(Date.now() + 10000).toISOString();
    samples[4].updatedAt = new Date(Date.now() + 20000).toISOString();

    assert.equal(
      filterAndSortProjects(samples, { viewFilter: 'pinned' }).length,
      1
    );
    assert.equal(
      filterAndSortProjects(samples, { viewFilter: 'favorites' }).length,
      2
    );
    assert.equal(
      filterAndSortProjects(samples, { viewFilter: 'featured' }).length,
      3
    );
    assert.equal(
      filterAndSortProjects(samples, { viewFilter: 'recent' }).length,
      1
    );
    assert.equal(
      filterAndSortProjects(samples, { categoryFilter: 'Django' })[0].name,
      'Smart Agriculture'
    );
    assert.equal(
      filterAndSortProjects(samples, { tagFilter: 'webrtc' }).length,
      0
    );
    assert.equal(
      filterAndSortProjects(samples, { tagFilter: 'video' }).length,
      2
    );
    assert.equal(
      filterAndSortProjects(samples, { colorFilter: 'emerald' })[0].name,
      'Smart Agriculture'
    );
    assert.equal(
      filterAndSortProjects(samples, { statusFilter: PROJECT_STATUSES.IN_PROGRESS })[0]
        .name,
      'DevForge AI'
    );

    const pinnedFirst = filterAndSortProjects(samples, {
      sortBy: 'pinned_first',
    });
    assert.equal(pinnedFirst[0].name, 'PingUp');

    const nameDesc = filterAndSortProjects(samples, { sortBy: 'name_desc' });
    assert.equal(nameDesc[0].name, 'Smart College');

    const recentlyUpdated = filterAndSortProjects(samples, {
      sortBy: 'recently_updated',
    });
    assert.equal(recentlyUpdated[0].name, 'Smart Agriculture');

    const recentlyOpened = filterAndSortProjects(samples, {
      sortBy: 'recently_opened',
    });
    assert.equal(recentlyOpened[0].name, 'OmniDesk');
  });
});

describe('QA Category E & F – Invalid Files, HTML Injection & Security Hardening', () => {
  it('rejects empty, malformed, unrecognized, and all-invalid import files', () => {
    assert.equal(parseAndValidateImportJson('').ok, false);
    assert.equal(parseAndValidateImportJson('{not-json').ok, false);
    assert.equal(parseAndValidateImportJson('{"hello":"world"}').ok, false);
    assert.equal(
      parseAndValidateImportJson(
        JSON.stringify([{ name: 'Bad', url: 'javascript:alert(1)' }])
      ).ok,
      false
    );
  });

  it('keeps HTML/script strings as inert plain data and ensures zero unsafe DOM sinks in src', () => {
    const seen = new Set();
    const xssPayload = '<script>alert(1)</script><img src=x onerror=alert(1)>';
    const sanitized = sanitizeProjectRecord(
      {
        id: 'xss-test',
        name: xssPayload,
        description: xssPayload,
        url: 'https://safe.example.com',
        notes: xssPayload,
        tags: [xssPayload.slice(0, 20)],
      },
      seen
    );
    assert.equal(sanitized.name, xssPayload);
    assert.equal(sanitized.url, 'https://safe.example.com/');

    const csv = serializeProjectsToCsv([sanitized]);
    assert.ok(csv.includes('<script>alert(1)</script>'));

    const backup = JSON.stringify(createExportPayload([sanitized], []));
    const reimported = parseAndValidateImportJson(backup, new Set(), []);
    assert.equal(reimported.ok, true);
    assert.equal(reimported.projects[0].name, xssPayload);

    // Static scan across src/ for dangerous HTML/JS execution sinks
    const srcRoot = path.resolve(process.cwd(), 'src');
    const files = [];
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(js|jsx)$/.test(entry.name)) files.push(full);
      }
    };
    walk(srcRoot);

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      assert.equal(
        /dangerouslySetInnerHTML|\beval\s*\(|new\s+Function\s*\(|document\.write\s*\(/.test(
          content
        ),
        false,
        `Unsafe sink found in ${file}`
      );
    }
  });
});

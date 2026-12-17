# DevNest – Your Personal Project Hub

**All Your Projects. One Place.**

DevNest is a frontend-only React.js SaaS dashboard and developer portfolio hub for organizing, searching, launching, and backing up all of your personal projects from a single browser workspace—with zero backend required.

---

## Key Features

- **Dashboard Overview:** Live KPI metrics (Total, Featured, Active, Categories), Recent Activity feed, Recently Opened projects, Recently Added projects, and instant search.
- **Project Management:** Create, edit, duplicate, delete (with confirmation), pin, favorite, and feature projects. Supports **Grid** and **List** layouts, **Color Labels**, **Tags**, **Project Notes**, **Technologies Used**, **Highlights**, **Screenshots**, **Live Demo URL**, and **GitHub Repository URL**.
- **Search, Filtering & Sorting:** Instant navbar search and multi-criteria filtering by keyword, view (`All`, `Pinned`, `Featured`, `Favorites`, `Recently Opened`), category (built-in + custom), tag, color label, and status (`Active`, `In Progress`, `Inactive`, `Archived`), with 7 sort modes.
- **Developer Portfolio & Public Preview:** Configure your name, headline, bio, avatar image (validated PNG/JPG/WebP/GIF upload), GitHub/LinkedIn/Website links, and skills, then share or inspect the distraction-free **Public Portfolio Preview** (`/portfolio/preview`).
- **Backup & Data Management:** Export all projects as **JSON** or spreadsheet-safe **CSV**, download individual projects as JSON, and import backups using **Merge** (duplicate ID/name protection) or **Replace** (confirmation required).
- **Theme & Accessibility:** Persistent Dark/Light modes, modal focus trapping, skip-to-content navigation, ARIA live regions, `:focus-visible` outlines, and responsive layouts from `320px` mobile to `1920px+` desktop.
- **Installable PWA & Offline Shell:** Installable on desktop and mobile via Web App Manifest (`manifest.webmanifest`) and Service Worker (`sw.js`) with offline app-shell caching, update-ready banner (`SKIP_WAITING`), and strict same-origin caching (external project websites are never cached).

---

## Tech Stack

- **Frontend:** React 19, React Router DOM 7
- **UI & Icons:** Bootstrap 5, Custom CSS3 (`theme.css`), Lucide React
- **Build Tool:** Vite 6
- **Persistence:** Browser `localStorage` (100% client-side)

---

## Installation

Prerequisites: **Node.js `>= 20.15.1`** (Node `>= 20.19.0` or `>= 22.12.0` recommended if running `oxlint`) and **npm**.

```bash
git clone <your-repository-url>
cd DevNest
npm install
```

---

## Development

Start the local Vite development server with hot module replacement:

```bash
npm run dev
```

Open `http://localhost:5173/` in your browser.

Run the automated test suite (`node:test`):

```bash
npm test
```

---

## Production Build

Create an optimized, code-split production bundle in `dist/`:

```bash
npm run build
```

Preview the production build locally before deploying:

```bash
npm run preview
```

---

## LocalStorage Data Handling

DevNest stores all data locally in your browser via `window.localStorage`—nothing is sent to external servers:

| LocalStorage Key | Purpose |
|---|---|
| `devnest_projects_v1` | Saved project records (URLs, tags, notes, timestamps, flags, portfolio fields) |
| `devnest_projects_v1_corrupted_backup` | Automatic raw backup if corrupted JSON is ever encountered on startup |
| `devnest_profile_v1` | Developer portfolio profile, social links, skills, and uploaded raster avatar |
| `devnest_custom_categories_v1` | User-created custom project categories |
| `devnest_theme_v1` | Theme preference (`dark` or `light`) |
| `devnest_view_mode_v1` | Projects layout preference (`grid` or `list`) |
| `devnest_initialized_v1` | Tracks initial starter sample seeding |

- **Corrupted Storage Safety:** Unreadable JSON is backed up automatically and safely reset with a user warning banner rather than crashing.
- **Unavailable / Quota Handling:** If `localStorage` is blocked or full, DevNest alerts the user without crashing the UI.
- **Backward Compatibility:** Legacy records missing newer fields (tags, notes, favorites, portfolio arrays) are automatically upgraded with safe defaults when loaded.

---

## JSON Backup, CSV Export & Restore

Navigate to **Settings** (`/settings`) to manage backups:

1. **Export All Projects (JSON):** Downloads `devnest-backup-YYYY-MM-DD.json` containing all projects and custom categories.
2. **Export Project Details (CSV):** Downloads `devnest-projects-YYYY-MM-DD.csv` formatted with RFC 4180 quoting and formula-injection neutralization (`=`, `+`, `-`, `@` prefixes escaped).
3. **Download Individual Project:** Export any single project as `<slug>-devnest.json` from Settings or the Project Details modal.
4. **Import Projects (JSON):**
   - **Merge with existing:** Validates each record (`http://`/`https:` URLs only, max `5 MB` file) and skips duplicates matching existing IDs or project names.
   - **Replace all:** Pre-validates the backup and prompts for confirmation before overwriting existing workspace data.
   - Displays a detailed **Import Summary** (records read, imported, duplicates skipped, invalid items skipped, custom categories added).

---

## Security Model

- **Strict URL Validation:** Only `http:` and `https:` protocols are accepted for project URLs, repository URLs, social links, thumbnails, logos, and external screenshots (`javascript:`, `data:`, `file:`, `ftp:`, control characters, and `> 2048`-char URLs are rejected).
- **Safe External Links:** External links open with `target="_blank"` and `rel="noopener noreferrer"` (`window.opener = null`).
- **Image Upload Safety:** Profile and screenshot uploads allow only raster MIME types (`image/png`, `image/jpeg`, `image/webp`, `image/gif`) up to `1.5 MB` and explicitly block `image/svg+xml` data URLs.
- **XSS / Code Execution Prevention:** No `eval()`, `new Function()`, or `dangerouslySetInnerHTML` anywhere in `src/`; reserved prototype keys (`__proto__`, `constructor`, `prototype`) are blocked as project IDs.

---

## Deployment (Free Static Hosting)

Because DevNest is a 100% static Single-Page Application (SPA), it deploys cleanly on free static hosts with SPA routing already pre-configured:

### 1. Vercel (Recommended)

`vercel.json` is included with SPA rewrites and security headers.

- **Via Vercel Dashboard:** Import your Git repository -> Framework Preset: **Vite** -> Build Command: `npm run build` -> Output Directory: `dist` -> Deploy.
- **Via Vercel CLI:**
  ```bash
  npm install -g vercel
  vercel --prod
  ```

### 2. Netlify

`public/_redirects` (`/* /index.html 200`) is automatically copied to `dist/_redirects`.

- **Via Netlify Dashboard:** Connect Git repository -> Build command: `npm run build` -> Publish directory: `dist` -> Deploy.
- **Via Netlify CLI:**
  ```bash
  npm run build
  npx netlify-cli deploy --prod --dir=dist
  ```

### 3. GitHub Pages

`public/404.html` and `index.html` include a same-origin SPA redirect fallback, and `vite.config.js` supports `VITE_BASE_PATH`.

- **User/Organization Root Site (`https://<username>.github.io/`):**
  ```bash
  npm run build
  ```
  Deploy the `dist/` folder to your `gh-pages` branch (or GitHub Actions Pages workflow).
- **Project Subpath Site (`https://<username>.github.io/<repo-name>/`):**
  Build with `VITE_BASE_PATH` set to your repository subpath:
  ```bash
  # Linux / macOS
  VITE_BASE_PATH=/DevNest/ npm run build

  # Windows PowerShell
  $env:VITE_BASE_PATH="/DevNest/"; npm run build
  ```
  Then publish the generated `dist/` directory via GitHub Pages (GitHub Actions `actions/deploy-pages` or `gh-pages` branch).

---

## Project Structure

```text
DevNest/
├── public/
│   ├── icons/                 # PWA PNG icons (192x192, 512x512, maskable, apple-touch)
│   ├── 404.html               # GitHub Pages SPA redirect fallback
│   ├── _redirects             # Netlify SPA rewrite rule
│   ├── favicon.svg            # Application favicon
│   ├── manifest.webmanifest   # Web App Manifest for PWA installation
│   └── sw.js                  # Service Worker (build-injected precache, same-origin only)
├── src/
│   ├── components/            # Reusable UI, modals, cards, navbar, sidebar
│   ├── hooks/                 # useProjects, useProfile, useTheme, useToast, useFocusTrap
│   ├── layouts/               # DashboardLayout shell
│   ├── pages/                 # Dashboard, Projects, Categories, Portfolio, Settings, NotFound
│   ├── services/              # LocalStorage, JSON/CSV serialization, import validation
│   ├── styles/                # Dark/Light theme tokens, responsive & accessibility CSS
│   ├── utils/                 # Constants, validation, projectUtils, categoryUtils, dateUtils
│   ├── App.jsx                # Lazy-loaded routes and workspace state orchestration
│   └── main.jsx               # Entry point with Bootstrap 5 & ErrorBoundary
├── tests/
│   ├── core.test.mjs          # Validation, storage, backup, and Phase 5–7 unit tests
│   └── qa-suite.test.mjs      # Phase 9 QA suite across stats, search/sort, and security
├── index.html
├── package.json
├── vercel.json                # Vercel SPA rewrites and security headers
└── vite.config.js             # Vite build & Rollup chunking configuration
```

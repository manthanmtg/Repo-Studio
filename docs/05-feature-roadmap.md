# RepoStudio — Feature Implementation Roadmap

## Version 1 — Core Repository Browsing

### Phase 1A: Foundation

- [ ] Project scaffolding (Next.js + Tailwind + TypeScript)
- [ ] Application shell layout (TopNav, Sidebar, StatusBar, MainView)
- [ ] Zustand stores (repo-store, ui-store)
- [ ] Git execution engine (`lib/git/executor.ts`) — safe `child_process` wrapper
- [ ] Git output parsers (`lib/git/parser.ts`)
- [ ] Git service layer (`lib/git/service.ts`)
- [ ] Repository registry (`lib/repo-registry.ts`)
- [ ] LRU cache layer (`lib/cache.ts`)
- [ ] TypeScript types for git data models

### Phase 1B: Repository Management

- [ ] Add repository via folder path
- [ ] Repository registry (JSON-based persistence)
- [ ] `GET /api/repos` endpoint
- [ ] `POST /api/repos` endpoint (validate `.git` exists)
- [ ] `DELETE /api/repos/[repoId]` endpoint
- [ ] Landing page — list of repositories / empty state
- [ ] Repository tabs (open, close, switch)
- [ ] Tab persistence in `localStorage`

### Phase 1C: File Browser

- [ ] `GET /api/tree` endpoint (uses `git ls-tree`)
- [ ] File tree component (recursive, lazy-loaded)
- [ ] File/folder icons by type
- [ ] Folder expand/collapse
- [ ] Breadcrumb navigation
- [ ] Route: `/repo/[repoId]/tree/[branch]/[...path]`

### Phase 1D: File Viewer

- [ ] `GET /api/blob` endpoint (uses `git show`)
- [ ] Monaco Editor integration (read-only)
- [ ] Syntax highlighting (auto-detect language)
- [ ] Line numbers + minimap
- [ ] File header (path, size, language, line count)
- [ ] Binary file detection
- [ ] Raw view / copy content
- [ ] Route: `/repo/[repoId]/blob/[branch]/[...path]`

### Phase 1E: Commit History

- [ ] `GET /api/commits` endpoint (uses `git log`, paginated)
- [ ] Commit list component (50 per page)
- [ ] Author filter
- [ ] Pagination (load more)
- [ ] Route: `/repo/[repoId]/commits/[branch]`

### Phase 1F: Commit Details & Diff

- [ ] `GET /api/commit` endpoint (commit metadata + changed files)
- [ ] `GET /api/diff` endpoint (file diff for a commit)
- [ ] Commit detail component (metadata + file list)
- [ ] Diff viewer — unified mode
- [ ] Diff viewer — split mode (Monaco Diff Editor)
- [ ] Syntax highlighting in diffs
- [ ] Large diff collapsing
- [ ] Route: `/repo/[repoId]/commit/[hash]`

---

## Version 2 — Advanced Git Exploration

### Phase 2A: Blame View

- [ ] `GET /api/blame` endpoint (uses `git blame --line-porcelain`)
- [ ] Blame annotations (author, hash, date per line)
- [ ] Color coding by commit recency
- [ ] Hover tooltip with full commit info
- [ ] Click hash → commit detail
- [ ] Route: `/repo/[repoId]/blame/[branch]/[...path]`

### Phase 2B: File History

- [ ] `GET /api/commits` with `path` filter
- [ ] File history component (commit list scoped to file)
- [ ] Accessible from file viewer "History" action

### Phase 2C: Branch Explorer

- [ ] `GET /api/branches` endpoint
- [ ] Branch list component
- [ ] Current branch indicator
- [ ] Last commit + commit age per branch
- [ ] Branch compare view (diff between branches)
- [ ] Route: `/repo/[repoId]/branches`

### Phase 2D: Tag Explorer

- [ ] `GET /api/tags` endpoint
- [ ] Tag list component
- [ ] Click tag → commit detail
- [ ] Route: `/repo/[repoId]/tags`

### Phase 2E: Branch Switcher

- [ ] Branch dropdown in sidebar
- [ ] Switch branch → reload file tree, reset navigation
- [ ] Persist active branch per repo

---

## Version 3 — Search, Insights & Polish

### Phase 3A: Repository Search

- [ ] Ripgrep integration (`lib/search.ts`)
- [ ] `GET /api/search` endpoint (file / text / commit)
- [ ] Search UI — type selector + input
- [ ] Search results — grouped by type
- [ ] Click result → navigate to file/commit
- [ ] Route: `/repo/[repoId]/search`

### Phase 3B: Insights Dashboard

- [ ] `GET /api/insights/activity` endpoint
- [ ] `GET /api/insights/contributors` endpoint
- [ ] `GET /api/insights/churn` endpoint
- [ ] Commit activity chart (bar/line)
- [ ] Top contributors list
- [ ] File churn table
- [ ] Route: `/repo/[repoId]/insights`

### Phase 3C: Command Palette

- [ ] `cmdk` integration
- [ ] Cmd + K trigger
- [ ] Commands: open repo, switch branch, search, navigate
- [ ] Fuzzy matching
- [ ] Keyboard navigation

### Phase 3D: Keyboard Shortcuts

- [ ] `t` — file finder
- [ ] `b` — branch switcher
- [ ] `c` — commit history
- [ ] `g g` — go to repo root
- [ ] `Cmd + K` — command palette

### Phase 3E: Polish & Performance

- [ ] Error handling (corrupted repos, binary files, detached HEAD)
- [ ] Error UI components
- [ ] Loading skeletons across all views
- [ ] Performance testing with large repos (100k+ commits, 100k+ files)
- [ ] Cache tuning
- [ ] Session persistence (all tabs, preferences, last viewed files)
- [ ] Dark mode / theme support

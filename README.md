# RepoStudio

A local-first, GitHub-style Git repository explorer built with Next.js. Browse your local Git repos with a rich UI — file trees, code viewing, blame, diffs, search, insights, and more — all without leaving your machine.

![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)
![TailwindCSS](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss)
![License](https://img.shields.io/badge/License-MIT-green)

---

## Features

### Core Browsing
- **File Tree** — Recursive, lazy-loaded directory browser with file-type icons
- **Code Viewer** — Monaco Editor with syntax highlighting, line numbers, minimap
- **Blame View** — Per-line git blame with color-coded recency and commit tooltips
- **Commit History** — Paginated, virtualized commit list with author and date info
- **Commit Detail** — Full metadata, parent links, and inline diff viewer
- **Diff Viewer** — Unified and split (Monaco Diff Editor) modes with syntax highlighting

### Advanced Git
- **Branch Explorer** — All branches with last commit info and compare links
- **Tag Explorer** — Tag list with messages and commit links
- **Branch Switcher** — Quick branch switching from the sidebar
- **Branch Compare** — Side-by-side diff between any two branches

### Search & Discovery
- **Text Search** — `git grep` powered with context lines, match highlighting, and regex toggle
- **File Search** — Fuzzy file name matching with scoring (exact, starts-with, contains, fuzzy)
- **Commit Search** — Search commit messages with `git log --grep`
- **Sidebar Quick Search** — Fuzzy file finder below the branch switcher

### Insights
- **Commit Activity** — Bar chart of commits over the last year
- **Top Contributors** — Ranked list with commit counts
- **File Churn** — Most frequently changed files

### Polish
- **Command Palette** — `⌘K` powered by cmdk with fuzzy matching
- **Keyboard Shortcuts** — `t` (files), `c` (commits), `s` (search), `i` (insights), `gg` (root)
- **Dark / Light Mode** — Theme toggle with Monaco Editor sync
- **Settings Modal** — `⌘,` for preferences
- **Loading Skeletons** — Shimmer placeholders for every view
- **Error Boundaries** — Graceful error handling with retry actions
- **Virtualized Lists** — Smooth scrolling for large commit histories

---

## Tech Stack

| Layer            | Technology                  |
| ---------------- | --------------------------- |
| Framework        | Next.js 15 (App Router)     |
| UI               | React 19 + TailwindCSS 4    |
| Language         | TypeScript 5                |
| Code Editor      | Monaco Editor               |
| Syntax Highlight | Shiki                       |
| State            | Zustand                     |
| Command Palette  | cmdk                        |
| Git Interaction  | Node.js `child_process`     |
| Caching          | LRU Cache (in-memory)       |
| Virtualization   | @tanstack/react-virtual     |
| File Icons       | react-file-icon             |
| Icons            | Lucide React                |

---

## Getting Started

### Prerequisites

- **Node.js** 18+
- **pnpm** (recommended) or npm/yarn
- **Git** installed and available in PATH

### Install

```bash
git clone https://github.com/your-username/RepoStudio.git
cd RepoStudio
pnpm install
```

### Run

```bash
pnpm dev
```

Open [http://localhost:4545](http://localhost:4545) in your browser.

### Build

```bash
pnpm build
pnpm start
```

---

## Usage

1. **Add a repository** — Click the `+` button in the top nav and provide the absolute path to a local Git repo (e.g. `/Users/you/projects/my-app`).
2. **Browse files** — Click through the file tree or use the sidebar search (`t` shortcut) to jump to any file.
3. **View code** — Click a file to open it in the Monaco-powered viewer. Use the "Blame" and "History" actions in the file header.
4. **Explore commits** — Navigate to Commits in the sidebar to see the full history. Click any commit for diffs.
5. **Search** — Use the Search page (`s` shortcut) for text, file, or commit search. Toggle regex mode for text search.
6. **Compare branches** — Go to Branches, then click "Compare" on any branch to see the diff against the current branch.
7. **Insights** — Visit the Insights page for commit activity charts, top contributors, and file churn data.
8. **Command Palette** — Press `⌘K` to quickly navigate anywhere.

---

## Project Structure

```
src/
├── app/                        # Next.js App Router
│   ├── page.tsx                # Landing page (repo list)
│   ├── repo/[repoId]/          # All repo views
│   │   ├── blob/               # File viewer
│   │   ├── blame/              # Blame view
│   │   ├── tree/               # Directory browser
│   │   ├── commits/            # Commit history
│   │   ├── commit/[hash]/      # Commit detail + diffs
│   │   ├── branches/           # Branch explorer
│   │   ├── tags/               # Tag explorer
│   │   ├── compare/            # Branch compare
│   │   ├── search/             # Search page
│   │   └── insights/           # Insights dashboard
│   └── api/                    # 15 API routes
├── components/
│   ├── layout/                 # TopNav, Sidebar, StatusBar, RepoTabs
│   ├── file-tree/              # FileTree component
│   ├── code-viewer/            # CodeViewer, BlameViewer
│   ├── diff/                   # DiffViewer (unified + split)
│   └── shared/                 # ErrorBoundary, Skeletons, FileIcon, etc.
├── lib/
│   ├── git/                    # Git service (executor, parser, service)
│   ├── cache.ts                # LRU cache
│   └── repo-registry.ts        # Repo add/remove/list
├── store/                      # Zustand stores (repo-store, ui-store)
├── hooks/                      # Custom React hooks
└── types/                      # TypeScript type definitions
```

---

## API Routes

| Endpoint                      | Description                    |
| ----------------------------- | ------------------------------ |
| `GET /api/repos`              | List registered repositories   |
| `POST /api/repos`             | Add a repository by path       |
| `DELETE /api/repos`           | Remove a repository            |
| `GET /api/tree`               | File tree for a path           |
| `GET /api/blob`               | File content                   |
| `GET /api/blame`              | Blame data for a file          |
| `GET /api/commits`            | Paginated commit history       |
| `GET /api/commit`             | Single commit detail           |
| `GET /api/diff`               | Diff for a file in a commit    |
| `GET /api/diff/compare`       | Diff between two branches      |
| `GET /api/branches`           | List all branches              |
| `GET /api/tags`               | List all tags                  |
| `GET /api/search`             | Text/file/commit search        |
| `GET /api/insights/activity`  | Commit activity over time      |
| `GET /api/insights/contributors` | Top contributors            |
| `GET /api/insights/churn`     | Most changed files             |

---

## Keyboard Shortcuts

| Shortcut | Action              |
| -------- | ------------------- |
| `⌘K`     | Command palette     |
| `⌘B`     | Toggle sidebar      |
| `⌘,`     | Settings            |
| `t`      | Go to files         |
| `c`      | Go to commits       |
| `s`      | Go to search        |
| `i`      | Go to insights      |
| `g g`    | Go to repo root     |

---

## Security

- **Read-only** — RepoStudio never modifies your repositories
- **No remote calls** — Everything runs locally, no data leaves your machine
- **Command injection prevention** — All git commands use `execFile` (not `exec/shell`)
- **Path traversal protection** — Repository paths are validated and sandboxed
- **Input validation** — All API parameters are sanitized

---

## License

MIT

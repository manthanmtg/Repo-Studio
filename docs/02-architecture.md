# RepoStudio — Architecture & Tech Stack

## System Layers

```
Browser UI (React / Next.js)
       │  HTTP
Next.js Server (App Router + API Routes)
       │
Git Service Layer (Node.js)
       │
Git CLI Engine (child_process)
       │
Local Git Repositories (.git)
```

## Tech Stack

| Layer            | Technology               |
| ---------------- | ------------------------ |
| Framework        | Next.js (App Router)     |
| UI               | React + TailwindCSS      |
| Icons            | Lucide React             |
| State Management | Zustand                  |
| Code Viewer      | Monaco Editor            |
| Diff Viewer      | Monaco Diff Editor       |
| Syntax Highlight | Shiki                    |
| Git Interaction  | Node.js `child_process`  |
| Search           | ripgrep (`rg`)           |
| Caching          | LRU Cache (in-memory)    |
| Command Palette  | cmdk                     |
| Persistence      | localStorage + JSON file |

## Runtime

- **Server runtime:** Node.js only (`export const runtime = "nodejs"`)
- **No remote services.** Everything runs locally.
- **Read-only.** RepoStudio never modifies repositories.

## Directory Structure

```
src/
├── app/
│   ├── layout.tsx              # Root layout (top nav, status bar)
│   ├── page.tsx                # Landing / repo selector
│   ├── repo/
│   │   └── [repoId]/
│   │       ├── layout.tsx      # Repo layout (tabs, sidebar)
│   │       ├── page.tsx        # Repo overview / file tree root
│   │       ├── tree/[...path]/ # Directory browser
│   │       ├── blob/[...path]/ # File viewer
│   │       ├── blame/[...path]/# Blame view
│   │       ├── commits/        # Commit history
│   │       ├── commit/[hash]/  # Commit detail + diff
│   │       ├── branches/       # Branch explorer
│   │       ├── tags/           # Tag explorer
│   │       ├── search/         # Repository search
│   │       └── insights/       # Insights dashboard
│   └── api/
│       ├── repos/              # Repository CRUD
│       ├── tree/               # File tree
│       ├── blob/               # File content
│       ├── blame/              # Blame data
│       ├── commits/            # Commit history
│       ├── commit/             # Commit details
│       ├── diff/               # Diff data
│       ├── branches/           # Branch list
│       ├── tags/               # Tag list
│       └── search/             # Search
├── components/
│   ├── layout/                 # TopNav, Sidebar, StatusBar, RepoTabs
│   ├── file-tree/              # FileTree, FileTreeItem
│   ├── code-viewer/            # CodeViewer, BlameViewer
│   ├── diff/                   # DiffViewer
│   ├── commits/                # CommitList, CommitDetail
│   ├── branches/               # BranchList
│   ├── tags/                   # TagList
│   ├── search/                 # SearchBar, SearchResults
│   ├── insights/               # Charts, InsightsDashboard
│   └── shared/                 # Breadcrumb, CommandPalette, Loading, Error
├── lib/
│   ├── git/                    # Git service layer
│   │   ├── executor.ts         # Safe child_process wrapper
│   │   ├── parser.ts           # Git output parsers
│   │   └── service.ts          # High-level git operations
│   ├── cache.ts                # LRU cache wrapper
│   ├── repo-registry.ts        # Repository registry (add/remove/list)
│   ├── search.ts               # Ripgrep integration
│   └── utils.ts                # Shared utilities
├── hooks/
│   ├── use-repo.ts
│   ├── use-file-tree.ts
│   ├── use-commits.ts
│   └── use-search.ts
├── store/
│   ├── repo-store.ts           # Active repo, tabs, branch state
│   └── ui-store.ts             # Sidebar, command palette, preferences
├── types/
│   ├── git.ts                  # Git-related types (Commit, Branch, TreeEntry, etc.)
│   ├── repo.ts                 # Repository types
│   └── ui.ts                   # UI state types
└── styles/
    └── globals.css
```

## State Management (Zustand)

### `repo-store`
- `repos` — list of registered repositories
- `activeRepoId` — currently viewed repo
- `openTabs` — array of open repo tabs
- `activeBranch` — selected branch per repo
- `activeFile` — currently viewed file path

### `ui-store`
- `sidebarSection` — active sidebar section (files, commits, branches, etc.)
- `commandPaletteOpen` — boolean
- `theme` — light/dark preference

## Data Flow

```
User action → React component → API call (fetch)
→ Next.js API route → GitService → child_process(git CLI)
→ Parse output → JSON response → UI renders
```

## Caching Strategy

| Data           | Cache TTL   | Invalidation      |
| -------------- | ----------- | ----------------- |
| File tree      | 5 minutes   | On branch switch  |
| Commit history | 5 minutes   | On branch switch  |
| Blame data     | 10 minutes  | On file change    |
| File content   | 5 minutes   | On branch switch  |
| Branch list    | 2 minutes   | Manual refresh    |
| Tag list       | 10 minutes  | Manual refresh    |

## Session Persistence

Stored in `localStorage`:
- Open repository tabs
- Last viewed file per repo
- Active branch per repo
- Sidebar preferences
- Theme preference

# RepoStudio — UI Components Checklist

## Application Shell

```
---------------------------------------------------
Top Navigation
---------------------------------------------------
Repository Tabs
---------------------------------------------------
Sidebar | Main Workspace
        |
        |
---------------------------------------------------
Status Bar
---------------------------------------------------
```

### Layout Components

- [ ] **`RootLayout`** — outer shell, mounts TopNav + StatusBar
- [ ] **`RepoLayout`** — repo-specific shell, mounts RepoTabs + Sidebar + MainView

### Top Navigation (`components/layout/TopNav`)

- [ ] Logo / app name
- [ ] Add Repository button (opens folder picker)
- [ ] Global Search trigger
- [ ] Command Palette trigger (`Cmd + K`)
- [ ] Settings button
- [ ] Responsive layout

### Repository Tabs (`components/layout/RepoTabs`)

- [ ] Render tab per open repository
- [ ] Active tab highlight
- [ ] Close tab button (×)
- [ ] Tab reorder (drag and drop)
- [ ] Tab overflow handling (scroll or dropdown)
- [ ] "+" button to add new repo tab
- [ ] Persist tabs to `localStorage`

### Sidebar (`components/layout/Sidebar`)

- [ ] Navigation sections:
  - [ ] Files
  - [ ] Commits
  - [ ] Branches
  - [ ] Tags
  - [ ] Search
  - [ ] Insights
- [ ] Active section highlight
- [ ] Collapsible sidebar (toggle button)
- [ ] Icon + label for each section
- [ ] Branch selector dropdown (at top of sidebar)

### Status Bar (`components/layout/StatusBar`)

- [ ] Current branch name
- [ ] Repository path
- [ ] Last fetch / scan timestamp
- [ ] Error indicator (if any)

---

## File Browser (`components/file-tree/`)

- [ ] **`FileTree`** — recursive directory tree
- [ ] **`FileTreeItem`** — single file/folder row
  - [ ] File/folder icon (by type/extension)
  - [ ] Name
  - [ ] File size (files only)
  - [ ] Last commit message (truncated)
- [ ] Folder expand/collapse (lazy load children)
- [ ] Click file → navigate to file viewer
- [ ] Click folder → expand or navigate
- [ ] **`Breadcrumb`** — path breadcrumb navigation
- [ ] Sort: folders first, then files (alphabetical)

---

## File Viewer (`components/code-viewer/CodeViewer`)

```
--------------------------------------------------
File Header (path, size, actions)
--------------------------------------------------
Monaco Editor (read-only)
--------------------------------------------------
```

- [ ] **File header bar:**
  - [ ] File path + breadcrumb
  - [ ] File size
  - [ ] Line count
  - [ ] Language badge
- [ ] **Action buttons:**
  - [ ] Blame
  - [ ] History
  - [ ] Raw
  - [ ] Copy file content
- [ ] **Monaco Editor:**
  - [ ] Read-only mode
  - [ ] Syntax highlighting (auto-detect language)
  - [ ] Line numbers
  - [ ] Minimap
  - [ ] Go to line (`Ctrl + G`)
  - [ ] Word wrap toggle
- [ ] Binary file detection → show message instead of editor
- [ ] Large file warning (> 1MB)

---

## Blame View (`components/code-viewer/BlameViewer`)

- [ ] Line-by-line blame annotations
  - [ ] Author name
  - [ ] Commit short hash
  - [ ] Relative date
- [ ] Color-code by recency
- [ ] Hover → full commit details tooltip
- [ ] Click commit hash → navigate to commit detail
- [ ] Gutter alongside code viewer

---

## Commit History (`components/commits/CommitList`)

- [ ] Paginated list of commits (50 per page)
- [ ] Each commit row:
  - [ ] Commit message (first line)
  - [ ] Author avatar placeholder + name
  - [ ] Relative date
  - [ ] Short hash (copyable)
- [ ] Click commit → navigate to commit detail
- [ ] Filters:
  - [ ] Author filter
  - [ ] Date range (optional v2)
- [ ] "Load more" / pagination controls
- [ ] Empty state for no commits

---

## Commit Detail (`components/commits/CommitDetail`)

- [ ] Commit metadata:
  - [ ] Full hash (copyable)
  - [ ] Author + date
  - [ ] Full commit message
  - [ ] Parent commit(s) (clickable)
- [ ] Changed files list:
  - [ ] File path
  - [ ] Status badge (added / modified / deleted / renamed)
  - [ ] Additions / deletions count
- [ ] Click file → show diff

---

## Diff Viewer (`components/diff/DiffViewer`)

- [ ] **Mode toggle:** Unified / Split
- [ ] **Monaco Diff Editor** for split view
- [ ] **Unified view** with `+/-` line coloring
- [ ] Syntax highlighting in diffs
- [ ] File header with status
- [ ] Expand/collapse large diffs
- [ ] "File too large" warning for huge diffs
- [ ] Navigation: previous/next changed file

---

## Branch Explorer (`components/branches/BranchList`)

- [ ] List all branches
- [ ] Current branch indicator
- [ ] Each branch row:
  - [ ] Branch name
  - [ ] Last commit message
  - [ ] Commit age
- [ ] Actions:
  - [ ] View commits (navigate to commit history filtered by branch)
  - [ ] Compare with current branch
- [ ] Search/filter branches

---

## Tag Explorer (`components/tags/TagList`)

- [ ] List all tags
- [ ] Each tag row:
  - [ ] Tag name
  - [ ] Associated commit hash
  - [ ] Tag message (if annotated)
  - [ ] Date
- [ ] Click tag → navigate to commit detail
- [ ] Search/filter tags

---

## File History (`components/commits/FileHistory`)

- [ ] Commit list filtered to a specific file
- [ ] Same layout as CommitList but scoped
- [ ] Accessible from file viewer "History" action

---

## Search (`components/search/`)

- [ ] **`SearchBar`** — input with type selector (file / text / commit)
- [ ] **`SearchResults`** — grouped results
  - [ ] File results: file path (clickable)
  - [ ] Text results: file path + line number + preview (clickable)
  - [ ] Commit results: commit message + hash (clickable)
- [ ] Result count
- [ ] Loading state
- [ ] Empty state

---

## Insights Dashboard (`components/insights/`)

- [ ] **Commit Activity chart** — bar/line chart (commits per day/week)
- [ ] **Top Contributors** — ranked list or bar chart
- [ ] **File Churn** — most changed files table
- [ ] Date range selector
- [ ] Loading skeletons

---

## Command Palette (`components/shared/CommandPalette`)

- [ ] Trigger: `Cmd + K`
- [ ] Search input with fuzzy matching
- [ ] Command groups:
  - [ ] Repositories (open, switch)
  - [ ] Navigation (files, commits, branches)
  - [ ] Actions (search, settings)
- [ ] Keyboard navigation (arrow keys + enter)
- [ ] Recent commands

---

## Shared Components (`components/shared/`)

- [ ] **`Loading`** — spinner / skeleton
- [ ] **`ErrorMessage`** — error display with retry
- [ ] **`EmptyState`** — placeholder for empty views
- [ ] **`Badge`** — status badges (branch, tag, file status)
- [ ] **`CopyButton`** — copy to clipboard
- [ ] **`Tooltip`** — hover tooltip

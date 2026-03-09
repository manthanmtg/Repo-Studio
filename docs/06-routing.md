# RepoStudio — Routing Design

## URL Structure

All repository views are nested under `/repo/[repoId]`.

Branch and path segments are encoded in the URL.

---

## Routes

| Route | View | Description |
|---|---|---|
| `/` | Landing | Repository list / add repo |
| `/repo/[repoId]` | Repo Home | File tree at root (default branch) |
| `/repo/[repoId]/tree/[branch]/[...path]` | File Tree | Directory listing at path |
| `/repo/[repoId]/blob/[branch]/[...path]` | File Viewer | Code viewer for a file |
| `/repo/[repoId]/blame/[branch]/[...path]` | Blame View | Blame annotations for a file |
| `/repo/[repoId]/commits/[branch]` | Commit History | Paginated commit list |
| `/repo/[repoId]/commit/[hash]` | Commit Detail | Single commit + diffs |
| `/repo/[repoId]/branches` | Branches | Branch list |
| `/repo/[repoId]/tags` | Tags | Tag list |
| `/repo/[repoId]/search` | Search | Code / file / commit search |
| `/repo/[repoId]/insights` | Insights | Analytics dashboard |

---

## Next.js App Router File Structure

```
src/app/
├── layout.tsx                          # Root layout
├── page.tsx                            # Landing page
└── repo/
    └── [repoId]/
        ├── layout.tsx                  # Repo layout (tabs + sidebar)
        ├── page.tsx                    # Repo home (redirects to tree)
        ├── tree/
        │   └── [branch]/
        │       └── [...path]/
        │           └── page.tsx        # Directory browser
        ├── blob/
        │   └── [branch]/
        │       └── [...path]/
        │           └── page.tsx        # File viewer
        ├── blame/
        │   └── [branch]/
        │       └── [...path]/
        │           └── page.tsx        # Blame view
        ├── commits/
        │   └── [branch]/
        │       └── page.tsx            # Commit history
        ├── commit/
        │   └── [hash]/
        │       └── page.tsx            # Commit detail
        ├── branches/
        │   └── page.tsx                # Branch explorer
        ├── tags/
        │   └── page.tsx                # Tag explorer
        ├── search/
        │   └── page.tsx                # Search
        └── insights/
            └── page.tsx                # Insights dashboard
```

---

## Route Parameters

| Parameter | Type | Description |
|---|---|---|
| `repoId` | `string` | Unique repository identifier |
| `branch` | `string` | Branch name (URL-encoded) |
| `path` | `string[]` | File/directory path segments (catch-all) |
| `hash` | `string` | Commit SHA hash |

---

## Navigation Behavior

- **Sidebar section click** → navigates to corresponding route
- **File tree click (folder)** → `/repo/[repoId]/tree/[branch]/[path]`
- **File tree click (file)** → `/repo/[repoId]/blob/[branch]/[path]`
- **Commit click** → `/repo/[repoId]/commit/[hash]`
- **Branch switch** → updates `[branch]` segment, reloads current view
- **Tab switch** → navigates to last active route for that repo

# RepoStudio — API Design Checklist

All APIs are internal Next.js API routes (`src/app/api/`). No external services.

---

## Repository Management

### `GET /api/repos`
- [ ] Returns list of registered repositories
- [ ] Response: `{ repos: [{ id, name, path, defaultBranch }] }`

### `POST /api/repos`
- [ ] Adds a new repository by path
- [ ] Validates `.git` directory exists
- [ ] Request: `{ path: string }`
- [ ] Response: `{ repo: { id, name, path, defaultBranch } }`

### `DELETE /api/repos/[repoId]`
- [ ] Removes a repository from the registry (does NOT delete files)

---

## File Tree

### `GET /api/tree?repo={repoId}&branch={branch}&path={path}`
- [ ] Returns directory listing for a path
- [ ] Uses `git ls-tree`
- [ ] Response: `{ entries: [{ name, type, size, path, lastCommit? }] }`
- [ ] Lazy load — only returns immediate children

---

## File Content

### `GET /api/blob?repo={repoId}&branch={branch}&path={path}`
- [ ] Returns file content
- [ ] Uses `git show {branch}:{path}`
- [ ] Response: `{ content: string, size: number, language: string, isBinary: boolean }`
- [ ] Detect binary files and return flag

---

## Blame

### `GET /api/blame?repo={repoId}&branch={branch}&path={path}`
- [ ] Returns blame data per line
- [ ] Uses `git blame --line-porcelain`
- [ ] Response: `{ lines: [{ lineNumber, content, commit, author, date }] }`

---

## Commit History

### `GET /api/commits?repo={repoId}&branch={branch}&page={page}&author={author}&path={path}`
- [ ] Returns paginated commit history (50 per page)
- [ ] Uses `git log --pretty=format`
- [ ] Supports filtering by author, path
- [ ] Response: `{ commits: [{ hash, shortHash, message, author, date }], hasMore: boolean }`

---

## Commit Details

### `GET /api/commit?repo={repoId}&hash={hash}`
- [ ] Returns full commit details
- [ ] Uses `git show`
- [ ] Response: `{ hash, message, author, date, parents, files: [{ path, status, additions, deletions }] }`

---

## Diff

### `GET /api/diff?repo={repoId}&hash={hash}&path={path}`
- [ ] Returns diff for a specific file in a commit
- [ ] Uses `git diff`
- [ ] Response: `{ oldContent: string, newContent: string, patch: string }`

### `GET /api/diff/compare?repo={repoId}&base={ref}&head={ref}`
- [ ] Compares two refs (branches, tags, commits)
- [ ] Response: `{ files: [{ path, status, patch }], stats: { additions, deletions, filesChanged } }`

---

## Branches

### `GET /api/branches?repo={repoId}`
- [ ] Returns list of branches
- [ ] Uses `git branch`
- [ ] Response: `{ branches: [{ name, isCurrent, lastCommit, commitDate }] }`

---

## Tags

### `GET /api/tags?repo={repoId}`
- [ ] Returns list of tags
- [ ] Uses `git tag`
- [ ] Response: `{ tags: [{ name, hash, message?, date }] }`

---

## Search

### `GET /api/search?repo={repoId}&query={query}&type={file|text|commit}`
- [ ] **File search:** finds files by name
- [ ] **Text search:** uses ripgrep for content search
- [ ] **Commit search:** searches commit messages via `git log --grep`
- [ ] Response: `{ results: [{ type, path?, match?, lineNumber?, commit? }] }`

---

## Insights

### `GET /api/insights/activity?repo={repoId}&branch={branch}`
- [ ] Returns commit activity over time
- [ ] Response: `{ data: [{ date, count }] }`

### `GET /api/insights/contributors?repo={repoId}&branch={branch}`
- [ ] Returns top contributors
- [ ] Response: `{ contributors: [{ name, email, commits }] }`

### `GET /api/insights/churn?repo={repoId}&branch={branch}`
- [ ] Returns most frequently changed files
- [ ] Response: `{ files: [{ path, changeCount }] }`

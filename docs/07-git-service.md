# RepoStudio — Git Service Layer Checklist

## Git Execution Engine (`lib/git/executor.ts`)

- [ ] Safe `child_process.execFile` wrapper (NOT `exec` — avoids shell injection)
- [ ] Whitelist allowed git subcommands: `ls-tree`, `show`, `blame`, `diff`, `log`, `branch`, `tag`, `rev-parse`
- [ ] Validate all inputs:
  - [ ] Repository path exists and contains `.git`
  - [ ] Branch/ref names match safe pattern (`^[a-zA-Z0-9._/-]+$`)
  - [ ] File paths do not contain `..` (prevent traversal)
  - [ ] Commit hashes match hex pattern (`^[a-f0-9]+$`)
- [ ] Set `cwd` to repository path for all commands
- [ ] Set `maxBuffer` for large outputs (e.g., 50MB)
- [ ] Timeout per command (default: 30 seconds)
- [ ] Structured error return (not raw stderr)

---

## Git Output Parsers (`lib/git/parser.ts`)

- [ ] **parseTreeOutput** — parse `git ls-tree` output into `TreeEntry[]`
- [ ] **parseLogOutput** — parse `git log --pretty=format` into `Commit[]`
- [ ] **parseBlameOutput** — parse `git blame --line-porcelain` into `BlameLine[]`
- [ ] **parseBranchOutput** — parse `git branch` into `Branch[]`
- [ ] **parseTagOutput** — parse `git tag` into `Tag[]`
- [ ] **parseDiffStat** — parse `git diff --stat` into file change stats
- [ ] **parseDiffOutput** — parse raw diff into structured patch data

---

## Git Service (`lib/git/service.ts`)

High-level functions that combine executor + parser.

### Repository

- [ ] `validateRepo(path)` — check `.git` exists, return repo info
- [ ] `getDefaultBranch(repoPath)` — detect `main` or `master`
- [ ] `getCurrentBranch(repoPath)` — `git rev-parse --abbrev-ref HEAD`

### File Tree

- [ ] `getTree(repoPath, branch, path)` — `git ls-tree -l {branch} {path}`
- [ ] Returns: `{ name, type (blob/tree), size, path }[]`

### File Content

- [ ] `getFileContent(repoPath, branch, path)` — `git show {branch}:{path}`
- [ ] Detect binary files (check for null bytes)
- [ ] Return content + metadata (size, language detection)

### Blame

- [ ] `getBlame(repoPath, branch, path)` — `git blame --line-porcelain {branch} -- {path}`
- [ ] Returns: `{ lineNumber, content, author, email, date, commitHash, summary }[]`

### Commits

- [ ] `getCommits(repoPath, branch, opts)` — `git log` with pagination
- [ ] Options: `{ page, limit, author, path }`
- [ ] Format: `--pretty=format:"%H|%h|%an|%ae|%at|%s"`
- [ ] Returns: `{ hash, shortHash, author, email, date, message }[]`

### Commit Detail

- [ ] `getCommit(repoPath, hash)` — `git show --stat {hash}`
- [ ] Returns: `{ hash, author, date, message, parents, files[] }`

### Diff

- [ ] `getFileDiff(repoPath, hash, path)` — diff of file in a commit
- [ ] `getCommitDiff(repoPath, hash)` — full diff of a commit
- [ ] `compareBranches(repoPath, base, head)` — `git diff base..head`
- [ ] Returns: old content, new content, and/or unified patch

### Branches

- [ ] `getBranches(repoPath)` — `git branch -a --sort=-committerdate`
- [ ] Returns: `{ name, isCurrent, lastCommitHash, lastCommitDate, lastCommitMessage }[]`

### Tags

- [ ] `getTags(repoPath)` — `git tag --sort=-creatordate --format=...`
- [ ] Returns: `{ name, hash, message, date }[]`

### Search

- [ ] `searchCommits(repoPath, query)` — `git log --grep={query}`
- [ ] File and text search delegated to ripgrep (`lib/search.ts`)

---

## Git Commands Reference

| Operation | Git Command |
|---|---|
| List tree | `git ls-tree -l {branch} {path}` |
| File content | `git show {branch}:{path}` |
| Blame | `git blame --line-porcelain {branch} -- {path}` |
| Commit log | `git log --pretty=format:"%H\|%h\|%an\|%ae\|%at\|%s" -n {limit} --skip {offset} {branch}` |
| Commit detail | `git show --stat --format=full {hash}` |
| Diff (commit) | `git diff {hash}^..{hash}` |
| Diff (compare) | `git diff {base}..{head}` |
| Branches | `git branch -a --sort=-committerdate --format="%(refname:short)\|%(objectname:short)\|%(committerdate:iso)\|%(subject)"` |
| Tags | `git tag --sort=-creatordate --format="%(refname:short)\|%(objectname:short)\|%(creatordate:iso)\|%(subject)"` |
| Default branch | `git rev-parse --abbrev-ref HEAD` |
| Validate repo | `git rev-parse --git-dir` |

---

## Search Engine (`lib/search.ts`)

- [ ] **File search** — `find` or `git ls-files` with glob pattern
- [ ] **Text search** — `rg {query} --json` (ripgrep)
- [ ] **Commit search** — `git log --grep={query}`
- [ ] Parse ripgrep JSON output into structured results
- [ ] Limit results (max 100)
- [ ] Respect `.gitignore`

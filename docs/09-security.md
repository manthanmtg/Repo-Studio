# RepoStudio — Security Checklist

## Threat Model

RepoStudio runs locally but executes shell commands. The primary risks are:

1. **Command injection** — malicious input passed to `child_process`
2. **Path traversal** — accessing files outside intended repository
3. **Denial of service** — extremely large repos or files causing hangs

---

## Command Injection Prevention

- [ ] Use `child_process.execFile` (NOT `exec`) — no shell interpretation
- [ ] Pass arguments as array, never string concatenation
- [ ] Whitelist allowed git subcommands: `ls-tree`, `show`, `blame`, `diff`, `log`, `branch`, `tag`, `rev-parse`
- [ ] Reject any input containing shell metacharacters: `` ; | & $ ` \ ( ) { } ``

---

## Input Validation

- [ ] **Repository path:**
  - [ ] Must be absolute path
  - [ ] Must exist on filesystem
  - [ ] Must contain `.git` directory
  - [ ] Resolve symlinks and normalize (`path.resolve`)
- [ ] **Branch / ref names:**
  - [ ] Regex: `^[a-zA-Z0-9._/-]+$`
  - [ ] Max length: 256 characters
- [ ] **File paths:**
  - [ ] Must not contain `..`
  - [ ] Must not start with `/`
  - [ ] Regex: `^[a-zA-Z0-9._/ -]+$`
- [ ] **Commit hashes:**
  - [ ] Regex: `^[a-f0-9]{4,40}$`
- [ ] **Search queries:**
  - [ ] Max length: 500 characters
  - [ ] Sanitize for ripgrep (escape regex if literal search)

---

## Path Traversal Prevention

- [ ] All file operations scoped to validated repository root
- [ ] Resolve all paths with `path.resolve(repoRoot, requestedPath)`
- [ ] Verify resolved path starts with `repoRoot`
- [ ] Reject paths with `..` segments

---

## Resource Limits

- [ ] `maxBuffer` on `child_process`: 50MB
- [ ] Command timeout: 30 seconds
- [ ] Max search results: 100
- [ ] Max file size for rendering: 1MB (warn), 10MB (refuse)
- [ ] Max diff size for rendering: 500 lines per file (collapse beyond)

---

## API Security

- [ ] All API routes validate required parameters
- [ ] Return 400 for invalid input with clear error message
- [ ] Return 404 for non-existent repos/files/commits
- [ ] No sensitive data in error messages (no raw filesystem paths in client errors)

---

## Read-Only Guarantee

- [ ] RepoStudio NEVER executes write git commands (no `commit`, `push`, `checkout`, `reset`, etc.)
- [ ] No filesystem write operations outside of config storage
- [ ] Config storage limited to `~/.repostudio/` and `localStorage`

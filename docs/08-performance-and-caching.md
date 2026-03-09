# RepoStudio — Performance & Caching Checklist

## Performance Targets

| Operation | Target |
|---|---|
| Repository load | < 2 seconds |
| File open | < 200 ms |
| Commit history (page) | < 1 second |
| Blame load | < 500 ms |
| Search results | < 2 seconds |
| Branch/tag list | < 500 ms |

---

## Caching Layer (`lib/cache.ts`)

- [ ] Implement LRU cache using `lru-cache` npm package
- [ ] Cache key format: `{repoPath}:{operation}:{branch}:{path/args}`
- [ ] Configurable max cache size (default: 500 entries)
- [ ] Configurable TTL per data type

### Cache Configuration

| Data Type | TTL | Max Entries |
|---|---|---|
| File tree | 5 min | 100 |
| File content | 5 min | 50 |
| Commit history | 5 min | 50 |
| Blame data | 10 min | 30 |
| Branch list | 2 min | 20 |
| Tag list | 10 min | 20 |
| Commit detail | 30 min | 100 |

### Cache Invalidation

- [ ] Branch switch → invalidate tree + file content + commit caches for that repo
- [ ] Manual refresh button → clear all caches for active repo
- [ ] Repository re-add → clear all caches for that repo

---

## Lazy Loading

- [ ] **File tree:** load only top-level on initial load; load children on folder expand
- [ ] **Commit history:** load 50 per page, "load more" button
- [ ] **Diff view:** collapse large diffs (> 500 lines), expand on click
- [ ] **Search results:** stream/paginate results

---

## Large Repository Optimizations

- [ ] `git ls-tree` with specific path (not entire tree)
- [ ] `git log -n {limit} --skip {offset}` for pagination
- [ ] `git log -- {path}` for file-scoped history
- [ ] `maxBuffer` on `child_process` set to handle large output (50MB)
- [ ] Timeout on all git commands (30s default)
- [ ] Binary file detection — skip rendering in editor
- [ ] Large file warning (> 1MB) — offer raw view instead of Monaco

---

## Frontend Performance

- [ ] React.memo on heavy components (FileTree, CommitList)
- [ ] Virtualized lists for commit history (react-window or similar)
- [ ] Debounced search input (300ms)
- [ ] Skeleton loading states (avoid layout shift)
- [ ] Code splitting — Monaco Editor loaded dynamically (`next/dynamic`)
- [ ] Image/asset optimization via Next.js

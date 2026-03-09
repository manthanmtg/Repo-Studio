import { LRUCache } from "lru-cache";

interface CacheOptions {
  maxEntries?: number;
  ttlMs?: number;
}

const DEFAULT_OPTIONS: CacheOptions = {
  maxEntries: 500,
  ttlMs: 5 * 60 * 1000, // 5 minutes
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const cache = new LRUCache<string, any>({
  max: DEFAULT_OPTIONS.maxEntries!,
  ttl: DEFAULT_OPTIONS.ttlMs!,
});

export function buildCacheKey(...parts: string[]): string {
  return parts.filter(Boolean).join(":");
}

export function getCached<T>(key: string): T | undefined {
  return cache.get(key) as T | undefined;
}

export function setCached<T>(key: string, value: T, ttlMs?: number): void {
  cache.set(key, value as any, { ttl: ttlMs });
}

export function invalidateByPrefix(prefix: string): void {
  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) {
      cache.delete(key);
    }
  }
}

export function invalidateAll(): void {
  cache.clear();
}

export async function withCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlMs?: number
): Promise<T> {
  const cached = getCached<T>(key);
  if (cached !== undefined) return cached;

  const result = await fetcher();
  setCached(key, result, ttlMs);
  return result;
}

// Pre-configured TTLs (in ms)
export const CACHE_TTL = {
  TREE: 5 * 60 * 1000,
  BLOB: 5 * 60 * 1000,
  COMMITS: 5 * 60 * 1000,
  BLAME: 10 * 60 * 1000,
  BRANCHES: 2 * 60 * 1000,
  TAGS: 10 * 60 * 1000,
  COMMIT_DETAIL: 30 * 60 * 1000,
} as const;

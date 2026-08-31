// Simple in‑memory cache with TTL
const cache = new Map<string, { result: string; timestamp: number }>();
const TTL = 60 * 60 * 1000; // 1 hour

export function getCached(key: string): string | null {
  const entry = cache.get(key);
  if (entry && Date.now() - entry.timestamp < TTL) {
    return entry.result;
  }
  return null;
}

export function setCache(key: string, result: string): void {
  cache.set(key, { result, timestamp: Date.now() });
}

export function clearCache(): void {
  cache.clear();
}
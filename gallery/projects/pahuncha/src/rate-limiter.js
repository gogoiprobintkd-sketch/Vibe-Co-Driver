// Stops anybody from trying something too many times (guessing passwords, hammering a link).
// It remembers counts in memory, so the counts reset when the server restarts.

export function createRateLimiter({ maxTries, windowMilliseconds }) {
  const countsByKey = new Map();

  function removeExpiredEntries(now) {
    for (const [key, entry] of countsByKey) {
      if (entry.resetAt <= now) {
        countsByKey.delete(key);
      }
    }
  }

  function getEntry(key, now) {
    const entry = countsByKey.get(key);
    if (entry && entry.resetAt > now) {
      return entry;
    }
    return null;
  }

  return {
    isBlocked(key) {
      const entry = getEntry(key, Date.now());
      return Boolean(entry) && entry.count >= maxTries;
    },

    // Call this each time something fails (or each time a request arrives).
    recordTry(key) {
      const now = Date.now();
      removeExpiredEntries(now);
      const entry = getEntry(key, now) || { count: 0, resetAt: now + windowMilliseconds };
      entry.count += 1;
      countsByKey.set(key, entry);
    },

    forget(key) {
      countsByKey.delete(key);
    },
  };
}

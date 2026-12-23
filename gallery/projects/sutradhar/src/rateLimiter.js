// Stops one visitor from doing something too many times in a short while.
// Example: after 5 wrong passwords, the visitor must wait 15 minutes.

const CLEAN_UP_EVERY_MS = 5 * 60 * 1000;

export function createRateLimiter(maxHits, windowInMinutes) {
  const windowInMs = windowInMinutes * 60 * 1000;
  const hitTimesByVisitor = new Map();

  function recentHitTimes(visitorKey) {
    const now = Date.now();
    const allTimes = hitTimesByVisitor.get(visitorKey) || [];
    return allTimes.filter(time => now - time < windowInMs);
  }

  function isBlocked(visitorKey) {
    return recentHitTimes(visitorKey).length >= maxHits;
  }

  function recordHit(visitorKey) {
    const times = recentHitTimes(visitorKey);
    times.push(Date.now());
    hitTimesByVisitor.set(visitorKey, times);
  }

  function forget(visitorKey) {
    hitTimesByVisitor.delete(visitorKey);
  }

  function removeOldVisitors() {
    for (const visitorKey of hitTimesByVisitor.keys()) {
      if (recentHitTimes(visitorKey).length === 0) {
        hitTimesByVisitor.delete(visitorKey);
      }
    }
  }

  // "unref" lets the program stop even though this timer exists.
  setInterval(removeOldVisitors, CLEAN_UP_EVERY_MS).unref();

  return { isBlocked, recordHit, forget };
}

// A small counter that says "too many tries" when one visitor does something too often.
// Used for the tasting form and for owner login, so nobody can spam or guess passwords.

function createRateLimiter(maxTries, windowMilliseconds) {
  const triesByVisitor = new Map();

  function removeOldTries(visitorKey, now) {
    const allTries = triesByVisitor.get(visitorKey) || [];
    const recentTries = allTries.filter(time => now - time < windowMilliseconds);
    if (recentTries.length === 0) {
      triesByVisitor.delete(visitorKey);
    } else {
      triesByVisitor.set(visitorKey, recentTries);
    }
    return recentTries;
  }

  function isBlocked(visitorKey) {
    return removeOldTries(visitorKey, Date.now()).length >= maxTries;
  }

  function recordTry(visitorKey) {
    const now = Date.now();
    const recentTries = removeOldTries(visitorKey, now);
    recentTries.push(now);
    triesByVisitor.set(visitorKey, recentTries);
  }

  return { isBlocked, recordTry };
}

module.exports = { createRateLimiter };

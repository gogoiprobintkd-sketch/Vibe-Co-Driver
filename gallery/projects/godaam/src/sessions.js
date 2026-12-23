// Remembers who is signed in, and slows down people who keep typing wrong passwords.
// Sessions live in memory: if the server restarts, everyone signs in again. That is fine for one shop.

const crypto = require('node:crypto');
const config = require('./config');

const MILLISECONDS_IN_A_MINUTE = 60 * 1000;
const sessionsByToken = new Map();
const failuresByKey = new Map();

// Removes sessions and wrong-try records that are no longer needed, so memory does not grow forever.
function forgetOldRecords() {
  const now = Date.now();
  for (const [token, session] of sessionsByToken) {
    if (session.expiresAt < now) {
      sessionsByToken.delete(token);
    }
  }
  for (const [key, record] of failuresByKey) {
    const isUnlocked = record.lockedUntil <= now;
    if (isUnlocked && record.count === 0) {
      failuresByKey.delete(key);
    }
  }
}

function startSession(userId) {
  forgetOldRecords();
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = Date.now() + config.SESSION_HOURS * 60 * MILLISECONDS_IN_A_MINUTE;
  sessionsByToken.set(token, { userId, expiresAt });
  return token;
}

function findSession(token) {
  const session = sessionsByToken.get(token);
  if (!session) {
    return null;
  }
  if (session.expiresAt < Date.now()) {
    sessionsByToken.delete(token);
    return null;
  }
  return session;
}

function endSession(token) {
  sessionsByToken.delete(token);
}

// Signs a person out everywhere, except the device that is changing the password.
function endAllSessionsOfUser(userId, tokenToKeep = null) {
  for (const [token, session] of sessionsByToken) {
    if (session.userId === userId && token !== tokenToKeep) {
      sessionsByToken.delete(token);
    }
  }
}

function minutesToWait(key) {
  const record = failuresByKey.get(key);
  if (!record || record.lockedUntil <= Date.now()) {
    return 0;
  }
  return Math.ceil((record.lockedUntil - Date.now()) / MILLISECONDS_IN_A_MINUTE);
}

function noteWrongLogin(key, allowedTries) {
  const record = failuresByKey.get(key) || { count: 0, lockedUntil: 0 };
  record.count += 1;
  if (record.count >= allowedTries) {
    record.lockedUntil = Date.now() + config.LOGIN_LOCK_MINUTES * MILLISECONDS_IN_A_MINUTE;
    record.count = 0;
  }
  failuresByKey.set(key, record);
}

function forgetWrongLogins(key) {
  failuresByKey.delete(key);
}

module.exports = {
  startSession,
  findSession,
  endSession,
  endAllSessionsOfUser,
  minutesToWait,
  noteWrongLogin,
  forgetWrongLogins,
};

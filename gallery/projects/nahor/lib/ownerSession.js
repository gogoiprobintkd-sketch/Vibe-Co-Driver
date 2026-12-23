// Lets only the owner in. The owner types the password, and gets a secret cookie
// that the browser cannot read with JavaScript. Wrong passwords are limited.

const crypto = require('crypto');
const { createRateLimiter } = require('./rateLimiter');

const COOKIE_NAME = 'nahor_owner';
const SESSION_HOURS = 8;
const SESSION_SECONDS = SESSION_HOURS * 3600;
const MAX_WRONG_PASSWORDS = 5;
const WRONG_PASSWORD_WINDOW = 15 * 60 * 1000;

const activeSessions = new Map(); // secret token -> time it stops working
const wrongPasswordLimiter = createRateLimiter(MAX_WRONG_PASSWORDS, WRONG_PASSWORD_WINDOW);

function hashText(text) {
  return crypto.createHash('sha256').update(String(text)).digest();
}

function isPasswordCorrect(typedPassword, ownerPassword) {
  if (!ownerPassword) {
    return false;
  }
  // Same-length hashes are compared in constant time, so timing reveals nothing.
  return crypto.timingSafeEqual(hashText(typedPassword), hashText(ownerPassword));
}

function readTokenFromCookie(request) {
  const cookieText = request.headers.cookie || '';
  for (const piece of cookieText.split(';')) {
    const [cookieName, cookieValue] = piece.trim().split('=');
    if (cookieName === COOKIE_NAME) {
      return cookieValue;
    }
  }
  return '';
}

function isOwnerSignedIn(request) {
  const token = readTokenFromCookie(request);
  const stopsWorkingAt = activeSessions.get(token);
  if (!stopsWorkingAt) {
    return false;
  }
  if (Date.now() > stopsWorkingAt) {
    activeSessions.delete(token);
    return false;
  }
  return true;
}

function makeCookie(token, seconds, request) {
  const isSecure = request.headers['x-forwarded-proto'] === 'https';
  const secureFlag = isSecure ? '; Secure' : '';
  return COOKIE_NAME + '=' + token + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=' + seconds + secureFlag;
}

function removeExpiredSessions() {
  const now = Date.now();
  for (const [token, stopsWorkingAt] of activeSessions) {
    if (now > stopsWorkingAt) {
      activeSessions.delete(token);
    }
  }
}

// Returns { ok: true, cookie } or { ok: false, tooManyTries }.
function signIn(request, visitorKey, typedPassword, ownerPassword) {
  removeExpiredSessions();
  if (wrongPasswordLimiter.isBlocked(visitorKey)) {
    return { ok: false, tooManyTries: true };
  }
  if (!isPasswordCorrect(typedPassword, ownerPassword)) {
    wrongPasswordLimiter.recordTry(visitorKey);
    return { ok: false, tooManyTries: false };
  }
  const token = crypto.randomBytes(32).toString('hex');
  activeSessions.set(token, Date.now() + SESSION_SECONDS * 1000);
  return { ok: true, cookie: makeCookie(token, SESSION_SECONDS, request) };
}

function signOut(request) {
  activeSessions.delete(readTokenFromCookie(request));
  return makeCookie('', 0, request);
}

module.exports = { isOwnerSignedIn, signIn, signOut };

// Owner sign-in: checks the owner's password and remembers who is signed in.
// The password is never stored as plain text in memory after start-up; only a scrypt hash is kept.
import crypto from 'node:crypto';
import { HttpError, readCookies } from './httpHelpers.js';
import { MINUTES_OWNER_STAYS_SIGNED_IN } from './shopSettings.js';

const SESSION_COOKIE_NAME = 'owner_session';
const HASH_LENGTH_IN_BYTES = 64;

export function createOwnerAuth(ownerPassword, useSecureCookies) {
  const salt = crypto.randomBytes(16);
  const correctPasswordHash = hashPassword(ownerPassword, salt);
  const sessionExpiryByToken = new Map();

  function isPasswordCorrect(typedPassword) {
    const typedHash = hashPassword(String(typedPassword), salt);
    return crypto.timingSafeEqual(typedHash, correctPasswordHash);
  }

  function startSession() {
    const token = crypto.randomBytes(32).toString('base64url');
    const expiry = Date.now() + MINUTES_OWNER_STAYS_SIGNED_IN * 60 * 1000;
    sessionExpiryByToken.set(token, expiry);
    return token;
  }

  function isSignedIn(request) {
    const token = readCookies(request)[SESSION_COOKIE_NAME];
    const expiry = sessionExpiryByToken.get(token);
    if (!expiry) {
      return false;
    }
    if (expiry < Date.now()) {
      sessionExpiryByToken.delete(token);
      return false;
    }
    return true;
  }

  function requireOwner(request) {
    if (!isSignedIn(request)) {
      throw new HttpError(401, 'Please sign in as the owner.');
    }
  }

  function endSession(request) {
    const token = readCookies(request)[SESSION_COOKIE_NAME];
    sessionExpiryByToken.delete(token);
  }

  // HttpOnly: page scripts cannot read it. SameSite=Strict: other websites cannot use it.
  function cookieHeaderFor(token, maxAgeInSeconds) {
    const parts = [
      `${SESSION_COOKIE_NAME}=${token}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Strict',
      `Max-Age=${maxAgeInSeconds}`,
    ];
    if (useSecureCookies) {
      parts.push('Secure');
    }
    return parts.join('; ');
  }

  const sessionSeconds = MINUTES_OWNER_STAYS_SIGNED_IN * 60;
  return {
    isPasswordCorrect,
    startSession,
    isSignedIn,
    requireOwner,
    endSession,
    signInCookie: token => cookieHeaderFor(token, sessionSeconds),
    signOutCookie: () => cookieHeaderFor('', 0),
  };
}

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, HASH_LENGTH_IN_BYTES);
}

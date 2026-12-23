// Keeps people signed in. After a good login we give the browser a random "session key"
// in a cookie. We store only a scrambled copy of that key, so a leaked database
// cannot be used to sign in.

import { randomBytes, createHash } from 'node:crypto';
import { parseCookies } from './http-helpers.js';

export const SESSION_COOKIE_NAME = 'pahuncha_session';
const HOURS_A_SESSION_LASTS = 12;
const SESSION_BYTES = 32;

function scramble(sessionKey) {
  return createHash('sha256').update(sessionKey).digest('hex');
}

export function createSession(database, userId) {
  const sessionKey = randomBytes(SESSION_BYTES).toString('base64url');
  const expiresAt = new Date(Date.now() + HOURS_A_SESSION_LASTS * 3600 * 1000).toISOString();
  database
    .prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .run(scramble(sessionKey), userId, expiresAt);
  return sessionKey;
}

// Returns the signed-in user for this request, or null.
export function findSignedInUser(database, request) {
  const sessionKey = parseCookies(request)[SESSION_COOKIE_NAME];
  if (!sessionKey) {
    return null;
  }
  const row = database
    .prepare(
      `SELECT users.id, users.username, users.display_name, users.role, sessions.expires_at
       FROM sessions JOIN users ON users.id = sessions.user_id
       WHERE sessions.token_hash = ? AND users.is_active = 1`,
    )
    .get(scramble(sessionKey));
  if (!row || row.expires_at <= new Date().toISOString()) {
    return null;
  }
  return { id: row.id, username: row.username, displayName: row.display_name, role: row.role };
}

export function endSession(database, request) {
  const sessionKey = parseCookies(request)[SESSION_COOKIE_NAME];
  if (sessionKey) {
    database.prepare('DELETE FROM sessions WHERE token_hash = ?').run(scramble(sessionKey));
  }
}

export function removeExpiredSessions(database) {
  database.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date().toISOString());
}

// The cookie text the browser will keep. HttpOnly hides it from page scripts.
export function buildSessionCookie(sessionKey, isSecure) {
  const maxAgeSeconds = HOURS_A_SESSION_LASTS * 3600;
  const parts = [
    `${SESSION_COOKIE_NAME}=${sessionKey}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isSecure) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function buildEmptySessionCookie(isSecure) {
  return buildSessionCookie('', isSecure).replace(/Max-Age=\d+/, 'Max-Age=0');
}

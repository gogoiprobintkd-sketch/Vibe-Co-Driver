// The sign-in, sign-out and "who am I" addresses of the app.
// Wrong passwords are slowed down: 5 wrong tries per name and computer, 25 per name overall,
// 30 per computer, then a 15 minute wait.

import { HttpError } from './http-helpers.js';
import { passwordMatches, hashPassword } from './passwords.js';
import { createRateLimiter } from './rate-limiter.js';
import { cleanText } from './validation.js';
import {
  createSession,
  endSession,
  buildSessionCookie,
  buildEmptySessionCookie,
} from './sessions.js';

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const WRONG_PASSWORD_MESSAGE = 'Wrong name or password.';
// Used so a name that does not exist takes as long to check as one that does.
const FAKE_PASSWORD_HASH = hashPassword('not-a-real-password');

export function makeAuthRoutes({ database, settings }) {
  const triesPerNameAndAddress = createRateLimiter({ maxTries: 5, windowMilliseconds: FIFTEEN_MINUTES });
  // Stops guessing from many different computers at one name. It can also lock the real owner
  // out for a while, which is the safer side of the trade.
  const triesPerNameFromAnywhere = createRateLimiter({ maxTries: 25, windowMilliseconds: FIFTEEN_MINUTES });
  const triesPerAddress = createRateLimiter({ maxTries: 30, windowMilliseconds: FIFTEEN_MINUTES });

  function findUserByName(username) {
    return database
      .prepare('SELECT * FROM users WHERE username = ? AND is_active = 1')
      .get(username);
  }

  function stopIfTooManyWrongTries(nameAndAddressKey, lowerName, clientAddress) {
    const isBlocked =
      triesPerNameAndAddress.isBlocked(nameAndAddressKey) ||
      triesPerNameFromAnywhere.isBlocked(lowerName) ||
      triesPerAddress.isBlocked(clientAddress);
    if (isBlocked) {
      throw new HttpError(429, 'Too many wrong tries. Please wait 15 minutes.');
    }
  }

  function login({ body, clientAddress, isHttps }) {
    const username = cleanText(body.username, 'Name', 50);
    const password = cleanText(body.password, 'Password', 200);
    const lowerName = username.toLowerCase();
    const nameAndAddressKey = `${clientAddress}|${lowerName}`;
    stopIfTooManyWrongTries(nameAndAddressKey, lowerName, clientAddress);
    const user = findUserByName(username);
    const passwordIsRight = passwordMatches(password, user ? user.password_hash : FAKE_PASSWORD_HASH);
    if (!user || !passwordIsRight) {
      triesPerNameAndAddress.recordTry(nameAndAddressKey);
      triesPerNameFromAnywhere.recordTry(lowerName);
      triesPerAddress.recordTry(clientAddress);
      throw new HttpError(401, WRONG_PASSWORD_MESSAGE);
    }
    triesPerNameAndAddress.forget(nameAndAddressKey);
    const sessionKey = createSession(database, user.id);
    const cookie = buildSessionCookie(sessionKey, settings.secureCookies || isHttps);
    return {
      status: 200,
      body: { role: user.role, displayName: user.display_name },
      headers: { 'Set-Cookie': cookie },
    };
  }

  function logout({ request, isHttps }) {
    endSession(database, request);
    const cookie = buildEmptySessionCookie(settings.secureCookies || isHttps);
    return { status: 200, body: { ok: true }, headers: { 'Set-Cookie': cookie } };
  }

  function whoAmI({ user }) {
    return { status: 200, body: { role: user.role, displayName: user.displayName } };
  }

  return [
    { method: 'POST', pattern: /^\/api\/login$/, who: 'anyone', handler: login },
    { method: 'POST', pattern: /^\/api\/logout$/, who: 'anyone', handler: logout },
    { method: 'GET', pattern: /^\/api\/me$/, who: 'signedIn', handler: whoAmI },
  ];
}

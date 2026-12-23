// The addresses for looking after sign-in people. Riders are added and removed by the shop only.
// Changing your own password is open to anyone signed in, and signs you out everywhere.

import { addRider, removeRider, setRiderPassword, changeOwnPassword } from './staff-accounts.js';
import { cleanText, cleanId, cleanUsername, cleanNewPassword } from './validation.js';
import { createRateLimiter } from './rate-limiter.js';
import { HttpError } from './http-helpers.js';
import { buildEmptySessionCookie } from './sessions.js';

const FIFTEEN_MINUTES = 15 * 60 * 1000;

export function makeStaffRoutes({ database, settings }) {
  const wrongCurrentPasswords = createRateLimiter({ maxTries: 5, windowMilliseconds: FIFTEEN_MINUTES });

  function createRider({ body }) {
    const rider = addRider(database, {
      username: cleanUsername(body.username),
      displayName: cleanText(body.displayName, 'Rider name', 50),
      password: cleanNewPassword(body.password),
    });
    return { status: 201, body: { rider } };
  }

  function deactivateRider({ params }) {
    removeRider(database, cleanId(params[0], 'Rider'));
    return { status: 200, body: { ok: true } };
  }

  function resetRiderPassword({ params, body }) {
    setRiderPassword(database, cleanId(params[0], 'Rider'), cleanNewPassword(body.password));
    return { status: 200, body: { ok: true } };
  }

  function changePassword({ user, body, isHttps }) {
    const rateKey = String(user.id);
    if (wrongCurrentPasswords.isBlocked(rateKey)) {
      throw new HttpError(429, 'Too many wrong tries. Please wait 15 minutes.');
    }
    const currentPassword = cleanText(body.currentPassword, 'Current password', 200);
    const newPassword = cleanNewPassword(body.newPassword);
    try {
      changeOwnPassword(database, user, currentPassword, newPassword);
    } catch (error) {
      wrongCurrentPasswords.recordTry(rateKey);
      throw error;
    }
    const cookie = buildEmptySessionCookie(settings.secureCookies || isHttps);
    return { status: 200, body: { ok: true }, headers: { 'Set-Cookie': cookie } };
  }

  return [
    { method: 'POST', pattern: /^\/api\/riders$/, who: 'shop', handler: createRider },
    { method: 'POST', pattern: /^\/api\/riders\/(\d+)\/remove$/, who: 'shop', handler: deactivateRider },
    { method: 'POST', pattern: /^\/api\/riders\/(\d+)\/password$/, who: 'shop', handler: resetRiderPassword },
    { method: 'POST', pattern: /^\/api\/me\/password$/, who: 'signedIn', handler: changePassword },
  ];
}

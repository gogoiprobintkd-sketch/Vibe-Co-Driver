// The one address for customers. No login: the long secret link is the key.
// Each visitor may ask at most 120 times a minute, so nobody can guess links quickly.

import { HttpError } from './http-helpers.js';
import { createRateLimiter } from './rate-limiter.js';
import { getTrackingView } from './tracking.js';

const ONE_MINUTE = 60 * 1000;

export function makeTrackRoutes({ database }) {
  const visitsPerAddress = createRateLimiter({ maxTries: 120, windowMilliseconds: ONE_MINUTE });

  function showParcel({ params, clientAddress }) {
    if (visitsPerAddress.isBlocked(clientAddress)) {
      throw new HttpError(429, 'Too many requests. Please wait a minute.');
    }
    visitsPerAddress.recordTry(clientAddress);
    return { status: 200, body: getTrackingView(database, params[0]) };
  }

  return [
    { method: 'GET', pattern: /^\/api\/track\/([A-Za-z0-9_-]{10,100})$/, who: 'anyone', handler: showParcel },
  ];
}

// Turns a password into a scrambled form we can store, and checks a typed password
// against it. We never store the real password.

import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';

const SALT_BYTES = 16;
const HASH_BYTES = 64;

export function hashPassword(password) {
  const salt = randomBytes(SALT_BYTES);
  const hash = scryptSync(password, salt, HASH_BYTES);
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

export function passwordMatches(password, storedValue) {
  const [saltHex, hashHex] = String(storedValue).split(':');
  if (!saltHex || !hashHex) {
    return false;
  }
  const salt = Buffer.from(saltHex, 'hex');
  const expectedHash = Buffer.from(hashHex, 'hex');
  const typedHash = scryptSync(password, salt, HASH_BYTES);
  return timingSafeEqual(typedHash, expectedHash);
}

// Turns a password into a scrambled form we can store, and checks a typed password against it.
// We never store the real password. scrypt is a slow, well-known scrambler built into Node.js.

const crypto = require('node:crypto');

const SALT_BYTES = 16;
const HASH_BYTES = 64;

function hashPassword(password) {
  const salt = crypto.randomBytes(SALT_BYTES).toString('hex');
  const hash = crypto.scryptSync(password, salt, HASH_BYTES).toString('hex');
  return `${salt}:${hash}`;
}

function passwordMatches(password, storedValue) {
  const [salt, storedHash] = String(storedValue).split(':');
  if (!salt || !storedHash) {
    return false;
  }
  const typedHash = crypto.scryptSync(password, salt, HASH_BYTES);
  const savedHash = Buffer.from(storedHash, 'hex');
  if (typedHash.length !== savedHash.length) {
    return false;
  }
  return crypto.timingSafeEqual(typedHash, savedHash);
}

// A made-up password for demo accounts: easy to type, hard to guess.
function makeFirstPassword() {
  return crypto.randomBytes(6).toString('hex');
}

// Used when the username does not exist, so a wrong username takes as long as a wrong password.
const DUMMY_STORED_VALUE = hashPassword('not-a-real-password');

module.exports = { hashPassword, passwordMatches, makeFirstPassword, DUMMY_STORED_VALUE };

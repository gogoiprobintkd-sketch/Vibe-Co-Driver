// Turns a password into something that cannot be turned back.
// If somebody steals our list, they still do not have the passwords.
import { isSameSecret } from '../../shared/app-tools.js';

const ROUNDS = 600_000; // Makes every guess slow for a thief. One sign-in still feels quick.
const NOBODY = { salt: '00000000000000000000000000000000', result: '' };

// The salt is random for each person, so two people with the same password look different.
export async function hashPassword(password) {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  return { salt, result: await grind(password, salt) };
}

// For an unknown email we do the same slow work, so the waiting time gives nothing away.
export async function isRightPassword(password, saved = NOBODY) {
  if (typeof password !== 'string' || password.length > 200) return false;
  const result = await grind(password.trim(), saved.salt);
  return isSameSecret(result, saved.result);
}

async function grind(password, salt) {
  const letters = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', letters.encode(password), 'PBKDF2', false, ['deriveBits']);
  const method = { name: 'PBKDF2', hash: 'SHA-256', salt: letters.encode(salt), iterations: ROUNDS };
  return toHex(new Uint8Array(await crypto.subtle.deriveBits(method, key, 256)));
}

function toHex(bytes) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

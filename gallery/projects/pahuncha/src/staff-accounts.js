// Looking after the people who sign in: the shop owner adds riders, removes riders,
// and sets a new password for a rider. Everyone can change their own password.
// Passwords are stored scrambled (see passwords.js), never as typed.

import { inTransaction } from './database.js';
import { HttpError } from './http-helpers.js';
import { hashPassword, passwordMatches } from './passwords.js';

export function addRider(database, { username, displayName, password }) {
  const taken = database.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (taken) {
    throw new HttpError(409, 'That sign-in name is already used.');
  }
  const result = database
    .prepare("INSERT INTO users (username, display_name, role, password_hash) VALUES (?, ?, 'rider', ?)")
    .run(username, displayName, hashPassword(password));
  return { id: Number(result.lastInsertRowid), username, displayName };
}

function findActiveRider(database, riderId) {
  const rider = database
    .prepare("SELECT id FROM users WHERE id = ? AND role = 'rider' AND is_active = 1")
    .get(riderId);
  if (!rider) {
    throw new HttpError(404, 'Rider not found.');
  }
}

function signEveryoneOut(database, userId) {
  database.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
}

// A rider with parcels still to carry cannot be removed, so no parcel is left without a rider.
export function removeRider(database, riderId) {
  return inTransaction(database, () => {
    findActiveRider(database, riderId);
    const unfinished = database
      .prepare("SELECT COUNT(*) AS total FROM deliveries WHERE rider_id = ? AND status IN ('assigned', 'picked_up')")
      .get(riderId).total;
    if (unfinished > 0) {
      throw new HttpError(409, 'This rider still has parcels. Give them to another rider first.');
    }
    database.prepare('UPDATE users SET is_active = 0 WHERE id = ?').run(riderId);
    signEveryoneOut(database, riderId);
  });
}

export function setRiderPassword(database, riderId, newPassword) {
  findActiveRider(database, riderId);
  database
    .prepare('UPDATE users SET password_hash = ? WHERE id = ?')
    .run(hashPassword(newPassword), riderId);
  signEveryoneOut(database, riderId);
}

export function changeOwnPassword(database, user, currentPassword, newPassword) {
  const row = database.prepare('SELECT password_hash FROM users WHERE id = ?').get(user.id);
  if (!passwordMatches(currentPassword, row.password_hash)) {
    throw new HttpError(400, 'Your current password is wrong.');
  }
  database
    .prepare('UPDATE users SET password_hash = ? WHERE id = ?')
    .run(hashPassword(newPassword), user.id);
  signEveryoneOut(database, user.id);
}

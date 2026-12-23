// Fills an empty database with practice data so the app can be tried right away.
// All names, phone numbers and addresses here are made up.
// Practice passwords are made fresh and random each time, and are never written in the code.
// This must be switched off when going live (DEMO_DATA=off).

import { randomBytes } from 'node:crypto';
import { hashPassword } from './passwords.js';
import { createDelivery } from './shop-deliveries.js';
import { markPickedUp, markDelivered } from './rider-deliveries.js';

const PRACTICE_PEOPLE = [
  { username: 'shop', displayName: 'Hill Road Store', role: 'shop' },
  { username: 'rider1', displayName: 'Imran', role: 'rider' },
  { username: 'rider2', displayName: 'Kavya', role: 'rider' },
];

const PASSWORD_BYTES = 6;

function makePracticeParcel(number, customerName, address, parcelDescription) {
  return {
    requestId: `demo-parcel-${number}`,
    customerName,
    customerPhone: `555010000${number}`,
    address,
    parcelDescription,
  };
}

const PRACTICE_PARCELS = [
  makePracticeParcel(1, 'Meera', '12 Lake Lane, blue gate', 'Box of notebooks'),
  makePracticeParcel(2, 'Arjun', '7 Station Road, second floor', 'Two bags of rice'),
  makePracticeParcel(3, 'Nisha', '3 Garden Street', 'Small gift box'),
  makePracticeParcel(4, 'Dev', '9 Old Market, above the bakery', 'Phone charger'),
];

// Saves the practice people and returns their ids and the passwords we invented.
function addPracticeUsers(database) {
  const insertUser = database.prepare(
    'INSERT INTO users (username, display_name, role, password_hash) VALUES (?, ?, ?, ?)',
  );
  const userIds = {};
  const logins = [];
  for (const person of PRACTICE_PEOPLE) {
    const password = randomBytes(PASSWORD_BYTES).toString('hex');
    const result = insertUser.run(person.username, person.displayName, person.role, hashPassword(password));
    userIds[person.username] = Number(result.lastInsertRowid);
    logins.push({ username: person.username, role: person.role, password });
  }
  return { userIds, logins };
}

function addPracticeDeliveries(database, userIds) {
  const [first, second, third, fourth] = PRACTICE_PARCELS;
  createDelivery(database, { ...first, riderId: userIds.rider1 });
  const onTheWay = createDelivery(database, { ...second, riderId: userIds.rider1 });
  createDelivery(database, { ...third, riderId: null });
  const finished = createDelivery(database, { ...fourth, riderId: userIds.rider2 });

  markPickedUp(database, onTheWay.id, userIds.rider1);
  markPickedUp(database, finished.id, userIds.rider2);
  const finishedCode = database
    .prepare('SELECT handover_code FROM deliveries WHERE id = ?')
    .get(finished.id).handover_code;
  markDelivered(database, finished.id, userIds.rider2, finishedCode);
}

// Does nothing if there are already users, so real data is never touched.
// Returns the practice logins when it added data, otherwise null.
export function seedDemoDataIfEmpty(database) {
  const userCount = database.prepare('SELECT COUNT(*) AS total FROM users').get().total;
  if (userCount > 0) {
    return null;
  }
  const { userIds, logins } = addPracticeUsers(database);
  addPracticeDeliveries(database, userIds);
  return logins;
}

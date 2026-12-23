// Checks about people and their accounts: adding and removing riders, passwords,
// sign-in limits, and that the daily backup is a real, readable copy of the data.

import { DatabaseSync } from 'node:sqlite';
import { randomBytes } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  check, send, signIn, makeParcel, tempFolder, readPracticePassword,
} from './test-helpers.mjs';

// Made-up passwords for the throw-away test database, fresh on every run.
const makeTestPassword = () => randomBytes(8).toString('hex');
const FIRST_PASSWORD = makeTestPassword();
const SECOND_PASSWORD = makeTestPassword();
const OWNER_NEW_PASSWORD = makeTestPassword();
const TOO_SHORT_PASSWORD = '1234567'.slice(0, 5);

const NEW_RIDER = { displayName: 'Rider Three', username: 'rider3', password: FIRST_PASSWORD };

async function testAddingRiders(shop) {
  const added = await send(shop, 'POST', '/api/riders', NEW_RIDER);
  check('shop adds a rider', added.status === 201);
  const duplicate = await send(shop, 'POST', '/api/riders', NEW_RIDER);
  check('same sign-in name twice is refused (409)', duplicate.status === 409);
  const weakRider = { ...NEW_RIDER, username: 'rider4', password: TOO_SHORT_PASSWORD };
  const weak = await send(shop, 'POST', '/api/riders', weakRider);
  check('a short password is refused (400)', weak.status === 400);
  const badNameRider = { ...NEW_RIDER, username: 'a b!' };
  const badName = await send(shop, 'POST', '/api/riders', badNameRider);
  check('a sign-in name with spaces is refused (400)', badName.status === 400);
  const rider3 = await signIn('rider3', NEW_RIDER.password);
  const riderAdds = await send(rider3, 'POST', '/api/riders', { ...NEW_RIDER, username: 'rider5' });
  check('a rider cannot add riders (403)', riderAdds.status === 403);
  return { riderId: added.json.rider.id, rider3 };
}

async function testRiderPasswordReset(shop, riderId, rider3) {
  const resetPath = `/api/riders/${riderId}/password`;
  const reset = await send(shop, 'POST', resetPath, { password: SECOND_PASSWORD });
  check('shop sets a new rider password', reset.status === 200);
  const oldSession = await send(rider3, 'GET', '/api/my-deliveries');
  check('the rider is signed out by the reset (401)', oldSession.status === 401);
  const oldLogin = { username: 'rider3', password: FIRST_PASSWORD };
  const oldPassword = await send({}, 'POST', '/api/login', oldLogin);
  check('the old password stops working (401)', oldPassword.status === 401);
  await signIn('rider3', SECOND_PASSWORD);
}

async function testRemovingRiders(shop, riderId) {
  const parcel = makeParcel('test-request-0010', { riderId });
  const created = await send(shop, 'POST', '/api/deliveries', parcel);
  const blocked = await send(shop, 'POST', `/api/riders/${riderId}/remove`);
  check('a rider with parcels cannot be removed (409)', blocked.status === 409);
  await send(shop, 'POST', `/api/deliveries/${created.json.delivery.id}/cancel`);
  const removed = await send(shop, 'POST', `/api/riders/${riderId}/remove`);
  check('a rider without parcels can be removed', removed.status === 200);
  const removedLogin = { username: 'rider3', password: SECOND_PASSWORD };
  const login = await send({}, 'POST', '/api/login', removedLogin);
  check('a removed rider cannot sign in (401)', login.status === 401);
}

async function testOwnPasswordChange() {
  const owner = await signIn('shop');
  const wrongCurrent = await send(owner, 'POST', '/api/me/password',
    { currentPassword: makeTestPassword(), newPassword: OWNER_NEW_PASSWORD });
  check('wrong current password is refused (400)', wrongCurrent.status === 400);
  const oldCookie = owner.cookie;
  const rightCurrent = await send(owner, 'POST', '/api/me/password',
    { currentPassword: readPracticePassword('shop'), newPassword: OWNER_NEW_PASSWORD });
  check('owner changes their own password', rightCurrent.status === 200);
  const afterwards = await send({ cookie: oldCookie }, 'GET', '/api/me');
  check('the old session is closed after a password change (401)', afterwards.status === 401);
  await signIn('shop', OWNER_NEW_PASSWORD);
}

// The proxy header lets the limit tell visitors apart: one visitor locked out must not
// lock out another.
async function testSignInLimits() {
  const wrongLogin = { username: 'nobody', password: 'x' };
  let lastStatus = 0;
  for (let tryNumber = 1; tryNumber <= 6; tryNumber++) {
    const answer = await send({}, 'POST', '/api/login', wrongLogin, { 'X-Forwarded-For': '10.0.0.1' });
    lastStatus = answer.status;
  }
  check('repeated wrong logins are slowed down (429)', lastStatus === 429);
  const otherVisitor = await send({}, 'POST', '/api/login',
    { username: 'someone-else', password: 'x' }, { 'X-Forwarded-For': '10.0.0.2' });
  check('another visitor is not locked out (401)', otherVisitor.status === 401);
}

async function testLimitsAndSignOut() {
  // The owner changed their password above, so sign in again with the new one.
  const shop = await signIn('shop', OWNER_NEW_PASSWORD);
  const hugeParcel = makeParcel('test-request-0006', { address: 'x'.repeat(20000) });
  const tooBig = await send(shop, 'POST', '/api/deliveries', hugeParcel);
  check('a huge request is refused (413)', tooBig.status === 413);
  await send(shop, 'POST', '/api/logout');
  const afterLogout = await send(shop, 'GET', '/api/deliveries');
  check('after sign out the old cookie stops working (401)', afterLogout.status === 401);
}

// A backup is only worth something if it can be opened and holds the data.
function testBackupIsReadable() {
  const backupFolder = join(tempFolder, 'backups');
  const backupFiles = readdirSync(backupFolder).filter((name) => name.endsWith('.db'));
  check('a backup file was made', backupFiles.length >= 1);
  const backup = new DatabaseSync(join(backupFolder, backupFiles[0]), { readOnly: true });
  const users = backup.prepare('SELECT COUNT(*) AS total FROM users').get().total;
  const deliveries = backup.prepare('SELECT COUNT(*) AS total FROM deliveries').get().total;
  backup.close();
  check('the backup can be opened and holds the practice data', users === 3 && deliveries === 4);
}

export async function runAccountChecks(shop) {
  const { riderId, rider3 } = await testAddingRiders(shop);
  await testRiderPasswordReset(shop, riderId, rider3);
  await testRemovingRiders(shop, riderId);
  await testOwnPasswordChange();
  await testSignInLimits();
  testBackupIsReadable();
  await testLimitsAndSignOut();
}

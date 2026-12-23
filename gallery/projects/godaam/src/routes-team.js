// The owner's Team screen: see the staff logins, add one, give a new password, or turn a login off.
// A login that is turned off is signed out at once and cannot sign in again.

const config = require('./config');
const { HttpError, cleanText } = require('./validate');
const { hashPassword } = require('./passwords');
const { makeUser } = require('./first-data');
const sessions = require('./sessions');

const OWNER_ONLY = ['owner'];
const USERNAME_PATTERN = /^[a-z0-9._-]{3,30}$/;

function listUsers(context) {
  const users = context.data.users.map((user) => ({
    id: user.id, name: user.name, username: user.username, role: user.role, active: user.active,
  }));
  context.reply(200, { users });
}

function readNewPassword(value) {
  const password = cleanText(value, 'Password', config.MAX_PASSWORD_LENGTH);
  if (password.length < config.MIN_PASSWORD_LENGTH) {
    throw new HttpError(400, `Password must be at least ${config.MIN_PASSWORD_LENGTH} letters long.`);
  }
  return password;
}

function addStaffLogin(context) {
  const name = cleanText(context.body.name, 'Name', 40);
  const username = cleanText(context.body.username, 'Username', 30).toLowerCase();
  const password = readNewPassword(context.body.password);
  if (!USERNAME_PATTERN.test(username)) {
    throw new HttpError(400, 'Username must be 3 to 30 letters, numbers, dots, dashes or underscores.');
  }
  if (context.data.users.some((user) => user.username === username)) {
    throw new HttpError(400, 'That username is already used.');
  }
  // Every login made here is staff. There is only one owner.
  const staffUser = makeUser(name, username, 'staff', password);
  context.data.users.push(staffUser);
  context.save();
  context.reply(201, { id: staffUser.id });
}

function findStaffMember(context) {
  const user = context.data.users.find((candidate) => candidate.id === context.params.id);
  if (!user) {
    throw new HttpError(404, 'That person was not found.');
  }
  if (user.role !== 'staff') {
    throw new HttpError(400, 'Only staff logins can be changed here. Use the Account screen for your own password.');
  }
  return user;
}

function giveNewPassword(context) {
  const staffUser = findStaffMember(context);
  staffUser.passwordHash = hashPassword(readNewPassword(context.body.password));
  sessions.endAllSessionsOfUser(staffUser.id);
  context.save();
  context.reply(200, { ok: true });
}

function turnLoginOnOrOff(context) {
  const staffUser = findStaffMember(context);
  if (typeof context.body.active !== 'boolean') {
    throw new HttpError(400, 'Please say true or false for active.');
  }
  staffUser.active = context.body.active;
  if (!staffUser.active) {
    sessions.endAllSessionsOfUser(staffUser.id);
  }
  context.save();
  context.reply(200, { ok: true });
}

module.exports = [
  { method: 'GET', path: '/api/users', roles: OWNER_ONLY, handler: listUsers },
  { method: 'POST', path: '/api/users', roles: OWNER_ONLY, handler: addStaffLogin },
  { method: 'POST', path: '/api/users/:id/password', roles: OWNER_ONLY, handler: giveNewPassword },
  { method: 'POST', path: '/api/users/:id/active', roles: OWNER_ONLY, handler: turnLoginOnOrOff },
];

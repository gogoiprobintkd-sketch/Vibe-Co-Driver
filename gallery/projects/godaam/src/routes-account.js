// Sign in, sign out, "who am I", and changing your own password.
// Sign-in is the only part of the server that works without a session.

const config = require('./config');
const { HttpError, cleanText } = require('./validate');
const { passwordMatches, hashPassword, DUMMY_STORED_VALUE } = require('./passwords');
const sessions = require('./sessions');
const { sessionCookieText, clearedCookieText, callerAddress } = require('./http-helpers');

function describeUser(user) {
  return { id: user.id, name: user.name, username: user.username, role: user.role };
}

function stopIfLocked(keys) {
  const minutes = Math.max(...keys.map((key) => sessions.minutesToWait(key)));
  if (minutes > 0) {
    const minuteWord = minutes === 1 ? 'minute' : 'minutes';
    throw new HttpError(429, `Too many wrong tries. Please wait ${minutes} ${minuteWord} and try again.`);
  }
}

function signIn(context) {
  const username = cleanText(context.body.username, 'Username', 40).toLowerCase();
  const password = cleanText(context.body.password, 'Password', config.MAX_PASSWORD_LENGTH);
  const address = callerAddress(context.request);
  const nameOnThisComputerKey = `name-here:${username}|${address}`;
  const nameAnywhereKey = `name:${username}`;
  const computerKey = `computer:${address}`;
  stopIfLocked([nameOnThisComputerKey, nameAnywhereKey, computerKey]);

  const user = context.data.users.find((candidate) => candidate.username === username);
  const storedValue = user ? user.passwordHash : DUMMY_STORED_VALUE;
  const isPasswordRight = passwordMatches(password, storedValue);

  if (!user || !user.active || !isPasswordRight) {
    sessions.noteWrongLogin(nameOnThisComputerKey, config.MAX_WRONG_LOGINS);
    sessions.noteWrongLogin(nameAnywhereKey, config.MAX_WRONG_LOGINS_FOR_NAME_ANYWHERE);
    sessions.noteWrongLogin(computerKey, config.MAX_WRONG_LOGINS_PER_COMPUTER);
    throw new HttpError(401, 'Wrong username or password.');
  }

  sessions.forgetWrongLogins(nameOnThisComputerKey);
  const token = sessions.startSession(user.id);
  context.reply(200, { user: describeUser(user) }, { 'Set-Cookie': sessionCookieText(token) });
}

function signOut(context) {
  sessions.endSession(context.sessionToken);
  context.reply(200, { ok: true }, { 'Set-Cookie': clearedCookieText() });
}

function whoAmI(context) {
  context.reply(200, { user: describeUser(context.user), isDemo: Boolean(context.data.meta.isDemo) });
}

function changeOwnPassword(context) {
  const currentPassword = cleanText(context.body.currentPassword, 'Current password', config.MAX_PASSWORD_LENGTH);
  const newPassword = cleanText(context.body.newPassword, 'New password', config.MAX_PASSWORD_LENGTH);
  if (newPassword.length < config.MIN_PASSWORD_LENGTH) {
    throw new HttpError(400, `New password must be at least ${config.MIN_PASSWORD_LENGTH} letters long.`);
  }
  if (!passwordMatches(currentPassword, context.user.passwordHash)) {
    throw new HttpError(400, 'Your current password is not right.');
  }
  context.user.passwordHash = hashPassword(newPassword);
  context.save();
  sessions.endAllSessionsOfUser(context.user.id, context.sessionToken);
  context.reply(200, { ok: true });
}

module.exports = [
  { method: 'POST', path: '/api/login', roles: 'public', handler: signIn },
  { method: 'POST', path: '/api/logout', roles: ['owner', 'staff'], handler: signOut },
  { method: 'GET', path: '/api/me', roles: ['owner', 'staff'], handler: whoAmI },
  { method: 'POST', path: '/api/change-password', roles: ['owner', 'staff'], handler: changeOwnPassword },
];

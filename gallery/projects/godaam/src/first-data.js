// Creates the information the app starts with the very first time it runs:
// an owner login, a staff login, and (unless told otherwise) practice shop data.

const fs = require('node:fs');
const path = require('node:path');
const { hashPassword, makeFirstPassword } = require('./passwords');
const { makeDemoShop } = require('./demo-data');
const { newId } = require('./store');
const { MIN_PASSWORD_LENGTH } = require('./config');

function makeUser(name, username, role, password) {
  return {
    id: newId('user'),
    name,
    username,
    role,
    passwordHash: hashPassword(password),
    active: true,
    createdAt: new Date().toISOString(),
  };
}

function assertPasswordIsLongEnough(password, settingName) {
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`${settingName} must be at least ${MIN_PASSWORD_LENGTH} letters long.`);
  }
}

// Passwords can be chosen with OWNER_PASSWORD and STAFF_PASSWORD. Otherwise we make random ones.
function makeFirstData(options) {
  const ownerPassword = options.ownerPassword || makeFirstPassword();
  const staffPassword = options.staffPassword || makeFirstPassword();
  assertPasswordIsLongEnough(ownerPassword, 'OWNER_PASSWORD');
  assertPasswordIsLongEnough(staffPassword, 'STAFF_PASSWORD');

  const owner = makeUser('Shop Owner', 'owner', 'owner', ownerPassword);
  const staff = makeUser('Shop Staff', 'staff', 'staff', staffPassword);
  const data = {
    meta: { isDemo: false },
    users: [owner, staff],
    suppliers: [],
    products: [],
    incomingOrders: [],
    movements: [],
  };

  if (!options.startEmpty) {
    makeDemoShop(data, owner.id, staff.id);
    data.meta.isDemo = true;
  }

  if (options.firstPasswordsFile) {
    saveFirstPasswords(options.firstPasswordsFile, ownerPassword, staffPassword);
  }
  return data;
}

function saveFirstPasswords(filePath, ownerPassword, staffPassword) {
  const lines = [
    'First passwords for Godaam. Sign in, then change them on the Account screen, then delete this file.',
    `Owner  username: owner  password: ${ownerPassword}`,
    `Staff  username: staff  password: ${staffPassword}`,
  ];
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, lines.join('\n') + '\n');
  console.log('\n' + lines.join('\n') + '\n');
}

module.exports = { makeFirstData, makeUser };

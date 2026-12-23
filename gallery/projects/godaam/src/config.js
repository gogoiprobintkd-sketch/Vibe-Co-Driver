// Settings and fixed numbers used by the whole server.
// Settings come from the environment (PORT, HOST, ...).
// Fixed numbers are named here so nobody has to guess what "14" means.

const path = require('node:path');

const DEFAULT_PORT = 3000;

function readPort() {
  const portText = process.env.PORT;
  if (!portText) {
    return DEFAULT_PORT;
  }
  const port = Number(portText);
  const isValidPort = Number.isInteger(port) && port >= 0 && port <= 65535;
  if (!isValidPort) {
    console.warn(`PORT "${portText}" is not a valid port number. Using ${DEFAULT_PORT} instead.`);
    return DEFAULT_PORT;
  }
  return port;
}

const MILLISECONDS_IN_A_DAY = 24 * 60 * 60 * 1000;

module.exports = {
  PORT: readPort(),
  // 127.0.0.1 means "only this computer". Use start-on-phone-wifi.bat to let a phone on your Wi-Fi in.
  HOST: process.env.HOST || '127.0.0.1',
  DATA_FILE: process.env.DATA_FILE || path.join(__dirname, '..', 'data', 'godaam-data.json'),
  PUBLIC_FOLDER: path.join(__dirname, '..', 'public'),
  COOKIE_SECURE: process.env.COOKIE_SECURE === '1',
  START_EMPTY: process.env.GODAAM_START_EMPTY === '1',
  // Set TRUST_PROXY=1 only when a hosting service sits in front of the app and passes on the visitor's address.
  TRUST_PROXY: process.env.TRUST_PROXY === '1',
  // The shop's clock, so 'today' is right even when the server runs in another country.
  SHOP_TIME_ZONE: process.env.SHOP_TIME_ZONE || 'Asia/Kolkata',
  // Optional second place for backups, for example a folder on another drive or a cloud-synced folder.
  BACKUP_FOLDER: process.env.BACKUP_FOLDER || '',

  MILLISECONDS_IN_A_DAY,
  SESSION_HOURS: 12,
  MAX_BODY_BYTES: 50 * 1024,
  MIN_PASSWORD_LENGTH: 8,
  MAX_PASSWORD_LENGTH: 100,

  // Wrong password tries: after this many, that username on that computer must wait.
  MAX_WRONG_LOGINS: 5,
  // A username typed wrong from many computers is also slowed, but much later,
  // so a stranger cannot easily lock the owner out.
  MAX_WRONG_LOGINS_FOR_NAME_ANYWHERE: 30,
  // One computer may mistype more often in total (for example a shop where everyone shares one device).
  MAX_WRONG_LOGINS_PER_COMPUTER: 20,
  LOGIN_LOCK_MINUTES: 5,

  // How we guess "days left": average sales over the last 14 days.
  SALES_WINDOW_DAYS: 14,
  // An item with this many days (or fewer) of stock left counts as "low".
  LOW_DAYS_LEFT: 5,

  MAX_QUANTITY: 1000000,
  MAX_MONEY: 10000000,
  BACKUPS_TO_KEEP: 7,
};

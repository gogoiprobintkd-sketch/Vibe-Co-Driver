// Reads the settings for the website: the PORT and the owner's password.
// Real environment settings win. Otherwise a ".env" file is used.
// On the very first start, a ".env" file with a random owner password is made for you.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ENV_FILE = path.join(__dirname, '..', '.env');
const DEFAULT_PORT = 3000;
const PASSWORD_BYTES = 12;

function readEnvFile() {
  const settings = {};
  if (!fs.existsSync(ENV_FILE)) {
    return settings;
  }
  const lines = fs.readFileSync(ENV_FILE, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmedLine = line.trim();
    if (trimmedLine === '' || trimmedLine.startsWith('#')) {
      continue;
    }
    const equalsPosition = trimmedLine.indexOf('=');
    if (equalsPosition === -1) {
      continue;
    }
    const settingName = trimmedLine.slice(0, equalsPosition).trim();
    const settingValue = trimmedLine.slice(equalsPosition + 1).trim();
    settings[settingName] = settingValue;
  }
  return settings;
}

function createEnvFileWithRandomPassword() {
  const randomPassword = crypto.randomBytes(PASSWORD_BYTES).toString('hex');
  const fileText = 'PORT=' + DEFAULT_PORT + '\nOWNER_PASSWORD=' + randomPassword + '\n';
  fs.writeFileSync(ENV_FILE, fileText, { flag: 'wx' });
  console.log('First start: a new owner password was saved in the file ".env".');
}

function loadSettings() {
  const hasPasswordInEnvironment = Boolean(process.env.OWNER_PASSWORD);
  if (!hasPasswordInEnvironment && !fs.existsSync(ENV_FILE)) {
    createEnvFileWithRandomPassword();
  }
  const fileSettings = readEnvFile();
  const wantedPort = Number(process.env.PORT || fileSettings.PORT || DEFAULT_PORT);
  const port = Number.isInteger(wantedPort) && wantedPort > 0 ? wantedPort : DEFAULT_PORT;
  const ownerPassword = process.env.OWNER_PASSWORD || fileSettings.OWNER_PASSWORD || '';
  // Set TRUST_PROXY=true only when a hosting service sits in front and adds X-Forwarded-For.
  const trustProxy = (process.env.TRUST_PROXY || fileSettings.TRUST_PROXY) === 'true';
  return { port, ownerPassword, trustProxy };
}

module.exports = { loadSettings };

// Reads the shop's settings (port number and owner password).
// Settings come from the computer's environment, or from a ".env" file next to server.js.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const projectFolder = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const DEFAULT_PORT = 3000;
const HIGHEST_PORT_NUMBER = 65535;
const MINIMUM_PASSWORD_LENGTH = 8;

// Turns the lines of a ".env" file ("NAME=value") into an object.
function readEnvFile(filePath) {
  const settings = {};
  if (!fs.existsSync(filePath)) {
    return settings;
  }
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmedLine = line.trim();
    const isComment = trimmedLine.startsWith('#');
    const equalsSignPosition = trimmedLine.indexOf('=');
    if (isComment || equalsSignPosition < 1) {
      continue;
    }
    const name = trimmedLine.slice(0, equalsSignPosition).trim();
    const value = trimmedLine.slice(equalsSignPosition + 1).trim();
    settings[name] = value;
  }
  return settings;
}

function chooseFirstValue(name, fileSettings) {
  if (process.env[name]) {
    return process.env[name];
  }
  return fileSettings[name] || '';
}

function choosePort(rawPort) {
  const port = Number(rawPort);
  const isValidPort = Number.isInteger(port) && port > 0 && port <= HIGHEST_PORT_NUMBER;
  return isValidPort ? port : DEFAULT_PORT;
}

// If the owner did not choose a password, make a random one so the shop is never open.
function chooseOwnerPassword(rawPassword) {
  if (rawPassword.length >= MINIMUM_PASSWORD_LENGTH) {
    return { ownerPassword: rawPassword, passwordWasGenerated: false };
  }
  const randomPassword = crypto.randomBytes(9).toString('base64url');
  return { ownerPassword: randomPassword, passwordWasGenerated: true };
}

export function loadConfig() {
  const fileSettings = readEnvFile(path.join(projectFolder, '.env'));
  const { ownerPassword, passwordWasGenerated } = chooseOwnerPassword(
    chooseFirstValue('OWNER_PASSWORD', fileSettings)
  );
  return {
    port: choosePort(chooseFirstValue('PORT', fileSettings)),
    ownerPassword,
    passwordWasGenerated,
    isBehindTrustedProxy: chooseFirstValue('TRUST_PROXY', fileSettings) === 'true',
    projectFolder,
    publicFolder: path.join(projectFolder, 'public'),
    databasePath: process.env.DATABASE_PATH || path.join(projectFolder, 'data', 'shop.db'),
  };
}

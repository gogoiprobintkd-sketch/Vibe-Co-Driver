// Keeps all shop information in one JSON file on this computer.
// The file is written safely (new copy first, then swapped in) so a power cut cannot leave half a file.
// Node.js handles one request at a time here, so two people cannot change stock at the exact same moment.

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { BACKUPS_TO_KEEP, BACKUP_FOLDER } = require('./config');

function readDataFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return null;
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeDataFile(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.tmp`;
  fs.writeFileSync(temporaryPath, JSON.stringify(data, null, 2));
  fs.renameSync(temporaryPath, filePath);
}

// Keeps the newest few files in a folder and removes older ones.
// Names contain the date, so sorting by name sorts by age.
function removeOldBackups(backupFolder) {
  const oldestFirst = fs.readdirSync(backupFolder).filter((name) => name.endsWith('.json')).sort();
  const tooMany = oldestFirst.length - BACKUPS_TO_KEEP;
  for (let index = 0; index < tooMany; index++) {
    fs.unlinkSync(path.join(backupFolder, oldestFirst[index]));
  }
}

function copyIntoBackupFolder(filePath, backupFolder) {
  fs.mkdirSync(backupFolder, { recursive: true });
  const today = new Date().toISOString().slice(0, 10);
  const backupPath = path.join(backupFolder, `godaam-data-${today}.json`);
  if (!fs.existsSync(backupPath)) {
    fs.copyFileSync(filePath, backupPath);
  }
  removeOldBackups(backupFolder);
}

// One copy per day next to the data file, and another in BACKUP_FOLDER if that setting is chosen.
// A problem with the second place must never stop the shop from working, so it only prints a warning.
function makeDailyBackup(filePath) {
  if (!fs.existsSync(filePath)) {
    return;
  }
  copyIntoBackupFolder(filePath, path.join(path.dirname(filePath), 'backups'));
  if (BACKUP_FOLDER) {
    try {
      copyIntoBackupFolder(filePath, BACKUP_FOLDER);
    } catch (error) {
      console.warn(`Could not copy the backup to ${BACKUP_FOLDER}: ${error.message}`);
    }
  }
}

function newId(prefix) {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

// Opens the data file. If there is none yet, makeFirstData() creates the starting information.
function openStore(filePath, makeFirstData) {
  makeDailyBackup(filePath);
  let data = readDataFile(filePath);
  if (data === null) {
    data = makeFirstData();
    writeDataFile(filePath, data);
  }
  return {
    data,
    save() {
      writeDataFile(filePath, data);
      // The server may run for many days, so the daily copy is also made while it runs.
      makeDailyBackup(filePath);
    },
  };
}

module.exports = { openStore, newId, makeDailyBackup };

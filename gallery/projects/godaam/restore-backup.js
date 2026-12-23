// Puts an older backup back as the shop's data.
// Use:  node restore-backup.js data/backups/godaam-data-2026-12-23.json
// Stop the server first. Your current data is NOT thrown away: it is saved next to it as "before-restore".

const fs = require('node:fs');
const path = require('node:path');
const config = require('./src/config');

const REQUIRED_LISTS = ['users', 'suppliers', 'products', 'incomingOrders', 'movements'];

function looksLikeShopData(data) {
  return data !== null && typeof data === 'object' && REQUIRED_LISTS.every((name) => Array.isArray(data[name]));
}

// Returns the path where the data that was replaced has been kept.
function restoreBackup(backupPath, dataFile) {
  let backupData = null;
  try {
    backupData = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
  } catch (error) {
    backupData = null;
  }
  if (!looksLikeShopData(backupData)) {
    throw new Error('That file does not look like Godaam shop data, so nothing was changed.');
  }
  let keptCopyPath = null;
  if (fs.existsSync(dataFile)) {
    const timeText = new Date().toISOString().replace(/[:.]/g, '-');
    keptCopyPath = path.join(path.dirname(dataFile), `before-restore-${timeText}.json`);
    fs.copyFileSync(dataFile, keptCopyPath);
  }
  fs.copyFileSync(backupPath, dataFile);
  return keptCopyPath;
}

function main() {
  const backupPath = process.argv[2];
  if (!backupPath) {
    console.log('Say which backup to use, for example:');
    console.log('node restore-backup.js data/backups/godaam-data-2026-12-23.json');
    process.exitCode = 1;
    return;
  }
  try {
    const keptCopyPath = restoreBackup(backupPath, config.DATA_FILE);
    console.log(`Done. The shop data is now the one from ${backupPath}.`);
    if (keptCopyPath) {
      console.log(`The data you had before was kept in ${keptCopyPath}.`);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

if (require.main === module) {
  main();
}

module.exports = { restoreBackup };

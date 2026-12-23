// Makes safe copies of the saved data, so a broken disk or a mistake is not the end.
// A copy is made when the server starts and then once a day. The newest 7 copies are kept.
// Copies sit on the same disk, so also copy the "backups" folder somewhere else now and then.

import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const BACKUPS_TO_KEEP = 7;
const ONE_DAY = 24 * 60 * 60 * 1000;

// Saves one copy and returns its file path. VACUUM INTO writes a clean, complete copy
// even while the app is running.
export function makeBackup(database, backupFolder) {
  mkdirSync(backupFolder, { recursive: true });
  const timeForFileName = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFile = join(backupFolder, `pahuncha-${timeForFileName}.db`);
  const safeFilePath = backupFile.replaceAll("'", "''");
  database.exec(`VACUUM INTO '${safeFilePath}'`);
  return backupFile;
}

// File names start with the date, so sorting them puts the oldest first.
export function removeOldBackups(backupFolder) {
  const backupFiles = readdirSync(backupFolder)
    .filter((fileName) => fileName.startsWith('pahuncha-') && fileName.endsWith('.db'))
    .sort();
  const tooOld = backupFiles.slice(0, Math.max(0, backupFiles.length - BACKUPS_TO_KEEP));
  for (const fileName of tooOld) {
    rmSync(join(backupFolder, fileName));
  }
}

export function startDailyBackups(database, backupFolder, reportProblem) {
  function backUpNow() {
    try {
      makeBackup(database, backupFolder);
      removeOldBackups(backupFolder);
    } catch (error) {
      reportProblem('Backup failed', error);
    }
  }
  backUpNow();
  setInterval(backUpNow, ONE_DAY).unref();
}

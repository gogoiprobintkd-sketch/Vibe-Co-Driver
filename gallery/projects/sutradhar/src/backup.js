// Makes a safe copy of the shop's database (all orders and products) into a backup folder.
// A plain file copy can catch the database half-written; "VACUUM INTO" makes a clean, complete copy.
import fs from 'node:fs';
import path from 'node:path';

// Example result: shop-2026-12-23T07-30-00.db (colons are not allowed in Windows file names)
function backupFileName() {
  const timeText = new Date().toISOString().slice(0, 19).replaceAll(':', '-');
  return `shop-${timeText}.db`;
}

export function backUpDatabase(database, backupFolder) {
  fs.mkdirSync(backupFolder, { recursive: true });
  const backupPath = path.join(backupFolder, backupFileName());
  database.prepare('VACUUM INTO ?').run(backupPath);
  return backupPath;
}

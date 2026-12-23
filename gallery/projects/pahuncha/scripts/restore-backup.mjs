// Puts a saved copy back as the live data.
// 1. Stop the server first (Ctrl+C).
// 2. Run:  node scripts/restore-backup.mjs data/backups/pahuncha-2026-12-23T10-00-00-000Z.db
// The data you have now is first kept as "<database>.before-restore", so nothing is lost.

import { copyFileSync, existsSync } from 'node:fs';

const backupFile = process.argv[2];
const databaseFile = process.env.DATABASE_FILE || 'data/pahuncha.db';

if (!backupFile || !existsSync(backupFile)) {
  console.log('Tell me which backup to restore, for example:');
  console.log('  node scripts/restore-backup.mjs data/backups/pahuncha-<date>.db');
  process.exit(1);
}

if (existsSync(databaseFile)) {
  copyFileSync(databaseFile, `${databaseFile}.before-restore`);
  console.log(`Current data kept as ${databaseFile}.before-restore`);
}
copyFileSync(backupFile, databaseFile);
console.log(`Restored ${backupFile} into ${databaseFile}. You can start the server now.`);

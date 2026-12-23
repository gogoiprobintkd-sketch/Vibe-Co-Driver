// Makes a backup copy of the shop's data. Run it with:  node backup.js
// The copy is saved in the "data/backups" folder. Keep a copy somewhere else too (a pen drive or cloud drive).
// To restore: stop the shop, then copy a backup file over "data/shop.db".
import path from 'node:path';
import { loadConfig } from './src/config.js';
import { openDatabase } from './src/database.js';
import { backUpDatabase } from './src/backup.js';

const config = loadConfig();
const database = openDatabase(config.databasePath);
const backupFolder = path.join(path.dirname(config.databasePath), 'backups');
const backupPath = backUpDatabase(database, backupFolder);
database.close();

console.log(`Backup saved: ${backupPath}`);

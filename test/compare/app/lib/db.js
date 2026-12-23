const Database = require('better-sqlite3');
const fs = require('fs');
const db = new Database('salon.db');
if (!db.prepare("select name from sqlite_master where name = 'users'").get()) db.exec(fs.readFileSync('schema.sql', 'utf8'));
module.exports = db;

// Opens the saved-data file (a SQLite database that comes built into Node)
// and makes sure all the tables exist. Used once, when the server starts.

import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const TABLES = `
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY,
    username      TEXT NOT NULL UNIQUE COLLATE NOCASE,
    display_name  TEXT NOT NULL,
    role          TEXT NOT NULL CHECK (role IN ('shop', 'rider')),
    password_hash TEXT NOT NULL,
    is_active     INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id),
    expires_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS deliveries (
    id                 INTEGER PRIMARY KEY,
    tracking_token     TEXT NOT NULL UNIQUE,
    request_id         TEXT NOT NULL UNIQUE,
    customer_name      TEXT NOT NULL,
    customer_phone     TEXT NOT NULL,
    address            TEXT NOT NULL,
    parcel_description TEXT NOT NULL,
    status             TEXT NOT NULL CHECK (status IN
                         ('new', 'assigned', 'picked_up', 'delivered', 'cancelled')),
    rider_id           INTEGER REFERENCES users(id),
    handover_code      TEXT NOT NULL CHECK (length(handover_code) = 4),
    wrong_code_count   INTEGER NOT NULL DEFAULT 0,
    locked_until       TEXT,
    created_at         TEXT NOT NULL,
    delivered_at       TEXT
  );

  CREATE TABLE IF NOT EXISTS delivery_events (
    id          INTEGER PRIMARY KEY,
    delivery_id INTEGER NOT NULL REFERENCES deliveries(id),
    status      TEXT NOT NULL,
    created_at  TEXT NOT NULL
  );
`;

export function openDatabase(databaseFile) {
  if (databaseFile !== ':memory:') {
    mkdirSync(dirname(databaseFile), { recursive: true });
  }
  const database = new DatabaseSync(databaseFile);
  database.exec('PRAGMA foreign_keys = ON');
  database.exec(TABLES);
  return database;
}

// Runs several database steps as one unit: all of them happen, or none.
export function inTransaction(database, steps) {
  database.exec('BEGIN');
  try {
    const result = steps();
    database.exec('COMMIT');
    return result;
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

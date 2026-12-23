// Opens the shop's database file and makes sure the tables exist.
// The database itself refuses bad data (negative stock, unknown status), as a second safety net.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { addDemoProductsIfEmpty } from './demoProducts.js';

const CREATE_TABLES_SQL = `
  CREATE TABLE IF NOT EXISTS products (
    id          INTEGER PRIMARY KEY,
    name        TEXT NOT NULL,
    category    TEXT NOT NULL,
    description TEXT NOT NULL,
    drawing     TEXT NOT NULL,
    mainColor   TEXT NOT NULL,
    price       INTEGER NOT NULL CHECK (price > 0),
    stock       INTEGER NOT NULL CHECK (stock >= 0)
  );

  CREATE TABLE IF NOT EXISTS orders (
    id            INTEGER PRIMARY KEY,
    code          TEXT NOT NULL UNIQUE,
    customerName  TEXT NOT NULL,
    customerPhone TEXT NOT NULL,
    addressLine   TEXT NOT NULL,
    city          TEXT NOT NULL,
    pincode       TEXT NOT NULL,
    note          TEXT NOT NULL DEFAULT '',
    itemsTotal    INTEGER NOT NULL,
    deliveryFee   INTEGER NOT NULL,
    grandTotal    INTEGER NOT NULL,
    status        TEXT NOT NULL
      CHECK (status IN ('placed', 'packed', 'shipped', 'delivered', 'cancelled')),
    createdAt     TEXT NOT NULL,
    updatedAt     TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id          INTEGER PRIMARY KEY,
    orderId     INTEGER NOT NULL REFERENCES orders(id),
    productId   INTEGER NOT NULL REFERENCES products(id),
    productName TEXT NOT NULL,
    unitPrice   INTEGER NOT NULL,
    quantity    INTEGER NOT NULL CHECK (quantity > 0)
  );
`;

export function openDatabase(databasePath) {
  const isMemoryDatabase = databasePath === ':memory:';
  if (!isMemoryDatabase) {
    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  }
  const database = new DatabaseSync(databasePath);
  database.exec('PRAGMA foreign_keys = ON');
  database.exec(CREATE_TABLES_SQL);
  addDemoProductsIfEmpty(database);
  return database;
}

// Runs several database steps as one: all of them happen, or none of them.
export function runAsOneStep(database, steps) {
  database.exec('BEGIN IMMEDIATE');
  try {
    const result = steps();
    database.exec('COMMIT');
    return result;
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

// Tests for the safety extras: order limits per phone, proxy addresses, backups and erasing customer data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { startShop, goodCustomer } from './helpers.js';
import { openDatabase } from '../src/database.js';
import { backUpDatabase } from '../src/backup.js';
import { eraseCustomerDetails } from '../src/eraseCustomer.js';

const oneStaplerOrder = { ...goodCustomer, items: [{ productId: 10, quantity: 1 }] };

test('one phone number cannot keep more than 3 orders waiting', async () => {
  const shop = await startShop();
  for (let orderNumber = 1; orderNumber <= 3; orderNumber++) {
    const result = await shop.call('POST', '/api/orders', oneStaplerOrder);
    assert.equal(result.status, 201);
  }
  const fourth = await shop.call('POST', '/api/orders', oneStaplerOrder);
  assert.equal(fourth.status, 429);
  const otherPhone = await shop.call('POST', '/api/orders', { ...oneStaplerOrder, customerPhone: '9123456780' });
  assert.equal(otherPhone.status, 201);
  const stock = (await shop.call('GET', '/api/products/10')).data.product.stock;
  assert.equal(stock, 70 - 4);
  await shop.close();
});

test('behind a trusted proxy, visitors are told apart by the address the proxy added', async () => {
  const shop = await startShop({ isBehindTrustedProxy: true });
  const wrongPassword = { password: 'nope' };
  for (let attempt = 0; attempt < 5; attempt++) {
    await shop.call('POST', '/api/owner/login', wrongPassword, { 'X-Forwarded-For': '1.1.1.1, 5.5.5.5' });
  }
  const sameVisitorFakedStart = { 'X-Forwarded-For': '9.9.9.9, 5.5.5.5' };
  const blocked = await shop.call('POST', '/api/owner/login', wrongPassword, sameVisitorFakedStart);
  assert.equal(blocked.status, 429, 'same real visitor (last address) stays blocked, even if the start is faked');
  const differentVisitor = { 'X-Forwarded-For': '7.7.7.7, 6.6.6.6' };
  const otherVisitor = await shop.call('POST', '/api/owner/login', wrongPassword, differentVisitor);
  assert.equal(otherVisitor.status, 401, 'a different visitor is not blocked');
  await shop.close();
});

test('without a proxy setting, a faked X-Forwarded-For header is ignored', async () => {
  const shop = await startShop();
  for (let attempt = 0; attempt < 5; attempt++) {
    await shop.call('POST', '/api/owner/login', { password: 'nope' }, { 'X-Forwarded-For': `10.0.0.${attempt}` });
  }
  const blocked = await shop.call('POST', '/api/owner/login', { password: 'nope' }, { 'X-Forwarded-For': '10.0.0.99' });
  assert.equal(blocked.status, 429);
  await shop.close();
});

test('a backup is a complete, readable copy of the database', () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'shop-backup-'));
  const database = openDatabase(path.join(folder, 'shop.db'));
  const backupPath = backUpDatabase(database, path.join(folder, 'backups'));
  database.close();
  const copy = new DatabaseSync(backupPath);
  const count = copy.prepare('SELECT COUNT(*) AS productCount FROM products').get().productCount;
  copy.close();
  assert.equal(count, 12);
  fs.rmSync(folder, { recursive: true, force: true });
});

test('erasing a customer clears finished orders only', async () => {
  const database = openDatabase(':memory:');
  const insertOrder = database.prepare(
    `INSERT INTO orders (code, customerName, customerPhone, addressLine, city, pincode, note,
       itemsTotal, deliveryFee, grandTotal, status, createdAt, updatedAt)
     VALUES (?, 'Asha', '9876543210', '12 Road', 'Town', '400001', 'ring twice', 100, 40, 140, ?, 'now', 'now')`
  );
  insertOrder.run('SS-DONE0001', 'delivered');
  insertOrder.run('SS-OPEN0001', 'placed');
  const result = eraseCustomerDetails(database, '+91 98765 43210');
  assert.deepEqual(result, { ordersErased: 1, ordersStillOpen: 1 });
  const done = database.prepare("SELECT * FROM orders WHERE code = 'SS-DONE0001'").get();
  assert.equal(done.customerName, 'Erased');
  assert.equal(done.addressLine, 'Erased');
  assert.equal(done.grandTotal, 140);
  const open = database.prepare("SELECT * FROM orders WHERE code = 'SS-OPEN0001'").get();
  assert.equal(open.customerName, 'Asha');
  database.close();
});

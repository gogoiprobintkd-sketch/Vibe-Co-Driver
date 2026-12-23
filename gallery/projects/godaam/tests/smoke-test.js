// Starts Godaam on a spare port with a temporary data file, then tries it the way people (and bad actors) would.
// Run with:  node tests/smoke-test.js      It prints PASS or FAIL for each check and never touches your real shop data.

// Pretend a hosting proxy is in front, so the test can act as several different computers.
process.env.TRUST_PROXY = '1';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert');
const crypto = require('node:crypto');
const { createApp } = require('../src/app');
const { makeExtraChecks } = require('./extra-checks');

// Made up fresh on every run, so no password is ever written in this file.
const makePassword = () => crypto.randomBytes(9).toString('hex');
const OWNER_PASSWORD = makePassword();
const STAFF_PASSWORD = makePassword();
const HELPER_PASSWORD = makePassword();
const CHANGED_PASSWORD = makePassword();
let baseUrl = '';
let passed = 0;

async function call(method, urlPath, body, cookie, extraHeaders = {}) {
  const headers = { ...extraHeaders };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie;
  const bodyText = body === undefined ? undefined : JSON.stringify(body);
  const response = await fetch(baseUrl + urlPath, { method, headers, body: bodyText });
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch (error) {
    json = null;
  }
  const setCookie = response.headers.get('set-cookie');
  const newCookie = setCookie ? setCookie.split(';')[0] : null;
  return { status: response.status, json, text, cookie: newCookie, headers: response.headers };
}

async function productsFor(cookie) {
  const result = await call('GET', '/api/products', undefined, cookie);
  return result.json.products;
}

async function signIn(username, password) {
  const result = await call('POST', '/api/login', { username, password });
  assert.strictEqual(result.status, 200, `sign in as ${username}`);
  return result.cookie;
}

async function check(name, testFunction) {
  try {
    await testFunction();
    passed += 1;
    console.log(`PASS  ${name}`);
  } catch (error) {
    console.log(`FAIL  ${name}\n      ${error.message}`);
    process.exitCode = 1;
  }
}

async function checkPagesAndPrivacy(owner, staff) {

  await check('the web page opens', async () => {
    const page = await call('GET', '/');
    assert.strictEqual(page.status, 200);
    assert.ok(page.text.includes('Godaam'));
  });

  await check('files outside the public folder cannot be read', async () => {
    const result = await call('GET', '/..%2fserver.js');
    assert.strictEqual(result.status, 404);
    const second = await call('GET', '/../src/config.js');
    assert.strictEqual(second.status, 404);
  });

  await check('data needs a sign in', async () => {
    assert.strictEqual((await call('GET', '/api/products')).status, 401);
    assert.strictEqual((await call('GET', '/api/today')).status, 401);
  });

  await check('owner sees buying prices', async () => {
    const result = await call('GET', '/api/products', undefined, owner);
    assert.ok(result.json.products.length >= 5);
    assert.ok(result.json.products.every((product) => typeof product.costPrice === 'number'));
  });

  await check('staff never see buying prices anywhere', async () => {
    for (const urlPath of ['/api/products', '/api/today', '/api/incoming', '/api/movements']) {
      const result = await call('GET', urlPath, undefined, staff);
      assert.strictEqual(result.status, 200, urlPath);
      assert.ok(!/costPrice|costPerUnit|stockValue/.test(result.text), `${urlPath} leaked a price`);
    }
  });

  await check('staff cannot do owner jobs', async () => {
    assert.strictEqual((await call('GET', '/api/users', undefined, staff)).status, 403);
    assert.strictEqual((await call('POST', '/api/suppliers', { name: 'X' }, staff)).status, 403);
    assert.strictEqual((await call('POST', '/api/products', { name: 'X' }, staff)).status, 403);
    const newLogin = { name: 'A', username: 'abc', password: 'abcdefgh' };
    assert.strictEqual((await call('POST', '/api/users', newLogin, staff)).status, 403);
  });

}

async function checkStockChanges(owner, staff) {
  const products = (await call('GET', '/api/products', undefined, owner)).json.products;
  const sugar = products.find((product) => product.name.startsWith('Sugar'));

  await check('staff can take stock out and in, and the number changes', async () => {
    const before = sugar.quantity;
    const takeOut = { productId: sugar.id, type: 'out', quantity: 2, note: 'Sold' };
    const bringIn = { productId: sugar.id, type: 'in', quantity: 5 };
    assert.strictEqual((await call('POST', '/api/movements', takeOut, staff)).status, 201);
    assert.strictEqual((await call('POST', '/api/movements', bringIn, staff)).status, 201);
    const after = (await productsFor(staff)).find((product) => product.id === sugar.id);
    assert.strictEqual(after.quantity, before + 3);
  });

  await check('staff cannot enter a buying price', async () => {
    const withPrice = { productId: sugar.id, type: 'in', quantity: 1, costPerUnit: 5 };
    const result = await call('POST', '/api/movements', withPrice, staff);
    assert.strictEqual(result.status, 403);
  });

  await check('you cannot take out more than you have, and nonsense is refused', async () => {
    const tooMany = await call('POST', '/api/movements', { productId: sugar.id, type: 'out', quantity: 99999 }, staff);
    assert.strictEqual(tooMany.status, 400);
    for (const quantity of [-5, 0, 1.5, 'abc', null, 1e9]) {
      const result = await call('POST', '/api/movements', { productId: sugar.id, type: 'in', quantity }, staff);
      assert.strictEqual(result.status, 400, `quantity ${quantity}`);
    }
    const badItem = await call('POST', '/api/movements', { productId: 'nope', type: 'in', quantity: 1 }, staff);
    assert.strictEqual(badItem.status, 404);
  });

  await check('today list tells the owner what to do', async () => {
    const result = await call('GET', '/api/today', undefined, owner);
    const kinds = result.json.actions.map((action) => action.kind);
    assert.ok(kinds.includes('delivery-late'), 'late delivery');
    assert.ok(kinds.includes('delivery-today'), 'delivery today');
    assert.ok(result.json.actions.every((action) => action.text.length > 10));
  });

  await check('receiving a delivery adds stock once only', async () => {
    const incoming = (await call('GET', '/api/incoming', undefined, staff)).json.onTheWay;
    const order = incoming[0];
    const productBefore = (await productsFor(staff)).find((item) => item.name === order.productName);
    assert.strictEqual((await call('POST', `/api/incoming/${order.id}/receive`, {}, staff)).status, 200);
    assert.strictEqual((await call('POST', `/api/incoming/${order.id}/receive`, {}, staff)).status, 400);
    const productAfter = (await productsFor(staff)).find((item) => item.name === order.productName);
    assert.strictEqual(productAfter.quantity, productBefore.quantity + order.quantity);
  });

}

async function checkOwnerJobs(owner, staff) {
  await check('owner can add an item, then a staff login that works and can be turned off', async () => {
    const supplierId = (await call('GET', '/api/suppliers', undefined, owner)).json.suppliers[0].id;
    const newItem = { name: 'Test item', unit: 'pieces', reorderLevel: 3, costPrice: 10, supplierId };
    const added = await call('POST', '/api/products', { ...newItem, quantity: 7 }, owner);
    assert.strictEqual(added.status, 201);
    const duplicate = await call('POST', '/api/products', { ...newItem, name: 'test ITEM' }, owner);
    assert.strictEqual(duplicate.status, 400);

    const helperLogin = { name: 'Helper', username: 'helper1', password: HELPER_PASSWORD };
    const made = await call('POST', '/api/users', helperLogin, owner);
    assert.strictEqual(made.status, 201);
    const helperCookie = await signIn('helper1', HELPER_PASSWORD);
    assert.strictEqual((await call('GET', '/api/products', undefined, helperCookie)).status, 200);
    await call('POST', `/api/users/${made.json.id}/active`, { active: false }, owner);
    assert.strictEqual((await call('GET', '/api/products', undefined, helperCookie)).status, 401);
    const triedAgain = await call('POST', '/api/login', helperLogin);
    assert.strictEqual(triedAgain.status, 401);
  });

}

async function checkSignIn(owner, staff) {
  await check('wrong passwords are slowed down after 5 tries', async () => {
    for (let attempt = 0; attempt < 5; attempt++) {
      const result = await call('POST', '/api/login', { username: 'locktest', password: 'wrong-wrong' });
      assert.strictEqual(result.status, 401);
    }
    const locked = await call('POST', '/api/login', { username: 'locktest', password: 'wrong-wrong' });
    assert.strictEqual(locked.status, 429);
  });

  await check('sign in answer does not say which part was wrong, and cookie is HttpOnly', async () => {
    const wrongName = await call('POST', '/api/login', { username: 'nobody-here', password: 'whatever12' });
    const wrongPassword = await call('POST', '/api/login', { username: 'owner', password: 'whatever12' });
    assert.strictEqual(wrongName.json.error, wrongPassword.json.error);
    const good = await call('POST', '/api/login', { username: 'owner', password: OWNER_PASSWORD });
    assert.ok(good.headers.get('set-cookie').includes('HttpOnly'));
    assert.ok(good.headers.get('set-cookie').includes('SameSite=Strict'));
  });

  await check('sign out really ends the session', async () => {
    const cookie = await signIn('staff', STAFF_PASSWORD);
    await call('POST', '/api/logout', undefined, cookie);
    assert.strictEqual((await call('GET', '/api/me', undefined, cookie)).status, 401);
  });

  await check('changing a password signs out other devices', async () => {
    const deviceOne = await signIn('staff', STAFF_PASSWORD);
    const deviceTwo = await signIn('staff', STAFF_PASSWORD);
    const passwords = { currentPassword: STAFF_PASSWORD, newPassword: CHANGED_PASSWORD };
    const change = await call('POST', '/api/change-password', passwords, deviceOne);
    assert.strictEqual(change.status, 200);
    assert.strictEqual((await call('GET', '/api/me', undefined, deviceOne)).status, 200);
    assert.strictEqual((await call('GET', '/api/me', undefined, deviceTwo)).status, 401);
  });

  await check('broken input gives a plain message, not a crash', async () => {
    const brokenRequest = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{not json' };
    const response = await fetch(`${baseUrl}/api/login`, brokenRequest);
    assert.strictEqual(response.status, 400);
    const huge = await call('POST', '/api/login', { username: 'a'.repeat(100000), password: 'x' });
    assert.ok([400, 413].includes(huge.status));
  });
}

async function runChecks() {
  const extra = makeExtraChecks({ call, check, productsFor, ownerPassword: OWNER_PASSWORD });
  const owner = await signIn('owner', OWNER_PASSWORD);
  const staff = await signIn('staff', STAFF_PASSWORD);
  await checkPagesAndPrivacy(owner, staff);
  await checkStockChanges(owner, staff);
  await checkOwnerJobs(owner, staff);
  await extra.checkCorrections(owner, staff);
  await extra.checkSmallerFixes(owner);
  await extra.checkBackupRestore();
  await checkSignIn(owner, staff);
}

async function main() {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'godaam-test-'));
  const server = createApp({
    dataFile: path.join(folder, 'data.json'), ownerPassword: OWNER_PASSWORD, staffPassword: STAFF_PASSWORD, quiet: true,
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    await runChecks();
  } finally {
    server.close();
    fs.rmSync(folder, { recursive: true, force: true });
  }
  console.log(`\n${passed} checks passed.${process.exitCode ? ' SOME FAILED.' : ' All good.'}`);
}

main();

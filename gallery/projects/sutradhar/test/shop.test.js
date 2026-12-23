// Starts the shop on a spare port with a throw-away in-memory database, then tries it like a customer and the owner.
// Run with:  node --test test/
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { readdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { startShop, goodCustomer, OWNER_PASSWORD } from './helpers.js';

let shop;
let baseUrl;

before(async () => {
  shop = await startShop();
  baseUrl = shop.baseUrl;
});

after(() => shop.close());

async function callApi(method, path, body, cookie) {
  const extraHeaders = cookie ? { Cookie: cookie } : {};
  return shop.call(method, path, body, extraHeaders);
}

test('home page and a product drawing load', async () => {
  const page = await fetch(baseUrl + '/');
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Sutradhar Stationery/);
  const drawing = await fetch(baseUrl + '/images/products/1.svg');
  assert.equal(drawing.status, 200);
  assert.match(await drawing.text(), /<svg/);
});

test('there are 12 products', async () => {
  const { data } = await callApi('GET', '/api/products');
  assert.equal(data.products.length, 12);
});

test('secret files cannot be reached', async () => {
  for (const path of ['/..%2f.env', '/%2e%2e/package.json', '/src/app.js', '/..%5csrc%5capp.js']) {
    const response = await fetch(baseUrl + path);
    assert.equal(response.status, 404, path);
  }
});

test('an order uses our price, not the browser price, and lowers stock', async () => {
  const before = (await callApi('GET', '/api/products/1')).data.product;
  const order = await callApi('POST', '/api/orders', {
    ...goodCustomer,
    items: [{ productId: 1, quantity: 2, price: 1 }],
  });
  assert.equal(order.status, 201);
  assert.equal(order.data.order.itemsTotal, before.price * 2);
  const after = (await callApi('GET', '/api/products/1')).data.product;
  assert.equal(after.stock, before.stock - 2);
});

test('bad orders are refused', async () => {
  const badItems = [
    [{ productId: 1, quantity: -1 }],
    [{ productId: 1, quantity: 0 }],
    [{ productId: 1, quantity: 1.5 }],
    [{ productId: 9999, quantity: 1 }],
    [],
  ];
  for (const items of badItems) {
    const result = await callApi('POST', '/api/orders', { ...goodCustomer, items });
    assert.equal(result.status, 400, JSON.stringify(items));
  }
  const badPhone = await callApi('POST', '/api/orders', {
    ...goodCustomer, customerPhone: '123', items: [{ productId: 1, quantity: 1 }],
  });
  assert.equal(badPhone.status, 400);
});

test('nobody can buy more than the stock, and out-of-stock items are refused', async () => {
  const tooMany = await callApi('POST', '/api/orders', { ...goodCustomer, items: [{ productId: 11, quantity: 5 }] });
  assert.equal(tooMany.status, 409);
  const outOfStock = await callApi('POST', '/api/orders', { ...goodCustomer, items: [{ productId: 12, quantity: 1 }] });
  assert.equal(outOfStock.status, 409);
  const stapler = (await callApi('GET', '/api/products/11')).data.product;
  assert.equal(stapler.stock, 3);
});

test('a failed order does not take stock from other items', async () => {
  const before = (await callApi('GET', '/api/products/2')).data.product.stock;
  const result = await callApi('POST', '/api/orders', {
    ...goodCustomer,
    items: [{ productId: 2, quantity: 1 }, { productId: 12, quantity: 1 }],
  });
  assert.equal(result.status, 409);
  const after = (await callApi('GET', '/api/products/2')).data.product.stock;
  assert.equal(after, before);
});

test('a customer needs the order code AND the phone number', async () => {
  const items = [{ productId: 3, quantity: 1 }];
  const order = (await callApi('POST', '/api/orders', { ...goodCustomer, items })).data.order;
  const rightDetails = { code: order.code.toLowerCase(), customerPhone: '+91 98765-43210' };
  const right = await callApi('POST', '/api/orders/find', rightDetails);
  assert.equal(right.status, 200);
  assert.equal(right.data.order.statusLabel, 'Order placed');
  const wrongPhone = await callApi('POST', '/api/orders/find', { code: order.code, customerPhone: '9123456780' });
  assert.equal(wrongPhone.status, 404);
});

test('owner pages refuse visitors', async () => {
  for (const [method, path] of [
    ['GET', '/api/owner/orders'],
    ['GET', '/api/owner/products'],
    ['PATCH', '/api/owner/orders/1/status'],
    ['PATCH', '/api/owner/products/1'],
  ]) {
    const body = method === 'GET' ? undefined : { status: 'packed', price: 1, stock: 1 };
    const result = await callApi(method, path, body);
    assert.equal(result.status, 401, path);
  }
});

test('wrong password is refused, and too many wrong tries are blocked', async () => {
  const wrong = await callApi('POST', '/api/owner/login', { password: 'nope' });
  assert.equal(wrong.status, 401);
  for (let attempt = 0; attempt < 5; attempt++) {
    await callApi('POST', '/api/owner/login', { password: 'nope' });
  }
  const blocked = await callApi('POST', '/api/owner/login', { password: OWNER_PASSWORD });
  assert.equal(blocked.status, 429);
});

test('the owner can see orders, move status, and cancelling returns stock', async () => {
  // The login limiter blocks this test machine for a while, so these checks use a fresh app.
  const freshShop = await startShop();
  const call = freshShop.call;
  const login = await call('POST', '/api/owner/login', { password: OWNER_PASSWORD });
  assert.match(login.headers.get('set-cookie'), /HttpOnly/);
  assert.match(login.headers.get('set-cookie'), /SameSite=Strict/);
  const cookie = { Cookie: login.headers.get('set-cookie').split(';')[0] };
  const orderItems = [{ productId: 5, quantity: 3 }];
  const order = (await call('POST', '/api/orders', { ...goodCustomer, items: orderItems })).data.order;
  const listed = await call('GET', '/api/owner/orders', null, cookie);
  assert.equal(listed.data.orders.length, 1);
  const skip = await call('PATCH', `/api/owner/orders/${order.id}/status`, { status: 'delivered' }, cookie);
  assert.equal(skip.status, 400);
  const packed = await call('PATCH', `/api/owner/orders/${order.id}/status`, { status: 'packed' }, cookie);
  assert.equal(packed.data.order.statusLabel, 'Packed');
  const stockBefore = (await call('GET', '/api/products/5')).data.product.stock;
  await call('PATCH', `/api/owner/orders/${order.id}/status`, { status: 'cancelled' }, cookie);
  const stockAfter = (await call('GET', '/api/products/5')).data.product.stock;
  assert.equal(stockAfter, stockBefore + 3);
  const cancelledAgain = await call('PATCH', `/api/owner/orders/${order.id}/status`, { status: 'cancelled' }, cookie);
  assert.equal(cancelledAgain.status, 400);
  const changed = await call('PATCH', '/api/owner/products/5', { price: 110, stock: 7 }, cookie);
  assert.equal(changed.data.product.price, 110);
  assert.equal(changed.data.product.stock, 7);
  const badChange = await call('PATCH', '/api/owner/products/5', { price: -5, stock: 7 }, cookie);
  assert.equal(badChange.status, 400);
  await freshShop.close();
});

test('every page script has valid syntax and imports only names that exist', () => {
  const scriptFolder = fileURLToPath(new URL('../public/js/', import.meta.url));
  const fileNames = readdirSync(scriptFolder).filter(name => name.endsWith('.js'));
  for (const fileName of fileNames) {
    execFileSync(process.execPath, ['--check', scriptFolder + fileName]);
    const source = readFileSync(scriptFolder + fileName, 'utf8');
    for (const match of source.matchAll(/import \{([^}]+)\} from '\.\/([^']+)'/g)) {
      const otherSource = readFileSync(scriptFolder + match[2], 'utf8');
      for (const importedName of match[1].split(',').map(name => name.trim())) {
        const isExported = new RegExp(`export (async )?(function|const) ${importedName}\\b`).test(otherSource);
        assert.ok(isExported, `${fileName} imports ${importedName} but ${match[2]} does not export it`);
      }
    }
  }
});

test('page scripts and styles are served with the right type', async () => {
  for (const [path, type] of [['/js/main.js', 'javascript'], ['/styles.css', 'css'], ['/logo.svg', 'svg']]) {
    const response = await fetch(baseUrl + path);
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('content-type'), new RegExp(type), path);
  }
});

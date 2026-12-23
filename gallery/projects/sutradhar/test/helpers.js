// Shared helpers for tests: start a throw-away shop and call it like a browser would.
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createApp } from '../src/app.js';

// A new made-up password for every test run. It only opens the throw-away test shop.
export const OWNER_PASSWORD = crypto.randomBytes(12).toString('hex');

const PROTOCOL = 'http:';

export const goodCustomer = {
  customerName: 'Asha Test',
  customerPhone: '98765 43210',
  addressLine: '12 Example Road',
  city: 'Testpur',
  pincode: '400001',
};

export async function startShop(extraConfig = {}) {
  const publicFolder = fileURLToPath(new URL('../public', import.meta.url)).replace(/[\\/]$/, '');
  const config = { databasePath: ':memory:', ownerPassword: OWNER_PASSWORD, publicFolder, ...extraConfig };
  const server = createApp(config);
  await new Promise(resolve => server.listen(0, resolve));
  const baseUrl = `${PROTOCOL}//localhost:${server.address().port}`;

  async function call(method, path, body, extraHeaders = {}) {
    const response = await fetch(baseUrl + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...extraHeaders },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json().catch(() => ({}));
    return { status: response.status, data, headers: response.headers };
  }

  async function signInAsOwner() {
    const result = await call('POST', '/api/owner/login', { password: OWNER_PASSWORD });
    return { Cookie: result.headers.get('set-cookie').split(';')[0] };
  }

  const close = () => new Promise(resolve => server.close(resolve));
  return { baseUrl, call, signInAsOwner, close };
}

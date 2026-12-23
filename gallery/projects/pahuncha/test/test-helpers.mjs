// Shared tools for the tests: start the server on a spare port with a throw-away database,
// send requests as a signed-in person, and print PASS or FAIL for each check.

import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const tempFolder = mkdtempSync(join(tmpdir(), 'pahuncha-test-'));
export let failedChecks = 0;
let baseUrl = '';

export function check(description, isTrue) {
  const label = isTrue ? 'PASS' : 'FAIL';
  console.log(`${label}  ${description}`);
  if (!isTrue) {
    failedChecks += 1;
  }
}

export function startServer() {
  return new Promise((resolve, reject) => {
    const settings = {
      PORT: '0',
      DATABASE_FILE: join(tempFolder, 'test.db'),
      DEMO_DATA: 'on',
      TRUST_PROXY: 'on',
    };
    const child = spawn(process.execPath, ['server.js'], { env: { ...process.env, ...settings } });
    child.stdout.on('data', (text) => {
      const match = /Open it: (http:\/\/localhost:\d+)/.exec(text.toString());
      if (match) {
        baseUrl = match[1];
        resolve(child);
      }
    });
    child.stderr.on('data', (text) => console.error(text.toString()));
    child.on('error', reject);
  });
}

export function stopServer(server) {
  return new Promise((resolve) => {
    server.on('exit', resolve);
    server.kill();
  });
}

export function removeTempFolder() {
  // On Windows the database file stays locked for a moment, so retry a few times.
  rmSync(tempFolder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

// Sends a request. The sign-in cookie is kept in "person.cookie".
// "extraHeaders" lets a test pretend to come from another address.
export async function send(person, method, path, body, extraHeaders = {}) {
  const headers = { ...extraHeaders };
  if (person && person.cookie) {
    headers.Cookie = person.cookie;
  }
  if (method === 'POST') {
    headers['Content-Type'] = 'application/json';
  }
  const requestBody = method === 'POST' ? JSON.stringify(body || {}) : undefined;
  const response = await fetch(baseUrl + path, { method, headers, body: requestBody });
  const setCookie = response.headers.get('set-cookie');
  if (person && setCookie) {
    person.cookie = setCookie.split(';')[0];
  }
  const text = await response.text();
  return { status: response.status, json: parseJson(text), text, headers: response.headers };
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// The server writes its made-up passwords to practice-logins.txt next to the test database.
export function readPracticePassword(username) {
  const text = readFileSync(join(tempFolder, 'practice-logins.txt'), 'utf8');
  const line = text.split('\n').find((candidate) => candidate.includes(`name "${username}"`));
  return /password "([^"]+)"/.exec(line)[1];
}

export async function signIn(username, password = readPracticePassword(username)) {
  const person = { cookie: '' };
  const answer = await send(person, 'POST', '/api/login', { username, password });
  check(`${username} can sign in`, answer.status === 200);
  return person;
}

export function makeParcel(requestId, extraDetails = {}) {
  return {
    requestId,
    customerName: 'Test Customer',
    customerPhone: '+1 555-0100-77',
    address: '1 Test Road <b>bold</b>',
    parcelDescription: 'A test parcel',
    ...extraDetails,
  };
}

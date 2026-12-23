// Starts the website on a spare port with a throw-away data folder, tries it like a visitor
// and like the owner, and prints PASS or FAIL for each check. Run it with: node test.mjs

import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const PORT = 4789;
const BASE = 'http://127.0.0.1:' + PORT;
const ownerPassword = randomBytes(8).toString('hex'); // made fresh for each test run
const dataFolder = mkdtempSync(path.join(tmpdir(), 'nahor-test-'));
const CHAI_NAMES = ['Morning Gold', 'River Mist', 'Ember Spice', 'Dusk Bloom'];

let failedCount = 0;
function check(description, isTrue) {
  console.log((isTrue ? 'PASS  ' : 'FAIL  ') + description);
  if (!isTrue) {
    failedCount += 1;
  }
}

async function postJson(url, data, cookie) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) {
    headers.Cookie = cookie;
  }
  return fetch(BASE + url, { method: 'POST', headers, body: JSON.stringify(data) });
}

async function getOwnerRequests(cookie) {
  const answer = await fetch(BASE + '/api/owner/requests', { headers: { Cookie: cookie } });
  return answer.status === 200 ? (await answer.json()).requests : null;
}

async function waitForServer() {
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      await fetch(BASE + '/');
      return;
    } catch (error) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }
  throw new Error('The server did not start.');
}

async function checkPublicPages() {
  const home = await fetch(BASE + '/');
  const homeText = await home.text();
  check('Home page opens', home.status === 200);
  check('Home page shows the brand', homeText.includes('nahor'));
  check('Home page shows all 4 chai', CHAI_NAMES.every(chaiName => homeText.includes(chaiName)));
  check('Style file opens', (await fetch(BASE + '/look.css')).status === 200);
  check('Script file opens', (await fetch(BASE + '/home.js')).status === 200);
  check('Unknown page gives a friendly 404', (await fetch(BASE + '/nothing-here')).status === 404);
  check('Server code cannot be read (..%2F)', (await fetch(BASE + '/..%2Fserver.js')).status === 404);
  check('Server code cannot be read (%2e%2e)', (await fetch(BASE + '/%2e%2e/server.js')).status === 404);
  check('Owner list is locked without login', (await fetch(BASE + '/api/owner/requests')).status === 401);
}

async function checkTastingForm() {
  const goodRequest = await postJson('/api/tasting', { name: '  Test   Person ', phone: '+91 98765-43210' });
  check('Good tasting request is accepted', goodRequest.status === 200);
  check('Empty name is refused', (await postJson('/api/tasting', { name: '', phone: '9876543210' })).status === 400);
  check('Short phone is refused', (await postJson('/api/tasting', { name: 'Test', phone: '123' })).status === 400);
  check('Nonsense body is refused', (await postJson('/api/tasting', 'just text')).status === 400);
  const robotForm = { name: 'Robot Name', phone: '9876543210', website: 'spam.example' };
  const robotAnswer = await postJson('/api/tasting', robotForm);
  check('Robot trap is silently ignored', robotAnswer.status === 200);
}

async function checkOwnerSide() {
  const goodLogin = await postJson('/api/owner/login', { password: ownerPassword });
  const setCookie = goodLogin.headers.get('set-cookie') || '';
  const cookie = setCookie.split(';')[0];
  check('Owner can sign in', goodLogin.status === 200 && cookie.includes('='));
  check('Cookie is HttpOnly', setCookie.includes('HttpOnly'));

  const requests = await getOwnerRequests(cookie);
  const names = requests.map(request => request.name);
  check('Owner sees the 3 practice requests', requests.filter(request => request.isPractice).length === 3);
  check('Owner sees the new request, cleaned', names.includes('Test Person'));
  check('Robot request was not saved', !names.includes('Robot Name'));
  check('Phone number was cleaned', requests.some(request => request.phone === '+919876543210'));

  const newRequest = requests.find(request => request.name === 'Test Person');
  await postJson('/api/owner/called', { id: newRequest.id, isCalled: true }, cookie);
  const afterMark = await getOwnerRequests(cookie);
  const markedRequest = afterMark.find(request => request.id === newRequest.id);
  check('Owner can mark a request as called', markedRequest.isCalled === true);

  await postJson('/api/tasting', { name: 'Test Person', phone: '+91 98765-43210' });
  const afterTwice = await getOwnerRequests(cookie);
  const sameNameCount = afterTwice.filter(request => request.name === 'Test Person').length;
  check('Sending the same request twice saves it once', sameNameCount === 1);

  await postJson('/api/owner/logout', {}, cookie);
  check('Old cookie stops working after sign out', (await getOwnerRequests(cookie)) === null);
}

// A power cut can leave a broken file. The website must keep working.
async function checkDamagedFile() {
  writeFileSync(path.join(dataFolder, 'requests.json'), '{ this is not valid json');
  const answer = await postJson('/api/tasting', { name: 'After Damage', phone: '9123456780' });
  check('Website still takes requests when the data file is damaged', answer.status === 200);
  const login = await postJson('/api/owner/login', { password: ownerPassword });
  const cookie = (login.headers.get('set-cookie') || '').split(';')[0];
  const requests = await getOwnerRequests(cookie);
  check('The new request is saved after the damage', requests.some(request => request.name === 'After Damage'));
  const keptFiles = readdirSync(dataFolder).filter(fileName => fileName.includes('damaged'));
  check('The damaged file was kept for inspection', keptFiles.length === 1);
}

// Runs last, because it blocks this computer for a while.
async function checkLimits() {
  const wrongStatuses = [];
  for (let attempt = 0; attempt < 6; attempt++) {
    const answer = await postJson('/api/owner/login', { password: 'wrong' + attempt });
    wrongStatuses.push(answer.status);
  }
  check('Wrong passwords are refused', wrongStatuses[0] === 401);
  check('Too many wrong passwords get blocked', wrongStatuses[5] === 429);

  const tastingStatuses = [];
  for (let attempt = 0; attempt < 6; attempt++) {
    const answer = await postJson('/api/tasting', { name: 'Spam Test', phone: '9876543210' });
    tastingStatuses.push(answer.status);
  }
  check('Too many tasting requests get blocked', tastingStatuses.includes(429));
}

const serverProcess = spawn(process.execPath, ['server.js'], {
  cwd: import.meta.dirname, // The folder of this project, wherever the test is started from.
  env: { ...process.env, PORT: String(PORT), OWNER_PASSWORD: ownerPassword, NAHOR_DATA_FOLDER: dataFolder },
  stdio: 'ignore',
});

try {
  await waitForServer();
  await checkPublicPages();
  await checkTastingForm();
  await checkOwnerSide();
  await checkDamagedFile();
  await checkLimits();
} catch (error) {
  console.log('FAIL  ' + error.message);
  failedCount += 1;
} finally {
  serverProcess.kill();
  rmSync(dataFolder, { recursive: true, force: true });
}

console.log(failedCount === 0 ? '\nAll checks passed.' : '\n' + failedCount + ' check(s) failed.');
process.exit(failedCount === 0 ? 0 : 1);

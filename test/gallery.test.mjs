// Attacks all gallery apps, tries the normal way through each one, and checks that their code is readable.
//
//   node test/gallery.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createApp as createKesh, nextDays } from '../gallery/apps/kesh/app.js';
import { createApp as createRekha } from '../gallery/apps/rekha/app.js';
import { PROJECTS } from '../gallery/projects-info.js';
import { options as rekhaOptions, payInPractice } from '../gallery/apps/rekha/practice.js';
import { judge } from '../co-driver/brake.mjs';
import { splitEvenly, whoPaysWhom } from '../gallery/apps/hisaab/money.js';

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const APPS = ['dabba', 'kesh', 'rekha', 'hisaab'];
let checks = 0;
let failures = 0;

await runAllAttacks();
await testBookingAndCancelling();
await testCodeGetsOld();
await testPayingOpensLessons();
testDebtsAlwaysComeOutEven();
testProjectsAreComplete();
testFrontPageIsTrue();
testCodeIsReadable();
console.log(failures === 0 ? `All ${checks} passed` : `${failures} of ${checks} failed`);
process.exitCode = failures === 0 ? 0 : 1;

async function runAllAttacks() {
  for (const name of APPS) {
    const { attacks } = await import(`../gallery/apps/${name}/attacks.js`);
    const files = readFolder(`gallery/apps/${name}`) + readFolder('gallery/shared');
    for (const attack of attacks) {
      const { isStopped } = await attack.run();
      expect(isStopped, `${name} stops: ${attack.name}`);
      expect(files.includes(`function ${attack.look}(`), `${name} has the function ${attack.look}`);
    }
  }
}

async function testBookingAndCancelling() {
  const { app, signIn } = openSalon();
  const session = await signIn('9876543210');
  const day = nextDays(Date.now())[1];
  const body = { serviceId: 'spa', day, start: 600 };
  const { body: booking } = await app.handle({ method: 'POST', path: '/bookings', body, session });
  const list = await app.handle({ method: 'GET', path: '/bookings', session });
  expect(list.body.bookings.length === 1, 'kesh shows your own booking');
  await app.handle({ method: 'POST', path: `/bookings/${booking.id}/cancel`, session });
  const again = await app.handle({ method: 'POST', path: '/bookings', body, session });
  expect(again.status === 200, 'kesh frees the time after cancelling');
  const past = { serviceId: 'spa', day: '2020-01-01', start: 600 };
  const answer = await app.handle({ method: 'POST', path: '/bookings', body: past, session });
  expect(answer.status === 400, 'kesh refuses a day in the past');
}

async function testCodeGetsOld() {
  let time = Date.now();
  let text = '';
  const app = createKesh({ now: () => time, sendMessage: (phone, message) => { text = message; } });
  await app.handle({ method: 'POST', path: '/code', body: { phone: '9876543210' } });
  time += 11 * 60_000;
  const body = { phone: '9876543210', code: text.slice(0, 6) };
  const answer = await app.handle({ method: 'POST', path: '/sign-in', body });
  expect(answer.status === 401, 'kesh refuses a code after 10 minutes');
}

async function testPayingOpensLessons() {
  const app = createRekha(rekhaOptions);
  const person = { name: 'Meera', email: 'meera@example.com', password: 'three random words' };
  const { session } = await app.handle({ method: 'POST', path: '/join', body: person });
  const ask = async (method, path, body) => (await app.handle({ method, path, body, session })).body;
  await payInPractice(ask, await ask('POST', '/payments'));
  const lesson = await ask('GET', '/lessons/elephant');
  expect(lesson.steps?.length > 0, 'rekha opens paid lessons after paying');
  const signIn = await app.handle({ method: 'POST', path: '/sign-in', body: person });
  expect(signIn.status === 200, 'rekha lets a member sign in again');
}

// Tries 200 made-up trips. After all payments, everybody must be even.
function testDebtsAlwaysComeOutEven() {
  const people = ['a', 'b', 'c', 'd', 'e'].map(id => ({ id }));
  let isAlwaysEven = true;
  for (let trip = 1; trip <= 200; trip++) {
    const spends = [1, 2, 3, 4].map(number => {
      const amountInPaise = trip * 7919 * number + number;
      const sharers = people.slice(0, 1 + ((trip + number) % people.length)).map(person => person.id);
      const paidBy = people[(trip * number) % people.length].id;
      return { amountInPaise, paidBy, shares: splitEvenly(amountInPaise, sharers) };
    });
    const paidBack = whoPaysWhom(people, spends).map(({ from, to, amountInPaise }) => {
      return { amountInPaise, paidBy: from, shares: [{ personId: to, amountInPaise }] };
    });
    if (whoPaysWhom(people, [...spends, ...paidBack]).length > 0) isAlwaysEven = false;
  }
  expect(isAlwaysEven, 'hisaab leaves everybody even in 200 trips');
}

// The front page shows answers of the brake and pictures. They must be the real ones.
function testFrontPageIsTrue() {
  const page = fs.readFileSync(path.join(repo, 'gallery', 'front', 'front.js'), 'utf8');
  const examples = [...page.matchAll(/command: '([^']+)',\s+stop: (?:'([^']+)'|null)/g)];
  expect(examples.length === 4, 'the front page has 4 brake examples');
  for (const [, command, reason] of examples) {
    expect(judge('Bash', { command }, repo) === (reason ?? null), `the front page tells the truth about ${command}`);
  }
  for (const [, picture] of page.matchAll(/picture: '([^']+)'/g)) {
    const file = path.join(repo, 'gallery', 'projects', 'pictures', `${picture}.webp`);
    expect(fs.existsSync(file), `the front page has the picture ${picture}`);
  }
}

// Our own code must pass our own rule.
function testCodeIsReadable() {
  const checker = path.join(repo, 'co-driver', 'check.mjs');
  const readableKinds = ['short-names', 'crowded-line', 'puzzle', 'long-function', 'long-file', 'no-introduction'];
  for (const folder of ['.', 'co-driver']) {
    const run = spawnSync(process.execPath, [checker, path.join(repo, folder), '--json'], { encoding: 'utf8' });
    const notes = JSON.parse(run.stdout).found.filter(problem => {
      const isOurs = !/^test\/(compare|sample-apps)/.test(problem.file); // That code is bad on purpose.
      return isOurs && (readableKinds.includes(problem.id) || problem.level === 'red');
    });
    const list = notes.map(note => `${note.file}:${note.line} ${note.id}`).join(', ');
    expect(notes.length === 0, `our own code is readable ${list}`);
  }
}

// Every file, function and picture that the gallery names must exist, and each project must pass its own tests.
function testProjectsAreComplete() {
  for (const project of PROJECTS) {
    const folder = path.join(repo, 'gallery', 'projects', project.id);
    const files = new Map(project.files.map(file => [file, fs.readFileSync(path.join(folder, file), 'utf8')]));
    const allCode = [...files.values()].join('\n');
    for (const { look, file } of [...project.story, ...project.attacks]) {
      const code = file ? files.get(file) : allCode;
      expect(code?.includes(`function ${look}(`), `${project.id} has the function ${look}`);
    }
    for (const picture of project.pictures) {
      const isThere = fs.existsSync(path.join(repo, 'gallery', 'projects', 'pictures', picture.file + '.webp'));
      expect(isThere, `${project.id} has the picture ${picture.file}`);
    }
    const words = project.testCommand.split(' ').slice(1);
    const run = spawnSync(process.execPath, words, { cwd: repo, encoding: 'utf8' });
    if (run.status !== 0) console.log(run.stdout.slice(-3000), run.stderr.slice(-1000));
    expect(run.status === 0, `${project.id} passes its own tests`);
  }
}

function openSalon() {
  const messages = new Map();
  const app = createKesh({ sendMessage: (phone, text) => messages.set(phone, text) });
  async function signIn(phone) {
    await app.handle({ method: 'POST', path: '/code', body: { phone } });
    const code = messages.get(phone).slice(0, 6);
    return (await app.handle({ method: 'POST', path: '/sign-in', body: { phone, code } })).session;
  }
  return { app, signIn };
}

function readFolder(name) {
  const folder = path.join(repo, name);
  const files = fs.readdirSync(folder).filter(file => file.endsWith('.js'));
  return files.map(file => fs.readFileSync(path.join(folder, file), 'utf8')).join('\n');
}

function expect(isTrue, message) {
  checks += 1;
  if (isTrue) return;
  failures += 1;
  console.log('FAIL  ' + message);
}

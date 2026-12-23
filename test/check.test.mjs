// Makes one app full of mistakes and one careful app, then looks at what the checker says about them.
//
//   node test/check.test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { BROKEN_APP, CAREFUL_APP, FAKE_KEY } from './sample-apps.mjs';

const CHECKER = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'co-driver', 'check.mjs');
const MISTAKES_IN_BROKEN_APP = [
  'env-not-ignored', 'public-secret', 'secret-in-code', 'open-db-rule', 'table-without-rules',
  'sql-joined-text', 'price-from-browser', 'weak-code', 'code-leaked', 'no-send-limit',
  'webhook-not-verified', 'token-in-localstorage', 'raw-html', 'token-in-plain-storage',
  'weak-password-hash', 'card-details', 'zoom-blocked', 'picture-without-text', 'leftover',
  'google-key', 'ai-key-in-browser', 'runs-text-as-code', 'guessable-login-key',
  'debug-on', 'open-cors', 'unprotected-traffic',
  'short-names', 'crowded-line', 'puzzle', 'long-function', 'long-file', 'no-introduction',
];
let failures = 0;

testBrokenApp();
testCarefulApp();
testSavedVersions();
testFromInnerFolder();
console.log(failures === 0 ? '\nAll passed' : `\n${failures} failed`);
process.exitCode = failures === 0 ? 0 : 1;

function testBrokenApp() {
  inNewFolder(BROKEN_APP, folder => {
    const answer = runChecker(folder);
    const found = answer.found.map(problem => problem.id);
    for (const mistake of MISTAKES_IN_BROKEN_APP) expect(found.includes(mistake), 'finds ' + mistake);
    expect(!JSON.stringify(answer).includes(FAKE_KEY), 'never prints the key itself');
    const pythonFile = answer.found.filter(problem => problem.file === 'search.py').map(problem => problem.id);
    expect(pythonFile.includes('sql-joined-text'), 'finds joined text in Python too');
  });
}

function testCarefulApp() {
  inNewFolder(CAREFUL_APP, folder => {
    const alarms = runChecker(folder).found.map(problem => `${problem.id} in ${problem.file}`);
    expect(alarms.length === 0, `no false alarms in the careful app ${alarms.join(', ')}`);
  });
}

function testSavedVersions() {
  inNewFolder(BROKEN_APP, folder => {
    execFileSync('git', ['-C', folder, 'add', '-A'], { stdio: 'ignore' });
    const author = ['-c', 'user.name=Test', '-c', 'user.email=test@example.com'];
    execFileSync('git', ['-C', folder, ...author, 'commit', '-qm', 'First version']);
    fs.appendFileSync(path.join(folder, 'lib/pay.js'), '\n');

    const found = runChecker(folder).found.map(problem => problem.id);
    expect(found.includes('env-in-git'), 'finds env-in-git');
    const filesRead = runChecker(folder, '--changed').files;
    expect(filesRead === 1, `--changed reads only the changed file, it read ${filesRead}`);
  });
}

// "Looked at 0 files: 0 serious" would make a dangerous app look safe.
function testFromInnerFolder() {
  inNewFolder({ ...BROKEN_APP, 'co-driver/note.md': 'installed', 'empty/readme.txt': 'no code' }, folder => {
    const inside = path.join(folder, 'empty');
    const answer = spawnSync(process.execPath, [CHECKER], { cwd: inside, encoding: 'utf8' });
    expect(/\d\d serious/.test(answer.stdout), 'checks the whole project from a folder inside it');
    const nothing = spawnSync(process.execPath, [CHECKER, inside], { encoding: 'utf8' });
    expect(nothing.status === 1 && nothing.stderr.includes('Nothing was checked'), 'says so when nothing was checked');
  });
}

function inNewFolder(files, test) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'co-driver-'));
  try {
    for (const [name, text] of Object.entries(files)) {
      const file = path.join(folder, name);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, text);
    }
    execFileSync('git', ['-C', folder, 'init', '-q']);
    test(folder);
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
}

function runChecker(folder, ...options) {
  const run = spawnSync(process.execPath, [CHECKER, folder, '--json', ...options], { encoding: 'utf8' });
  return JSON.parse(run.stdout);
}

function expect(isTrue, message) {
  console.log((isTrue ? 'ok    ' : 'FAIL  ') + message);
  if (!isTrue) failures += 1;
}

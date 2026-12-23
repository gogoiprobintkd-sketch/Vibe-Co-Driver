// Copies the co-driver files into a project and remembers what it copied.
// So an update never silently throws away a file that the person has changed.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { listFiles, readJson, shortPath, writeJson } from './files.mjs';

const LIST_NAME = 'installed.json';
const OWN_COPIES = 'my-changed-files';
const NEVER_COPIED = /^(pictures|my-changed-files)\/|^installed\.json$/;

// Gives the names of the changed files that were put aside.
export function installFiles(from, to, version) {
  const newFiles = findFiles(from);
  const { files: before = {} } = readJson(path.join(to, LIST_NAME));
  const putAside = [];

  for (const name of new Set([...Object.keys(before), ...newFiles])) {
    const current = path.join(to, name);
    if (!fs.existsSync(current)) continue;
    const isNew = newFiles.includes(name);
    const isSame = isNew && fingerprint(current) === fingerprint(path.join(from, name));
    const wasChanged = fingerprint(current) !== before[name];
    if (!isSame && wasChanged) {
      keepCopy(to, name);
      putAside.push(name);
    }
    if (!isNew) fs.rmSync(current); // This version does not have the file any more.
  }

  const installed = {};
  for (const name of newFiles) {
    const target = path.join(to, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(from, name), target);
    installed[name] = fingerprint(target);
  }
  writeJson(path.join(to, LIST_NAME), { version, files: installed });
  return putAside;
}

function findFiles(folder) {
  return listFiles(folder).map(file => shortPath(folder, file)).filter(name => !NEVER_COPIED.test(name));
}

function keepCopy(folder, name) {
  const copy = path.join(folder, OWN_COPIES, name);
  fs.mkdirSync(path.dirname(copy), { recursive: true });
  fs.copyFileSync(path.join(folder, name), copy);
}

// Two files with the same content have the same fingerprint. Line endings do not matter,
// because Git on Windows changes them.
function fingerprint(file) {
  const content = fs.readFileSync(file, 'latin1').replace(/\r\n/g, '\n');
  return crypto.createHash('sha256').update(content, 'latin1').digest('hex').slice(0, 16);
}

// Finds and reads the files of a project. Skips folders that a tool made, such as node_modules.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const FOLDERS_TO_SKIP = new Set([
  'node_modules', '.git', '.next', 'dist', 'build', 'out', 'coverage', 'vendor',
  '.venv', 'venv', 'co-driver', '.vercel', '.netlify', '.turbo', '.expo',
]);

// People and AI tools often stand in a folder deeper inside, so we walk up to the project itself.
export function findProjectFolder(start = process.cwd()) {
  let folder = start;
  while (true) {
    const isProject = ['co-driver', '.git'].some(name => fs.existsSync(path.join(folder, name)));
    if (isProject) return folder;
    const parent = path.dirname(folder);
    if (parent === folder) return start;
    folder = parent;
  }
}

// Returns the full path of every file in the folder and in the folders inside it.
export function listFiles(folder) {
  const files = [];
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    if (FOLDERS_TO_SKIP.has(entry.name) || entry.isSymbolicLink()) continue;
    const fullPath = path.join(folder, entry.name);
    if (entry.isDirectory()) files.push(...listFiles(fullPath));
    else files.push(fullPath);
  }
  return files;
}

// "C:\app\lib\pay.js" inside "C:\app" becomes "lib/pay.js", on every computer.
export function shortPath(root, file) {
  return path.relative(root, file).split(path.sep).join('/');
}

export function readText(file) {
  return fs.readFileSync(file, 'utf8');
}

// Reads a settings file. Gives an empty object if the file does not exist yet.
export function readJson(file) {
  if (!fs.existsSync(file)) return {};
  return JSON.parse(readText(file));
}

export function writeJson(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(content, null, 2) + '\n');
}

// Runs one Git command in the project. Gives null when Git says no or is not there.
export function git(root, ...words) {
  try {
    const quietly = { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] };
    return execFileSync('git', ['-C', root, ...words], quietly);
  } catch {
    return null;
  }
}

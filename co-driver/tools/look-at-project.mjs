// Looks at the files of a project and says what kind of project it is: size, large files, server, hosting.
import fs from 'node:fs';
import path from 'node:path';
import { listFiles, readJson, readText, shortPath } from './files.mjs';

const LARGE_FILE = 1_000_000;
const BIGGEST_CODE_FILE = 300_000;

// If a project has this file, it is already set up for this host.
const HOSTING_FILES = {
  'vercel.json': 'Vercel',
  'netlify.toml': 'Netlify',
  'wrangler.toml': 'Cloudflare',
  'wrangler.jsonc': 'Cloudflare',
  'wrangler.json': 'Cloudflare',
  'firebase.json': 'Firebase',
  'render.yaml': 'Render',
  'railway.json': 'Railway',
  'railway.toml': 'Railway',
};

export function lookAtProject(root) {
  const files = listFiles(root);
  const names = new Set(files.flatMap(file => shortPath(root, file).split('/')));
  const packages = findPackages(root);
  const code = readAllCode(files);
  const uses = pattern => packages.some(name => pattern.test(name));
  const hasFile = name => names.has(name);
  const usesServerPackage = uses(/^(express|fastify|koa|@nestjs\/core|socket\.io|ws)$/);

  return {
    uses,
    hasFile,
    fileCount: files.length,
    totalSize: files.reduce((sum, file) => sum + fs.statSync(file).size, 0),
    largeFiles: findLargeFiles(root, files),
    isMobileApp: uses(/^(expo|react-native)$/) || hasFile('pubspec.yaml') || hasFile('AndroidManifest.xml'),
    usesWebFramework: uses(/^(next|nuxt|astro|@sveltejs\/kit|@remix-run\/.*)$/),
    hasOwnServer: usesServerPackage || startsServer(code) || hasFile('manage.py'),
    savesInFiles: uses(/sqlite/) || /sqlite3|(writeFile|appendFile)(Sync)?\(/.test(code),
    hosting: findHosting(root, hasFile),
  };
}

function findPackages(root) {
  try {
    const { dependencies, devDependencies } = readJson(path.join(root, 'package.json'));
    return Object.keys({ ...dependencies, ...devDependencies });
  } catch {
    return []; // A broken package.json should not stop the advice.
  }
}

function readAllCode(files) {
  const codeFiles = files.filter(file => {
    return /\.(m?[jt]sx?|cjs|py|php)$/.test(file) && fs.statSync(file).size < BIGGEST_CODE_FILE;
  });
  return codeFiles.map(readText).join('\n');
}

function startsServer(code) {
  return /createServer\(|\.listen\(\s*(process|port|\d)|from flask|import flask|fastapi|uvicorn/i.test(code);
}

function findLargeFiles(root, files) {
  return files
    .map(file => ({ name: shortPath(root, file), size: fs.statSync(file).size }))
    .filter(file => file.size > LARGE_FILE)
    .sort((first, second) => second.size - first.size);
}

function findHosting(root, hasFile) {
  const settingsFile = Object.keys(HOSTING_FILES).find(hasFile);
  if (settingsFile) return HOSTING_FILES[settingsFile];
  return fs.existsSync(path.join(root, '.vercel')) ? 'Vercel' : null;
}

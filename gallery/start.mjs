#!/usr/bin/env node
// Starts one of the gallery apps with a real server, on your own computer.
//
//   node gallery/start.mjs          the gallery page
//   node gallery/start.mjs dabba    one small app: dabba, kesh, rekha or hisaab
//   node gallery/start.mjs nahor    one full project: nahor, sutradhar, pahuncha or godaam
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT ?? 4000);
const LARGEST_REQUEST = 10_000; // Letters. Nobody needs to send more to these apps.
const APPS = ['dabba', 'kesh', 'rekha', 'hisaab'];
const PROJECTS = ['nahor', 'sutradhar', 'pahuncha', 'godaam'];
const FILE_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
};
const PROTECTION = {
  'Content-Security-Policy': [
    'default-src \'self\'',
    'img-src \'self\' data:', // The face on the front page is kept inside a script.
    'style-src \'self\' \'unsafe-inline\'',
    'frame-ancestors \'self\'',
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer', // Private links must not travel to other websites.
};

const galleryFolder = path.dirname(fileURLToPath(import.meta.url));
const looksFolder = path.join(galleryFolder, '..', 'co-driver', 'looks');
const appName = process.argv[2];
const isProject = PROJECTS.includes(appName);
const app = appName && !isProject ? await loadApp(appName) : null;

if (isProject) startProject(appName);
else startGallery(appName ? `/apps/${appName}/` : '/');

function startGallery(firstPage) {
  http.createServer(answer).listen(PORT, '127.0.0.1', () => {
    console.log(`Open http://localhost:${PORT}${firstPage}`);
    console.log('To stop, press Ctrl and C.');
  });
}

// A full project has its own server. It prints its address and its practice logins, or where they are saved.
function startProject(name) {
  const folder = path.join(galleryFolder, 'projects', name);
  const settings = { ...process.env, PORT: String(PORT) };
  spawn(process.execPath, ['server.js'], { cwd: folder, env: settings, stdio: 'inherit' });
}

async function loadApp(name) {
  if (!APPS.includes(name)) {
    console.error('Choose one of: ' + [...PROJECTS, ...APPS].join(', '));
    process.exit(1);
  }
  const { createApp } = await import(`./apps/${name}/app.js`);
  const { options } = await import(`./apps/${name}/practice.js`);
  return createApp(options);
}

async function answer(request, response) {
  try {
    const { pathname } = new URL(request.url, 'http://localhost');
    if (pathname.startsWith('/api/') && app) await answerQuestion(request, response, pathname.slice('/api'.length));
    else sendFile(response, pathname);
  } catch (problem) {
    console.error(problem); // The details stay here. The visitor sees only a short message.
    sendJson(response, 500, { error: 'Something went wrong on our side. Please try again.' });
  }
}

async function answerQuestion(request, response, questionPath) {
  const body = await readBody(request);
  if (body === null) return sendJson(response, 400, { error: 'We could not read this request.' });
  const session = readSession(request);
  const result = await app.handle({ method: request.method, path: questionPath, body, session });
  if (result.session !== undefined) response.setHeader('Set-Cookie', makeCookie(result.session));
  sendJson(response, result.status, result.body);
}

async function readBody(request) {
  let text = '';
  for await (const piece of request) {
    text += piece;
    if (text.length > LARGEST_REQUEST) return null;
  }
  try {
    const body = JSON.parse(text || '{}');
    return typeof body === 'object' ? body : null;
  } catch {
    return null;
  }
}

function readSession(request) {
  const cookie = request.headers.cookie ?? '';
  return cookie.match(/(?:^|;\s*)session=([a-f0-9]+)/)?.[1] ?? null;
}

// HttpOnly: scripts in the page cannot read it. SameSite: other websites cannot use it.
// On a live website add "Secure", so that it only travels over https.
function makeCookie(session) {
  const life = session ? 60 * 60 * 24 * 30 : 0;
  return `session=${session ?? ''}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${life}`;
}

function sendJson(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...PROTECTION });
  response.end(JSON.stringify(body));
}

function sendFile(response, pathname) {
  const wanted = decodeURIComponent(pathname.endsWith('/') ? pathname + 'index.html' : pathname);
  const isLook = wanted.startsWith('/co-driver/looks/'); // The front page links to the live looks.
  const folder = isLook ? looksFolder : galleryFolder;
  const file = path.join(folder, isLook ? wanted.slice('/co-driver/looks'.length) : wanted);
  const isInside = file.startsWith(folder + path.sep); // "../../secret.txt" must not work.
  const type = FILE_TYPES[path.extname(file)];
  if (!isInside || !type || !fs.existsSync(file)) {
    return sendJson(response, 404, { error: 'This page does not exist.' });
  }
  response.writeHead(200, { 'Content-Type': type, ...PROTECTION });
  response.end(fs.readFileSync(file));
}

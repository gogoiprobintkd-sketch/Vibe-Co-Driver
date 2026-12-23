// Sends the pages, styles and pictures from the "public" folder.
// Only files inside "public" can ever be sent, nothing else on the computer.

import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLIC_FOLDER = resolve(fileURLToPath(new URL('../public', import.meta.url)));

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

// Friendly addresses that open a page file.
function pickFileName(pathname) {
  if (pathname === '/') {
    return 'index.html';
  }
  if (pathname === '/shop') {
    return 'shop.html';
  }
  if (pathname === '/rider') {
    return 'rider.html';
  }
  // A customer's tracking link looks like /t/abc123
  if (/^\/t\/[A-Za-z0-9_-]{10,100}$/.test(pathname)) {
    return 'track.html';
  }
  return pathname.slice(1);
}

// Returns true if a file was sent, false if there is no such file.
export async function sendStaticFile(response, pathname) {
  let decodedName;
  try {
    decodedName = decodeURIComponent(pickFileName(pathname));
  } catch {
    return false;
  }
  const fullPath = resolve(PUBLIC_FOLDER, decodedName);
  const isInsidePublicFolder = fullPath.startsWith(PUBLIC_FOLDER + sep);
  const contentType = CONTENT_TYPES[extname(fullPath)];
  if (!isInsidePublicFolder || !contentType) {
    return false;
  }
  try {
    const fileContents = await readFile(fullPath);
    response.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-cache' });
    response.end(fileContents);
    return true;
  } catch {
    return false;
  }
}

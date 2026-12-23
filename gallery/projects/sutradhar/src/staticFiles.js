// Sends the web page files (HTML, CSS, JavaScript) from the "public" folder.
// It refuses any address that tries to climb out of that folder (like "/../.env").
import fs from 'node:fs';
import path from 'node:path';

const FILE_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

export function sendStaticFile(publicFolder, urlPath, response) {
  const requestedPath = urlPath === '/' ? '/index.html' : urlPath;
  const fullPath = path.resolve(publicFolder, '.' + decodeSafely(requestedPath));
  const isInsidePublicFolder = fullPath.startsWith(publicFolder + path.sep);
  const fileType = FILE_TYPES[path.extname(fullPath)];
  const isFile = isInsidePublicFolder && fileType && fs.existsSync(fullPath) && fs.statSync(fullPath).isFile();
  if (!isFile) {
    return false;
  }
  response.writeHead(200, { 'Content-Type': fileType, 'Cache-Control': 'no-cache' });
  fs.createReadStream(fullPath).pipe(response);
  return true;
}

function decodeSafely(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return '/not-found';
  }
}

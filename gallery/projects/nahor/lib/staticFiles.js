// Sends the website's own files (pages, styles, scripts) from the "public" folder.

const fs = require('fs');
const path = require('path');

const PUBLIC_FOLDER = path.join(__dirname, '..', 'public');

const FILE_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

function pageNameForUrl(urlPath) {
  if (urlPath === '/') {
    return '/index.html';
  }
  if (urlPath === '/owner') {
    return '/owner.html';
  }
  return urlPath;
}

// Returns true when a file was sent.
function sendStaticFile(urlPath, response, statusCode = 200) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pageNameForUrl(urlPath));
  } catch (error) {
    return false;
  }
  const fullPath = path.normalize(path.join(PUBLIC_FOLDER, decodedPath));
  // Never leave the public folder, even if someone types "../".
  if (!fullPath.startsWith(PUBLIC_FOLDER + path.sep)) {
    return false;
  }
  const fileType = FILE_TYPES[path.extname(fullPath)];
  if (!fileType || !fs.existsSync(fullPath)) {
    return false;
  }
  response.writeHead(statusCode, { 'Content-Type': fileType, 'Cache-Control': 'no-cache' });
  response.end(fs.readFileSync(fullPath));
  return true;
}

module.exports = { sendStaticFile };

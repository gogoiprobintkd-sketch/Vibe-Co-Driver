// Small tools for talking over HTTP: read what the browser sent, send an answer, serve the web page files.

const fs = require('node:fs');
const path = require('node:path');
const { MAX_BODY_BYTES, PUBLIC_FOLDER, COOKIE_SECURE, SESSION_HOURS, TRUST_PROXY } = require('./config');
const { HttpError } = require('./validate');

const SESSION_COOKIE_NAME = 'godaam_session';

const FILE_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8',
};

// These headers tell the browser to only run our own scripts and never show the page inside another site.
const SAFETY_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store',
};

function sendJson(res, status, payload, extraHeaders = {}) {
  const text = JSON.stringify(payload);
  res.writeHead(status, {
    ...SAFETY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    ...extraHeaders,
  });
  res.end(text);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const pieces = [];
    let totalBytes = 0;
    req.on('data', (piece) => {
      totalBytes += piece.length;
      if (totalBytes > MAX_BODY_BYTES) {
        // Keep reading (and throwing away) the rest, so the browser can still receive our answer.
        pieces.length = 0;
        reject(new HttpError(413, 'That message is too big.'));
        return;
      }
      pieces.push(piece);
    });
    req.on('end', () => {
      if (totalBytes === 0) {
        resolve({});
        return;
      }
      try {
        const body = JSON.parse(Buffer.concat(pieces).toString('utf8'));
        const isPlainObject = body !== null && typeof body === 'object' && !Array.isArray(body);
        if (!isPlainObject) {
          throw new Error('not an object');
        }
        resolve(body);
      } catch (error) {
        reject(new HttpError(400, 'The message was not understood.'));
      }
    });
    req.on('error', reject);
  });
}

// Who is asking. Behind a hosting proxy every request comes from the proxy,
// so we read the visitor's address that the proxy passes on.
function callerAddress(req) {
  const passedOn = req.headers['x-forwarded-for'];
  if (TRUST_PROXY && typeof passedOn === 'string' && passedOn.trim() !== '') {
    return passedOn.split(',')[0].trim();
  }
  return req.socket.remoteAddress;
}

function readCookie(req, cookieName) {
  const cookieLine = req.headers.cookie || '';
  for (const part of cookieLine.split(';')) {
    const [name, ...valueParts] = part.trim().split('=');
    if (name === cookieName) {
      return valueParts.join('=');
    }
  }
  return null;
}

// HttpOnly: page scripts cannot read it. SameSite=Strict: other sites cannot make the browser send it.
function sessionCookieText(token) {
  const maxAgeSeconds = SESSION_HOURS * 60 * 60;
  const secureFlag = COOKIE_SECURE ? '; Secure' : '';
  return `${SESSION_COOKIE_NAME}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAgeSeconds}${secureFlag}`;
}

function clearedCookieText() {
  return `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`;
}

// Sends one file from the "public" folder. Anything outside that folder is refused.
function sendPublicFile(res, urlPath) {
  const requestedPath = urlPath === '/' ? '/index.html' : urlPath;
  const filePath = path.join(PUBLIC_FOLDER, path.normalize(requestedPath));
  const isInsidePublicFolder = filePath.startsWith(PUBLIC_FOLDER + path.sep);
  const isFile = isInsidePublicFolder && fs.existsSync(filePath) && fs.statSync(filePath).isFile();
  if (!isFile) {
    res.writeHead(404, { ...SAFETY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Page not found.');
    return;
  }
  const fileType = FILE_TYPES[path.extname(filePath)] || 'application/octet-stream';
  res.writeHead(200, { ...SAFETY_HEADERS, 'Content-Type': fileType });
  res.end(fs.readFileSync(filePath));
}

module.exports = {
  SESSION_COOKIE_NAME,
  sendJson,
  readJsonBody,
  readCookie,
  callerAddress,
  sessionCookieText,
  clearedCookieText,
  sendPublicFile,
};

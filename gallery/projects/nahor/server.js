// The Nahor website server. Start it with: node server.js
// It shows the public pages, takes tasting requests, and shows them to the owner after login.
// It uses only what comes with Node.js, so nothing needs to be installed.

const http = require('http');
const { loadSettings } = require('./lib/settings');
const { sendStaticFile } = require('./lib/staticFiles');
const { checkTastingRequest } = require('./lib/validation');
const { createRateLimiter } = require('./lib/rateLimiter');
const requestStore = require('./lib/requestStore');
const ownerSession = require('./lib/ownerSession');

// Node needs a full address to read the path part of "/api/tasting". The name is never used.
const PLACEHOLDER_ADDRESS = 'http://nahor.invalid';
const MAX_BODY_BYTES = 2000;
const MAX_REQUESTS_PER_HOUR = 5;
const ONE_HOUR = 60 * 60 * 1000;

const settings = loadSettings();
const tastingLimiter = createRateLimiter(MAX_REQUESTS_PER_HOUR, ONE_HOUR);

const SAFETY_HEADERS = {
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

function sendJson(response, statusCode, data, extraHeaders) {
  const headers = { 'Content-Type': 'application/json; charset=utf-8', ...extraHeaders };
  response.writeHead(statusCode, headers);
  response.end(JSON.stringify(data));
}

// Reads the JSON the browser sent. Gives up if it is too big or not JSON.
function readJsonBody(request) {
  return new Promise(resolve => {
    let bodyText = '';
    request.on('data', piece => {
      bodyText += piece;
      if (bodyText.length > MAX_BODY_BYTES) {
        request.destroy();
        resolve(null);
      }
    });
    request.on('end', () => {
      try {
        resolve(JSON.parse(bodyText));
      } catch (error) {
        resolve(null);
      }
    });
    request.on('error', () => resolve(null));
  });
}

// Who is visiting? Behind a hosting proxy, the real visitor is the LAST address the proxy added.
function findVisitorAddress(request) {
  const forwardedList = request.headers['x-forwarded-for'];
  if (settings.trustProxy && forwardedList) {
    const addresses = forwardedList.split(',');
    return addresses[addresses.length - 1].trim();
  }
  return request.socket.remoteAddress;
}

async function handleTastingRequest(request, response) {
  const visitorKey = findVisitorAddress(request);
  if (tastingLimiter.isBlocked(visitorKey)) {
    return sendJson(response, 429, { error: 'Too many requests. Please try again later.' });
  }
  const body = await readJsonBody(request);
  if (!body || typeof body !== 'object') {
    return sendJson(response, 400, { error: 'Something went wrong. Please try again.' });
  }
  // Real people never see the hidden "website" box. Robots fill it, so we quietly ignore them.
  if (body.website) {
    return sendJson(response, 200, { ok: true });
  }
  const checked = checkTastingRequest(body);
  if (checked.error) {
    return sendJson(response, 400, { error: checked.error });
  }
  tastingLimiter.recordTry(visitorKey);
  const wasSaved = requestStore.addRequest(checked.name, checked.phone);
  if (!wasSaved) {
    return sendJson(response, 503, { error: 'We cannot take more requests right now.' });
  }
  sendJson(response, 200, { ok: true });
}

async function handleOwnerLogin(request, response) {
  const body = await readJsonBody(request);
  const typedPassword = body && typeof body.password === 'string' ? body.password : '';
  const visitorKey = findVisitorAddress(request);
  const result = ownerSession.signIn(request, visitorKey, typedPassword, settings.ownerPassword);
  if (result.ok) {
    return sendJson(response, 200, { ok: true }, { 'Set-Cookie': result.cookie });
  }
  if (result.tooManyTries) {
    return sendJson(response, 429, { error: 'Too many wrong tries. Please wait 15 minutes.' });
  }
  sendJson(response, 401, { error: 'That password is not correct.' });
}

async function handleMarkCalled(request, response) {
  const body = await readJsonBody(request);
  const isValid = body && typeof body.id === 'string' && typeof body.isCalled === 'boolean';
  if (!isValid || !requestStore.setCalled(body.id, body.isCalled)) {
    return sendJson(response, 400, { error: 'Could not update this request.' });
  }
  sendJson(response, 200, { ok: true });
}

// Everything under /api/owner needs the owner to be signed in.
async function handleOwnerApi(request, response, urlPath) {
  if (request.method === 'POST' && urlPath === '/api/owner/login') {
    return handleOwnerLogin(request, response);
  }
  if (!ownerSession.isOwnerSignedIn(request)) {
    return sendJson(response, 401, { error: 'Please sign in.' });
  }
  if (request.method === 'GET' && urlPath === '/api/owner/requests') {
    return sendJson(response, 200, { requests: requestStore.listRequestsNewestFirst() });
  }
  if (request.method === 'POST' && urlPath === '/api/owner/called') {
    return handleMarkCalled(request, response);
  }
  if (request.method === 'POST' && urlPath === '/api/owner/logout') {
    return sendJson(response, 200, { ok: true }, { 'Set-Cookie': ownerSession.signOut(request) });
  }
  sendJson(response, 404, { error: 'Not found.' });
}

async function handleApi(request, response, urlPath) {
  if (request.method === 'POST' && urlPath === '/api/tasting') {
    return handleTastingRequest(request, response);
  }
  if (urlPath.startsWith('/api/owner/')) {
    return handleOwnerApi(request, response, urlPath);
  }
  sendJson(response, 404, { error: 'Not found.' });
}

function sendNotFoundPage(response) {
  sendStaticFile('/not-found.html', response, 404);
}

const server = http.createServer(async (request, response) => {
  for (const [headerName, headerValue] of Object.entries(SAFETY_HEADERS)) {
    response.setHeader(headerName, headerValue);
  }
  const urlPath = new URL(request.url, PLACEHOLDER_ADDRESS).pathname;
  try {
    if (urlPath.startsWith('/api/')) {
      return await handleApi(request, response, urlPath);
    }
    if (request.method === 'GET' && sendStaticFile(urlPath, response)) {
      return;
    }
    sendNotFoundPage(response);
  } catch (error) {
    console.error('Problem while answering', urlPath, error.message);
    if (!response.headersSent) {
      sendJson(response, 500, { error: 'Something went wrong on our side.' });
    }
  }
});

server.listen(settings.port, () => {
  console.log('Nahor is running: http://localhost:' + settings.port);
  console.log('Owner page:       http://localhost:' + settings.port + '/owner');
});

module.exports = server;

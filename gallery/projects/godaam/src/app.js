// Builds the Godaam web server: finds which job a request is for, checks who is asking,
// checks that their role is allowed to do it, runs the job, and sends the answer.

const http = require('node:http');
const path = require('node:path');
const config = require('./config');
const { openStore } = require('./store');
const { makeFirstData } = require('./first-data');
const { HttpError } = require('./validate');
const { hidePricesFromStaff } = require('./privacy');
const sessions = require('./sessions');
const {
  SESSION_COOKIE_NAME, sendJson, readJsonBody, readCookie, sendPublicFile,
} = require('./http-helpers');

const ALL_ROUTES = [
  ...require('./routes-account'),
  ...require('./routes-stock'),
  ...require('./routes-incoming'),
  ...require('./routes-team'),
];

// "/api/products/:id" becomes a pattern that also remembers what stood in place of :id.
function patternForPath(routePath) {
  const pattern = routePath.replace(/:(\w+)/g, '([^/]+)');
  return new RegExp(`^${pattern}$`);
}

function readPathPart(encodedText) {
  try {
    return decodeURIComponent(encodedText);
  } catch (error) {
    throw new HttpError(400, 'That address is not valid.');
  }
}

function findRoute(method, urlPath) {
  for (const route of ALL_ROUTES) {
    const match = route.method === method ? urlPath.match(patternForPath(route.path)) : null;
    if (match) {
      const parameterNames = [...route.path.matchAll(/:(\w+)/g)].map((found) => found[1]);
      const params = {};
      parameterNames.forEach((name, index) => {
        params[name] = readPathPart(match[index + 1]);
      });
      return { route, params };
    }
  }
  return null;
}

function findSignedInUser(request, data) {
  const token = readCookie(request, SESSION_COOKIE_NAME);
  const session = token ? sessions.findSession(token) : null;
  const user = session ? data.users.find((candidate) => candidate.id === session.userId) : null;
  if (!user || !user.active) {
    return { user: null, token: null };
  }
  return { user, token };
}

// The browser must say it is sending JSON. A web form on another site cannot do that, which blocks forged requests.
function assertJsonRequest(request) {
  const isChange = request.method !== 'GET';
  const contentType = request.headers['content-type'] || '';
  const hasBody = Number(request.headers['content-length'] || 0) > 0;
  if (isChange && hasBody && !contentType.startsWith('application/json')) {
    throw new HttpError(415, 'Please send JSON.');
  }
}

async function handleApiRequest(request, response, urlPath, store) {
  const found = findRoute(request.method, urlPath);
  if (!found) {
    throw new HttpError(404, 'That action does not exist.');
  }
  const { user, token } = findSignedInUser(request, store.data);
  const isPublic = found.route.roles === 'public';
  if (!isPublic && !user) {
    throw new HttpError(401, 'Please sign in.');
  }
  if (!isPublic && !found.route.roles.includes(user.role)) {
    throw new HttpError(403, 'You are not allowed to do that.');
  }
  assertJsonRequest(request);

  const context = {
    request,
    data: store.data,
    save: store.save,
    user,
    sessionToken: token,
    params: found.params,
    body: request.method === 'GET' ? {} : await readJsonBody(request),
    reply: (status, payload, headers) => sendJson(response, status, hidePricesFromStaff(user, payload), headers),
  };
  found.route.handler(context);
}

function createApp(options = {}) {
  const dataFile = options.dataFile || config.DATA_FILE;
  const store = openStore(dataFile, () => makeFirstData({
    ownerPassword: options.ownerPassword || process.env.OWNER_PASSWORD,
    staffPassword: options.staffPassword || process.env.STAFF_PASSWORD,
    startEmpty: options.startEmpty ?? config.START_EMPTY,
    firstPasswordsFile: options.quiet ? null : path.join(path.dirname(dataFile), 'first-passwords.txt'),
  }));

  return http.createServer(async (request, response) => {
    try {
      const urlPath = new URL(request.url, 'http://localhost').pathname;
      if (urlPath.startsWith('/api/')) {
        await handleApiRequest(request, response, urlPath, store);
      } else if (request.method === 'GET') {
        sendPublicFile(response, urlPath);
      } else {
        throw new HttpError(405, 'Not allowed.');
      }
    } catch (error) {
      answerWithError(response, error);
    }
  });
}

function answerWithError(response, error) {
  if (response.headersSent) {
    response.end();
    return;
  }
  if (error instanceof HttpError) {
    sendJson(response, error.status, { error: error.message });
    return;
  }
  console.error('Unexpected problem:', error);
  sendJson(response, 500, { error: 'Something went wrong on our side. Please try again.' });
}

module.exports = { createApp };

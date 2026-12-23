// Takes each web request, finds the matching address in the route lists,
// checks who is asking, runs the handler, and sends back the answer.
// Every error becomes a short, safe message; details stay in the server log.

import { HttpError, readJsonBody, sendJson, getClientAddress } from './http-helpers.js';
import { findSignedInUser } from './sessions.js';

function findRoute(routes, method, pathname) {
  for (const route of routes) {
    const match = route.pattern.exec(pathname);
    if (route.method === method && match) {
      return { route, params: match.slice(1) };
    }
  }
  return null;
}

// "who" says who may use a route: anyone, any signed-in person, or one role.
function checkWhoMayUse(route, user) {
  if (route.who === 'anyone') {
    return;
  }
  if (!user) {
    throw new HttpError(401, 'Please sign in.');
  }
  if (route.who !== 'signedIn' && route.who !== user.role) {
    throw new HttpError(403, 'You are not allowed to do that.');
  }
}

export function createRouter({ database, routes, settings, reportProblem }) {
  return async function handleApiRequest(request, response, pathname) {
    try {
      const found = findRoute(routes, request.method, pathname);
      if (!found) {
        throw new HttpError(404, 'Not found.');
      }
      const user = findSignedInUser(database, request);
      checkWhoMayUse(found.route, user);
      const body = request.method === 'POST' ? await readJsonBody(request) : {};
      const answer = await found.route.handler({
        request,
        user,
        body,
        params: found.params,
        clientAddress: getClientAddress(request, settings.trustProxy),
        isHttps: request.headers['x-forwarded-proto'] === 'https',
      });
      sendJson(response, answer.status, answer.body, answer.headers);
    } catch (error) {
      sendError(response, error, reportProblem);
    }
  };
}

function sendError(response, error, reportProblem) {
  if (error instanceof HttpError) {
    sendJson(response, error.status, { error: error.message });
    return;
  }
  reportProblem('Unexpected problem', error);
  sendJson(response, 500, { error: 'Something went wrong. Please try again.' });
}

// Builds the shop's web server: picks the right route for each request and handles errors.
import http from 'node:http';
import { openDatabase } from './database.js';
import { createOwnerAuth } from './ownerAuth.js';
import { createShopRoutes } from './shopRoutes.js';
import { createOwnerRoutes } from './ownerRoutes.js';
import { sendStaticFile } from './staticFiles.js';
import { HttpError, sendJson, setBehindTrustedProxy } from './httpHelpers.js';

// "Content-Security-Policy" tells the browser to run only our own scripts. It blocks injected ones.
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "img-src 'self'",
  "style-src 'self'",
  "script-src 'self'",
  "frame-ancestors 'none'",
  "form-action 'self'",
].join('; ');

const SECURITY_HEADERS = {
  'Content-Security-Policy': CONTENT_SECURITY_POLICY,
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'X-Frame-Options': 'DENY',
};

// Turns "/api/products/:id" into something that can be matched, and fills in params.id.
function matchRoute(route, method, pathname) {
  if (route.method !== method) {
    return null;
  }
  const patternParts = route.pattern.split('/');
  const pathParts = pathname.split('/');
  if (patternParts.length !== pathParts.length) {
    return null;
  }
  const params = {};
  for (let position = 0; position < patternParts.length; position++) {
    const patternPart = patternParts[position];
    const pathPart = pathParts[position];
    if (patternPart === ':id.svg' && pathPart.endsWith('.svg')) {
      params.id = pathPart.slice(0, -'.svg'.length);
    } else if (patternPart === ':id') {
      params.id = pathPart;
    } else if (patternPart !== pathPart) {
      return null;
    }
  }
  return params;
}

function findRoute(routes, method, pathname) {
  for (const route of routes) {
    const params = matchRoute(route, method, pathname);
    if (params) {
      return { route, params };
    }
  }
  return null;
}

function showError(response, error) {
  if (error instanceof HttpError) {
    sendJson(response, error.statusCode, { error: error.message });
    return;
  }
  console.error('Unexpected problem:', error);
  sendJson(response, 500, { error: 'Something went wrong on our side. Please try again.' });
}

export function createApp(config) {
  setBehindTrustedProxy(Boolean(config.isBehindTrustedProxy));
  const database = openDatabase(config.databasePath);
  const useSecureCookies = process.env.NODE_ENV === 'production';
  const ownerAuth = createOwnerAuth(config.ownerPassword, useSecureCookies);
  const routes = [...createShopRoutes(database), ...createOwnerRoutes(database, ownerAuth)];

  async function handleRequest(request, response) {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      response.setHeader(name, value);
    }
    try {
      // The address without anything after "?", like "/api/products".
      const pathname = request.url.split('?')[0];
      const found = findRoute(routes, request.method, pathname);
      if (found) {
        if (found.route.ownerOnly) {
          ownerAuth.requireOwner(request);
        }
        await found.route.handler({ request, response, params: found.params });
        return;
      }
      const isPageRequest = request.method === 'GET' || request.method === 'HEAD';
      if (isPageRequest && !pathname.startsWith('/api/') && sendStaticFile(config.publicFolder, pathname, response)) {
        return;
      }
      throw new HttpError(404, 'We could not find that page.');
    } catch (error) {
      showError(response, error);
    }
  }

  const server = http.createServer(handleRequest);
  server.on('close', () => database.close());
  return server;
}

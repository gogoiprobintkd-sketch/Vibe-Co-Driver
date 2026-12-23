// Small helpers for talking over the web: sending JSON, reading what the browser sent,
// reading cookies, safety headers, and an error type that carries a status number.

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const MAX_BODY_BYTES = 10 * 1024;

export function sendJson(response, status, body, extraHeaders = {}) {
  const text = JSON.stringify(body);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  response.end(text);
}

// Reads the JSON the browser sent. Refuses anything big or not JSON.
export async function readJsonBody(request) {
  const contentType = request.headers['content-type'] || '';
  if (!contentType.startsWith('application/json')) {
    throw new HttpError(415, 'Please send JSON.');
  }
  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of request) {
    totalBytes += chunk.length;
    if (totalBytes > MAX_BODY_BYTES) {
      throw new HttpError(413, 'That request is too big.');
    }
    chunks.push(chunk);
  }
  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('not an object');
    }
    return parsed;
  } catch {
    throw new HttpError(400, 'That request could not be read.');
  }
}

// "a=1; b=2" becomes { a: "1", b: "2" }
export function parseCookies(request) {
  const cookies = {};
  const header = request.headers.cookie || '';
  for (const piece of header.split(';')) {
    const separatorIndex = piece.indexOf('=');
    if (separatorIndex > 0) {
      const name = piece.slice(0, separatorIndex).trim();
      cookies[name] = piece.slice(separatorIndex + 1).trim();
    }
  }
  return cookies;
}

// These headers tell the browser to refuse anything the app did not ask for.
export function applySecurityHeaders(response) {
  response.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  );
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('X-Frame-Options', 'DENY');
  // The tracking link is a secret, so never pass it on to other sites.
  response.setHeader('Referrer-Policy', 'no-referrer');
}

// Who is calling. Behind a hosting proxy every visitor looks like the proxy itself,
// so when TRUST_PROXY is on we use the address the proxy wrote in X-Forwarded-For.
// The proxy adds the real visitor LAST, so that is the only entry we can believe.
export function getClientAddress(request, trustProxy) {
  const proxyHeader = request.headers['x-forwarded-for'];
  if (trustProxy && typeof proxyHeader === 'string') {
    const addresses = proxyHeader.split(',');
    return addresses[addresses.length - 1].trim();
  }
  return request.socket.remoteAddress || 'unknown';
}

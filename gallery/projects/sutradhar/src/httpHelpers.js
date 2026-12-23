// Small tools for talking over HTTP: send JSON, read a JSON body, read cookies, raise errors.
import { LARGEST_REQUEST_BODY_IN_BYTES } from './shopSettings.js';

// An error whose message is safe to show to the visitor.
export class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

// Turns the "7" in an address like /api/products/7 into a number, or answers "not found".
export function idFromAddressOrFail(text) {
  const number = Number(text);
  if (!Number.isInteger(number) || number < 1) {
    throw new HttpError(404, 'We could not find that.');
  }
  return number;
}

export function sendJson(response, statusCode, data, extraHeaders = {}) {
  const text = JSON.stringify(data);
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  response.end(text);
}

// Reads the request body as JSON. Refuses bodies that are too big or not JSON.
export async function readJsonBody(request) {
  const contentType = request.headers['content-type'] || '';
  if (!contentType.startsWith('application/json')) {
    throw new HttpError(415, 'Please send JSON.');
  }
  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of request) {
    totalBytes += chunk.length;
    if (totalBytes > LARGEST_REQUEST_BODY_IN_BYTES) {
      throw new HttpError(413, 'That request is too large.');
    }
    chunks.push(chunk);
  }
  return parseJsonObject(Buffer.concat(chunks).toString('utf8'));
}

function parseJsonObject(text) {
  let parsedValue;
  try {
    parsedValue = JSON.parse(text);
  } catch {
    throw new HttpError(400, 'That request could not be read.');
  }
  const isPlainObject = parsedValue !== null && typeof parsedValue === 'object' && !Array.isArray(parsedValue);
  if (!isPlainObject) {
    throw new HttpError(400, 'That request could not be read.');
  }
  return parsedValue;
}

// Turns the "Cookie" header ("a=1; b=2") into an object.
export function readCookies(request) {
  const cookies = {};
  const header = request.headers.cookie || '';
  for (const part of header.split(';')) {
    const equalsSignPosition = part.indexOf('=');
    if (equalsSignPosition < 1) {
      continue;
    }
    const name = part.slice(0, equalsSignPosition).trim();
    cookies[name] = part.slice(equalsSignPosition + 1).trim();
  }
  return cookies;
}

let isBehindTrustedProxy = false;

// Turn this on only when a hosting service sits in front of the shop and forwards visitors to it.
export function setBehindTrustedProxy(isBehind) {
  isBehindTrustedProxy = isBehind;
}

// Used by the limits ("10 orders an hour"). Normally it is the real network address.
// Behind a trusted proxy every visitor would look the same, so we read the address the proxy
// added at the END of "X-Forwarded-For". A visitor can fake the start of that list, but not the end.
export function getVisitorAddress(request) {
  const forwardedList = request.headers['x-forwarded-for'];
  if (isBehindTrustedProxy && forwardedList) {
    const addresses = String(forwardedList).split(',');
    return addresses[addresses.length - 1].trim();
  }
  return request.socket.remoteAddress || 'unknown';
}

// Small tools that all four apps use for their rules: refusing, limiting, and making secret codes.
// Works in the browser and on a server, because both have the same "crypto".

const LETTERS_FOR_CODES = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Without I, O, 0 and 1. They look alike.

// Throw this to say no. The person sees the message.
export class Refusal extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Turns a list such as { 'GET /menu': showMenu } into one function that answers every request.
export function createHandler(routes) {
  return async function handle({ method, path, body, session = null }) {
    for (const [route, action] of Object.entries(routes)) {
      const partsOfPath = matchRoute(route, `${method} ${path}`);
      if (!partsOfPath) continue;
      try {
        const answer = await action({ ...partsOfPath, body: body ?? {}, session });
        return { status: 200, ...answer };
      } catch (problem) {
        if (problem instanceof Refusal) return { status: problem.status, body: { error: problem.message } };
        throw problem;
      }
    }
    return { status: 404, body: { error: 'This page does not exist.' } };
  };
}

// "GET /orders/:id" fits "GET /orders/abc" and gives { id: 'abc' }.
function matchRoute(route, request) {
  const expected = route.split('/');
  const actual = request.split('/');
  if (expected.length !== actual.length) return null;
  const values = {};
  for (let index = 0; index < expected.length; index++) {
    if (expected[index].startsWith(':')) values[expected[index].slice(1)] = decodeURIComponent(actual[index]);
    else if (expected[index] !== actual[index]) return null;
  }
  return values;
}

// Never trust what arrives. It may be missing, very long, or not text at all.
export function readText(value, { name, longest }) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (text === '') throw new Refusal(400, `Please fill in: ${name}.`);
  if (text.length > longest) throw new Refusal(400, `${name} is too long. Use ${longest} letters or fewer.`);
  return text;
}

export function readPhone(value) {
  const digits = readText(value, { name: 'Phone number', longest: 20 }).replace(/[\s-]/g, '').replace(/^\+91/, '');
  if (!/^[6-9]\d{9}$/.test(digits)) throw new Refusal(400, 'Enter a 10-digit mobile number.');
  return digits;
}

// A long random name that nobody can guess. Used for logins and private links.
export function newSecretId() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

// A short code that a person can type, such as an invite.
export function newInviteCode(length = 10) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, byte => LETTERS_FOR_CODES[byte % LETTERS_FOR_CODES.length]).join('');
}

// Allows a few tries in a time window, then says no until the window is over.
export function createLimit({ tries, minutes, now, message }) {
  const usedBy = new Map();
  return function countTry(person) {
    const recent = (usedBy.get(person) ?? []).filter(time => now() - time < minutes * 60_000);
    if (recent.length >= tries) throw new Refusal(429, message);
    usedBy.set(person, [...recent, now()]);
  };
}

// Compares two secrets without giving away how many letters were right.
export function isSameSecret(first, second) {
  if (typeof first !== 'string' || first.length !== second.length) return false;
  let differences = 0;
  for (let index = 0; index < first.length; index++) {
    differences |= first.charCodeAt(index) ^ second.charCodeAt(index);
  }
  return differences === 0;
}

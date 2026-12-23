// Checks what people type before we save it. Every check happens on the server,
// because a browser can be tricked into sending anything.

import { HttpError } from './http-helpers.js';

// Returns the text trimmed, or stops with a clear message.
export function cleanText(value, fieldLabel, maxLength) {
  if (typeof value !== 'string') {
    throw new HttpError(400, `${fieldLabel} is required.`);
  }
  const text = value.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim();
  if (text.length === 0) {
    throw new HttpError(400, `${fieldLabel} is required.`);
  }
  if (text.length > maxLength) {
    throw new HttpError(400, `${fieldLabel} must be ${maxLength} characters or fewer.`);
  }
  return text;
}

// Accepts "+91 98765-43210" or "09876543210". Keeps only digits, and a leading plus.
export function cleanPhone(value) {
  const text = cleanText(value, 'Phone number', 30);
  const startsWithPlus = text.startsWith('+');
  const digitsOnly = text.replace(/[\s\-()]/g, '').replace(/^\+/, '');
  if (!/^\d{7,15}$/.test(digitsOnly)) {
    throw new HttpError(400, 'Phone number must have 7 to 15 digits.');
  }
  return startsWithPlus ? `+${digitsOnly}` : digitsOnly;
}

// A random id made by the page, so pressing "Create" twice makes one delivery.
export function cleanRequestId(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9-]{8,64}$/.test(value)) {
    throw new HttpError(400, 'Please reload the page and try again.');
  }
  return value;
}

export function cleanId(value, fieldLabel) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1) {
    throw new HttpError(400, `${fieldLabel} is not valid.`);
  }
  return number;
}

// The sign-in name: letters, digits and underscore, 3 to 30 characters.
export function cleanUsername(value) {
  const text = cleanText(value, 'Sign-in name', 30);
  if (!/^[A-Za-z0-9_]{3,30}$/.test(text)) {
    throw new HttpError(400, 'Sign-in name needs 3 to 30 letters, digits or _ (no spaces).');
  }
  return text;
}

export function cleanNewPassword(value) {
  if (typeof value !== 'string' || value.length < 8 || value.length > 200) {
    throw new HttpError(400, 'The new password needs at least 8 characters.');
  }
  return value;
}

export function cleanFourDigitCode(value) {
  if (typeof value !== 'string' || !/^\d{4}$/.test(value.trim())) {
    throw new HttpError(400, 'The code is 4 digits.');
  }
  return value.trim();
}

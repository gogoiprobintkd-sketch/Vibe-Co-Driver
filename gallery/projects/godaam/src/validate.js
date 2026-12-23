// Checks what people type before the server believes it.
// Every check either returns a clean value or stops with a plain message the screen can show.

const { MAX_QUANTITY, MAX_MONEY } = require('./config');

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function cleanText(value, fieldName, maxLength, isOptional = false) {
  const isMissing = value === undefined || value === null || value === '';
  if (isMissing && isOptional) {
    return '';
  }
  if (typeof value !== 'string' || value.trim() === '') {
    throw new HttpError(400, `${fieldName} is required.`);
  }
  const text = value.trim();
  if (text.length > maxLength) {
    throw new HttpError(400, `${fieldName} must be ${maxLength} letters or fewer.`);
  }
  return text;
}

function wholeNumber(value, fieldName, minimum, maximum = MAX_QUANTITY) {
  const looksLikeText = typeof value === 'string' && value.trim() !== '';
  const number = looksLikeText ? Number(value) : value;
  const isGood = Number.isInteger(number) && number >= minimum && number <= maximum;
  if (!isGood) {
    throw new HttpError(400, `${fieldName} must be a whole number from ${minimum} to ${maximum}.`);
  }
  return number;
}

// Money has at most 2 decimals, for example 42.50.
function moneyAmount(value, fieldName) {
  const looksLikeText = typeof value === 'string' && value.trim() !== '';
  const number = looksLikeText ? Number(value) : value;
  const isGood = typeof number === 'number' && Number.isFinite(number) && number >= 0 && number <= MAX_MONEY;
  if (!isGood) {
    throw new HttpError(400, `${fieldName} must be an amount from 0 to ${MAX_MONEY}.`);
  }
  return Math.round(number * 100) / 100;
}

// A day written as 2026-12-31.
function dayText(value, fieldName) {
  const looksRight = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
  const isRealDay = looksRight && new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);
  if (!isRealDay) {
    throw new HttpError(400, `${fieldName} must be a real date like 2026-12-31.`);
  }
  return value;
}

function oneOf(value, allowedValues, fieldName) {
  if (!allowedValues.includes(value)) {
    throw new HttpError(400, `${fieldName} must be one of: ${allowedValues.join(', ')}.`);
  }
  return value;
}

module.exports = { HttpError, cleanText, wholeNumber, moneyAmount, dayText, oneOf };

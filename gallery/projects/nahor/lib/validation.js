// Checks the name and phone number that a visitor types in the tasting form.
// The server checks again, even though the page checks too, because the page can be skipped.

const MIN_NAME_LENGTH = 2;
const MAX_NAME_LENGTH = 60;
const MIN_PHONE_DIGITS = 10;
const MAX_PHONE_DIGITS = 15;

function cleanName(rawName) {
  if (typeof rawName !== 'string') {
    return '';
  }
  return rawName.replace(/\s+/g, ' ').trim();
}

// Keeps a leading "+" and the digits. "+91 98765-00000" becomes "+919876500000".
function cleanPhone(rawPhone) {
  if (typeof rawPhone !== 'string') {
    return '';
  }
  const hasPlus = rawPhone.trim().startsWith('+');
  const digitsOnly = rawPhone.replace(/\D/g, '');
  return hasPlus ? '+' + digitsOnly : digitsOnly;
}

// Returns { name, phone } when everything is fine, or { error } with a message to show.
function checkTastingRequest(body) {
  const name = cleanName(body && body.name);
  const phone = cleanPhone(body && body.phone);
  const phoneDigitCount = phone.replace('+', '').length;

  if (name.length < MIN_NAME_LENGTH || name.length > MAX_NAME_LENGTH) {
    return { error: 'Please type your name (2 to 60 letters).' };
  }
  if (phoneDigitCount < MIN_PHONE_DIGITS || phoneDigitCount > MAX_PHONE_DIGITS) {
    return { error: 'Please type a phone number with 10 to 15 digits.' };
  }
  return { name, phone };
}

module.exports = { checkTastingRequest };

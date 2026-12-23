// Checks what a customer typed at checkout. Anything wrong gets a plain message.
// Nothing from the browser is trusted: names, phone, address and every quantity are checked here.
import { HttpError } from './httpHelpers.js';
import { MAX_DIFFERENT_PRODUCTS_PER_ORDER, MAX_QUANTITY_PER_PRODUCT } from './shopSettings.js';

function cleanText(value, fieldLabel, minimumLength, maximumLength) {
  const text = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  if (text.length < minimumLength) {
    throw new HttpError(400, `Please fill in ${fieldLabel}.`);
  }
  if (text.length > maximumLength) {
    throw new HttpError(400, `${fieldLabel} is too long.`);
  }
  return text;
}

// Accepts "98765 43210", "+91 98765 43210" or "098765-43210"; keeps the 10 digits.
export function cleanPhoneNumber(value) {
  const digitsOnly = String(value || '').replace(/\D/g, '');
  const withoutCountryCode = digitsOnly.replace(/^(91|0)(?=\d{10}$)/, '');
  const looksLikeIndianMobile = /^[6-9]\d{9}$/.test(withoutCountryCode);
  if (!looksLikeIndianMobile) {
    throw new HttpError(400, 'Please enter a 10 digit mobile number.');
  }
  return withoutCountryCode;
}

function cleanPincode(value) {
  const pincode = String(value || '').trim();
  if (!/^[1-9]\d{5}$/.test(pincode)) {
    throw new HttpError(400, 'Please enter a 6 digit pincode.');
  }
  return pincode;
}

export function cleanCustomerDetails(input) {
  return {
    customerName: cleanText(input.customerName, 'your name', 2, 80),
    customerPhone: cleanPhoneNumber(input.customerPhone),
    addressLine: cleanText(input.addressLine, 'your address', 5, 200),
    city: cleanText(input.city, 'your city', 2, 60),
    pincode: cleanPincode(input.pincode),
    note: input.note ? cleanText(input.note, 'the note', 0, 200) : '',
  };
}

function cleanWholeNumber(value, fieldLabel, smallest, largest) {
  const isWholeNumber = Number.isInteger(value);
  if (!isWholeNumber || value < smallest || value > largest) {
    throw new HttpError(400, `${fieldLabel} must be a whole number from ${smallest} to ${largest}.`);
  }
  return value;
}

// Returns the cart as a list of { productId, quantity }, with repeated products joined together.
export function cleanCartLines(cartLines) {
  const isList = Array.isArray(cartLines);
  if (!isList || cartLines.length === 0) {
    throw new HttpError(400, 'Your cart is empty.');
  }
  if (cartLines.length > MAX_DIFFERENT_PRODUCTS_PER_ORDER) {
    throw new HttpError(400, 'Too many different products in one order.');
  }
  const quantityByProductId = new Map();
  for (const line of cartLines) {
    const productId = cleanWholeNumber(line && line.productId, 'Product', 1, 1_000_000);
    const quantity = cleanWholeNumber(line.quantity, 'Quantity', 1, MAX_QUANTITY_PER_PRODUCT);
    const quantitySoFar = quantityByProductId.get(productId) || 0;
    quantityByProductId.set(productId, Math.min(quantitySoFar + quantity, MAX_QUANTITY_PER_PRODUCT));
  }
  return [...quantityByProductId].map(([productId, quantity]) => ({ productId, quantity }));
}

export function cleanWholeNumberField(value, fieldLabel, smallest, largest) {
  return cleanWholeNumber(value, fieldLabel, smallest, largest);
}

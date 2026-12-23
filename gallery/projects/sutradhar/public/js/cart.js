// The shopping cart. It lives in this browser only; the server works out the real prices at checkout.
const CART_STORAGE_KEY = 'sutradhar-cart';
const LARGEST_QUANTITY = 20;

// Ignores anything in the saved cart that is not a product number with a quantity.
function isValidCartLine(line) {
  const hasProductNumber = Number.isInteger(line.productId);
  const hasQuantity = Number.isInteger(line.quantity) && line.quantity > 0;
  return hasProductNumber && hasQuantity;
}

export function getCart() {
  try {
    const savedLines = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || '[]');
    return savedLines.filter(isValidCartLine);
  } catch {
    return [];
  }
}

function saveCart(lines) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(lines));
  window.dispatchEvent(new Event('cart-changed'));
}

export function countItemsInCart() {
  return getCart().reduce((total, line) => total + line.quantity, 0);
}

export function addToCart(productId, quantity) {
  const lines = getCart();
  const existingLine = lines.find(line => line.productId === productId);
  if (existingLine) {
    existingLine.quantity = Math.min(existingLine.quantity + quantity, LARGEST_QUANTITY);
  } else {
    lines.push({ productId, quantity: Math.min(quantity, LARGEST_QUANTITY) });
  }
  saveCart(lines);
}

export function setQuantity(productId, quantity) {
  const safeQuantity = Math.max(1, Math.min(Math.floor(quantity) || 1, LARGEST_QUANTITY));
  const lines = getCart().map(line => (line.productId === productId ? { productId, quantity: safeQuantity } : line));
  saveCart(lines);
}

export function removeFromCart(productId) {
  saveCart(getCart().filter(line => line.productId !== productId));
}

export function emptyCart() {
  saveCart([]);
}

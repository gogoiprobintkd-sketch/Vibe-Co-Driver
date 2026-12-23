// The page switcher. It reads the address after "#" (like "#/cart") and shows the matching page.
import { callApi } from './api.js';
import { countItemsInCart } from './cart.js';
import { makeElement, showInside, messageBox } from './dom.js';
import { productListPage, productPage } from './shopPages.js';
import { cartPage } from './cartPage.js';
import { checkoutPage } from './checkoutPage.js';
import { trackPage } from './trackPage.js';
import { ownerLoginPage } from './ownerLoginPage.js';
import { ownerOrdersPage } from './ownerOrdersPage.js';
import { ownerProductsPage } from './ownerProductsPage.js';

const appArea = document.getElementById('app');

async function isOwnerSignedIn() {
  const { signedIn } = await callApi('GET', '/api/owner/session');
  return signedIn;
}

// Owner pages need a sign-in. Anyone else is sent to the login page.
async function showOwnerPage(pageFunction) {
  if (await isOwnerSignedIn()) {
    await pageFunction(appArea);
  } else {
    ownerLoginPage(appArea);
  }
}

async function showPageFor(addressParts) {
  const [first, second] = addressParts;
  if (first === 'category') return productListPage(appArea, decodeURIComponent(second || ''));
  if (first === 'product') return productPage(appArea, Number(second));
  if (first === 'cart') return cartPage(appArea);
  if (first === 'checkout') return checkoutPage(appArea);
  if (first === 'track') return trackPage(appArea);
  if (first === 'owner' && second === 'orders') return showOwnerPage(ownerOrdersPage);
  if (first === 'owner' && second === 'products') return showOwnerPage(ownerProductsPage);
  if (first === 'owner') return showOwnerPage(ownerOrdersPage);
  return productListPage(appArea, '');
}

function markCurrentNavigationLink(firstPart) {
  const nameByPart = { cart: 'cart', checkout: 'cart', track: 'track', owner: 'none' };
  const currentName = nameByPart[firstPart] || 'shop';
  for (const link of document.querySelectorAll('[data-nav]')) {
    link.classList.toggle('active', link.dataset.nav === currentName);
  }
}

async function showCurrentPage() {
  const addressParts = location.hash.replace(/^#\/?/, '').split('/');
  markCurrentNavigationLink(addressParts[0]);
  try {
    await showPageFor(addressParts);
  } catch (error) {
    showInside(appArea, messageBox('error', error.message), makeElement('a', { href: '#/' }, 'Back to the shop'));
  }
  const pageName = appArea.querySelector('h1')?.textContent;
  document.title = pageName ? `${pageName} | Sutradhar` : 'Sutradhar Stationery';
  appArea.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function updateCartCount() {
  const count = countItemsInCart();
  const badge = document.getElementById('cart-count');
  badge.textContent = count;
  badge.hidden = count === 0;
}

window.addEventListener('hashchange', showCurrentPage);
window.addEventListener('cart-changed', updateCartCount);
updateCartCount();
showCurrentPage();

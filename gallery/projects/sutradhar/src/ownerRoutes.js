// The owner's part of the shop: sign in, see orders, change status, change price and stock.
// Every route except sign-in first checks that the owner is signed in.
import { HttpError, getVisitorAddress, idFromAddressOrFail, readJsonBody, sendJson } from './httpHelpers.js';
import { createRateLimiter } from './rateLimiter.js';
import { listProducts, changePriceAndStock } from './products.js';
import { listOrdersForOwner, changeOrderStatus } from './orders.js';
import { addStatusLabel } from './shopRoutes.js';
import { ALLOWED_STATUS_CHANGES, MAX_WRONG_LOGINS_PER_15_MINUTES, STATUS_LABELS } from './shopSettings.js';

const LOGIN_WINDOW_MINUTES = 15;

export function createOwnerRoutes(database, ownerAuth) {
  const loginLimiter = createRateLimiter(MAX_WRONG_LOGINS_PER_15_MINUTES, LOGIN_WINDOW_MINUTES);

  async function signIn({ request, response }) {
    const visitor = getVisitorAddress(request);
    if (loginLimiter.isBlocked(visitor)) {
      throw new HttpError(429, 'Too many wrong passwords. Please wait 15 minutes.');
    }
    const input = await readJsonBody(request);
    if (!ownerAuth.isPasswordCorrect(input.password)) {
      loginLimiter.recordHit(visitor);
      throw new HttpError(401, 'That password is not correct.');
    }
    loginLimiter.forget(visitor);
    const token = ownerAuth.startSession();
    sendJson(response, 200, { signedIn: true }, { 'Set-Cookie': ownerAuth.signInCookie(token) });
  }

  function signOut({ request, response }) {
    ownerAuth.endSession(request);
    sendJson(response, 200, { signedIn: false }, { 'Set-Cookie': ownerAuth.signOutCookie() });
  }

  function showSession({ request, response }) {
    sendJson(response, 200, { signedIn: ownerAuth.isSignedIn(request) });
  }

  function showOrders({ response }) {
    const orders = listOrdersForOwner(database).map(addStatusLabel);
    sendJson(response, 200, { orders, statusLabels: STATUS_LABELS, allowedStatusChanges: ALLOWED_STATUS_CHANGES });
  }

  async function updateOrderStatus({ request, response, params }) {
    const input = await readJsonBody(request);
    const order = changeOrderStatus(database, idFromAddressOrFail(params.id), input.status);
    sendJson(response, 200, { order: addStatusLabel(order) });
  }

  function showProducts({ response }) {
    sendJson(response, 200, { products: listProducts(database) });
  }

  async function updateProduct({ request, response, params }) {
    const input = await readJsonBody(request);
    const product = changePriceAndStock(database, idFromAddressOrFail(params.id), input);
    sendJson(response, 200, { product });
  }

  return [
    { method: 'POST', pattern: '/api/owner/login', handler: signIn },
    { method: 'POST', pattern: '/api/owner/logout', handler: signOut },
    { method: 'GET', pattern: '/api/owner/session', handler: showSession },
    { method: 'GET', pattern: '/api/owner/orders', handler: showOrders, ownerOnly: true },
    { method: 'PATCH', pattern: '/api/owner/orders/:id/status', handler: updateOrderStatus, ownerOnly: true },
    { method: 'GET', pattern: '/api/owner/products', handler: showProducts, ownerOnly: true },
    { method: 'PATCH', pattern: '/api/owner/products/:id', handler: updateProduct, ownerOnly: true },
  ];
}

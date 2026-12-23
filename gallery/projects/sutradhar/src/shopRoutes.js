// The public part of the shop: products, product pictures, placing an order, finding an order.
import { HttpError, getVisitorAddress, idFromAddressOrFail, readJsonBody, sendJson } from './httpHelpers.js';
import { createRateLimiter } from './rateLimiter.js';
import { listProducts, findProduct, findProductRow } from './products.js';
import { placeOrder, lookUpOrderForCustomer } from './orders.js';
import { drawDesk, drawProduct } from './productDrawings.js';
import {
  DELIVERY_FEE_IN_RUPEES,
  FREE_DELIVERY_FROM_RUPEES,
  MAX_ORDERS_PER_HOUR_PER_VISITOR,
  MAX_ORDER_LOOKUPS_PER_15_MINUTES,
  STATUS_LABELS,
} from './shopSettings.js';

const MINUTES_IN_AN_HOUR = 60;
const LOOKUP_WINDOW_MINUTES = 15;
const DELIVERY_RULES = { fee: DELIVERY_FEE_IN_RUPEES, freeFrom: FREE_DELIVERY_FROM_RUPEES };

export function createShopRoutes(database) {
  const orderLimiter = createRateLimiter(MAX_ORDERS_PER_HOUR_PER_VISITOR, MINUTES_IN_AN_HOUR);
  const lookupLimiter = createRateLimiter(MAX_ORDER_LOOKUPS_PER_15_MINUTES, LOOKUP_WINDOW_MINUTES);

  function showProducts({ response }) {
    sendJson(response, 200, { products: listProducts(database), delivery: DELIVERY_RULES });
  }

  function showOneProduct({ response, params }) {
    const product = findProduct(database, idFromAddressOrFail(params.id));
    sendJson(response, 200, { product, delivery: DELIVERY_RULES });
  }

  function showProductDrawing({ response, params }) {
    const productRow = findProductRow(database, idFromAddressOrFail(params.id));
    response.writeHead(200, {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'public, max-age=3600',
    });
    response.end(drawProduct(productRow.drawing, productRow.mainColor));
  }

  function showDeskDrawing({ response }) {
    response.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=3600' });
    response.end(drawDesk());
  }

  async function createOrder({ request, response }) {
    const visitor = getVisitorAddress(request);
    if (orderLimiter.isBlocked(visitor)) {
      throw new HttpError(429, 'You have placed many orders. Please try again later.');
    }
    const input = await readJsonBody(request);
    const order = placeOrder(database, input);
    orderLimiter.recordHit(visitor);
    sendJson(response, 201, { order: addStatusLabel(order) });
  }

  async function findOrder({ request, response }) {
    const visitor = getVisitorAddress(request);
    if (lookupLimiter.isBlocked(visitor)) {
      throw new HttpError(429, 'Too many tries. Please wait a few minutes.');
    }
    lookupLimiter.recordHit(visitor);
    const input = await readJsonBody(request);
    const order = lookUpOrderForCustomer(database, input);
    sendJson(response, 200, { order: addStatusLabel(order) });
  }

  return [
    { method: 'GET', pattern: '/api/products', handler: showProducts },
    { method: 'GET', pattern: '/api/products/:id', handler: showOneProduct },
    { method: 'GET', pattern: '/images/products/:id.svg', handler: showProductDrawing },
    { method: 'GET', pattern: '/images/desk.svg', handler: showDeskDrawing },
    { method: 'POST', pattern: '/api/orders', handler: createOrder },
    { method: 'POST', pattern: '/api/orders/find', handler: findOrder },
  ];
}

export function addStatusLabel(order) {
  return { ...order, statusLabel: STATUS_LABELS[order.status] };
}

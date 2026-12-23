// Everything about orders: placing one, finding one, and the owner changing its status.
// The price always comes from our own product list, never from the customer's browser.
import crypto from 'node:crypto';
import { HttpError } from './httpHelpers.js';
import { runAsOneStep } from './database.js';
import { cleanCartLines, cleanCustomerDetails, cleanPhoneNumber } from './orderValidation.js';
import {
  ALLOWED_STATUS_CHANGES,
  DELIVERY_FEE_IN_RUPEES,
  FREE_DELIVERY_FROM_RUPEES,
  MAX_WAITING_ORDERS_PER_PHONE,
} from './shopSettings.js';

// No 0, O, 1, I or L, so the code is easy to read out over the phone.
const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 8;

function makeOrderCode() {
  let code = '';
  for (let position = 0; position < CODE_LENGTH; position++) {
    code += CODE_LETTERS[crypto.randomInt(CODE_LETTERS.length)];
  }
  return `SS-${code}`;
}

// Big orders travel free.
export function deliveryFeeFor(itemsTotal) {
  return itemsTotal >= FREE_DELIVERY_FROM_RUPEES ? 0 : DELIVERY_FEE_IN_RUPEES;
}

// Takes items out of stock. The "stock >= ?" part makes sure two people cannot buy the last one.
function takeFromStock(database, line) {
  const product = database.prepare('SELECT * FROM products WHERE id = ?').get(line.productId);
  if (!product) {
    throw new HttpError(400, 'One of the products in your cart is no longer sold.');
  }
  const result = database
    .prepare('UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?')
    .run(line.quantity, line.productId, line.quantity);
  if (result.changes !== 1) {
    throw new HttpError(409, `Sorry, only ${product.stock} left of "${product.name}".`);
  }
  return { product, quantity: line.quantity, unitPrice: product.price };
}

function saveOrder(database, customer, boughtItems) {
  const itemsTotal = boughtItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const deliveryFee = deliveryFeeFor(itemsTotal);
  const code = makeOrderCode();
  const now = new Date().toISOString();
  const result = database
    .prepare(
      `INSERT INTO orders (code, customerName, customerPhone, addressLine, city, pincode, note,
         itemsTotal, deliveryFee, grandTotal, status, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'placed', ?, ?)`
    )
    .run(
      code, customer.customerName, customer.customerPhone, customer.addressLine, customer.city,
      customer.pincode, customer.note, itemsTotal, deliveryFee, itemsTotal + deliveryFee, now, now
    );
  const orderId = Number(result.lastInsertRowid);
  for (const item of boughtItems) {
    database
      .prepare('INSERT INTO order_items (orderId, productId, productName, unitPrice, quantity) VALUES (?, ?, ?, ?, ?)')
      .run(orderId, item.product.id, item.product.name, item.unitPrice, item.quantity);
  }
  return orderId;
}

function refuseIfTooManyWaitingOrders(database, customerPhone) {
  const row = database
    .prepare("SELECT COUNT(*) AS waitingCount FROM orders WHERE customerPhone = ? AND status IN ('placed', 'packed')")
    .get(customerPhone);
  if (row.waitingCount >= MAX_WAITING_ORDERS_PER_PHONE) {
    throw new HttpError(429, 'This phone number already has several orders waiting. Please wait for them to arrive.');
  }
}

export function placeOrder(database, input) {
  const customer = cleanCustomerDetails(input);
  const cartLines = cleanCartLines(input.items);
  const orderId = runAsOneStep(database, () => {
    refuseIfTooManyWaitingOrders(database, customer.customerPhone);
    const boughtItems = cartLines.map(line => takeFromStock(database, line));
    return saveOrder(database, customer, boughtItems);
  });
  return describeOrder(database, loadOrderRow(database, orderId));
}

function loadOrderRow(database, orderId) {
  const row = database.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  if (!row) {
    throw new HttpError(404, 'We could not find that order.');
  }
  return row;
}

function describeOrder(database, orderRow) {
  const items = database
    .prepare('SELECT productName, unitPrice, quantity FROM order_items WHERE orderId = ? ORDER BY id')
    .all(orderRow.id);
  return { ...orderRow, items };
}

// What a customer is allowed to see: they need the order code AND the phone number used.
export function lookUpOrderForCustomer(database, input) {
  const code = String(input.code || '').trim().toUpperCase();
  const phone = cleanPhoneNumber(input.customerPhone);
  const row = database.prepare('SELECT * FROM orders WHERE code = ?').get(code);
  const phoneMatches = row !== undefined && row.customerPhone === phone;
  if (!phoneMatches) {
    throw new HttpError(404, 'We could not find an order with that code and phone number.');
  }
  return describeOrder(database, row);
}

export function listOrdersForOwner(database) {
  const rows = database.prepare('SELECT * FROM orders ORDER BY id DESC').all();
  return rows.map(row => describeOrder(database, row));
}

function putItemsBackInStock(database, orderId) {
  const items = database.prepare('SELECT productId, quantity FROM order_items WHERE orderId = ?').all(orderId);
  for (const item of items) {
    database.prepare('UPDATE products SET stock = stock + ? WHERE id = ?').run(item.quantity, item.productId);
  }
}

export function changeOrderStatus(database, orderId, newStatus) {
  return runAsOneStep(database, () => {
    const order = loadOrderRow(database, orderId);
    const allowedNextStatuses = ALLOWED_STATUS_CHANGES[order.status] || [];
    if (!allowedNextStatuses.includes(newStatus)) {
      throw new HttpError(400, `An order that is "${order.status}" cannot be changed to "${newStatus}".`);
    }
    if (newStatus === 'cancelled') {
      putItemsBackInStock(database, orderId);
    }
    database
      .prepare('UPDATE orders SET status = ?, updatedAt = ? WHERE id = ?')
      .run(newStatus, new Date().toISOString(), orderId);
    return describeOrder(database, loadOrderRow(database, orderId));
  });
}

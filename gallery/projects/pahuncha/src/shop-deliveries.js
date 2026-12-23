// What the shop owner can do with deliveries: create one, see them all,
// choose a rider, or cancel. The customer's 4-digit code is never sent to the shop.

import { randomBytes, randomInt } from 'node:crypto';
import { inTransaction } from './database.js';
import { HttpError } from './http-helpers.js';

const TRACKING_TOKEN_BYTES = 16;
const MAX_DELIVERIES_SHOWN = 200;

export function addEvent(database, deliveryId, status) {
  database
    .prepare('INSERT INTO delivery_events (delivery_id, status, created_at) VALUES (?, ?, ?)')
    .run(deliveryId, status, new Date().toISOString());
}

// A secure random number from 0000 to 9999.
function makeHandoverCode() {
  return String(randomInt(0, 10000)).padStart(4, '0');
}

function findRider(database, riderId) {
  const rider = database
    .prepare("SELECT id FROM users WHERE id = ? AND role = 'rider' AND is_active = 1")
    .get(riderId);
  if (!rider) {
    throw new HttpError(400, 'That rider was not found.');
  }
}

function toShopView(row) {
  return {
    id: row.id,
    trackingToken: row.tracking_token,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    address: row.address,
    parcelDescription: row.parcel_description,
    status: row.status,
    riderId: row.rider_id,
    riderName: row.rider_name,
    createdAt: row.created_at,
    deliveredAt: row.delivered_at,
  };
}

const SELECT_FOR_SHOP = `
  SELECT deliveries.*, users.display_name AS rider_name
  FROM deliveries LEFT JOIN users ON users.id = deliveries.rider_id
`;

export function listDeliveriesForShop(database) {
  const rows = database
    .prepare(`${SELECT_FOR_SHOP} ORDER BY deliveries.id DESC LIMIT ?`)
    .all(MAX_DELIVERIES_SHOWN);
  return rows.map(toShopView);
}

function getDeliveryForShop(database, deliveryId) {
  const row = database.prepare(`${SELECT_FOR_SHOP} WHERE deliveries.id = ?`).get(deliveryId);
  if (!row) {
    throw new HttpError(404, 'Delivery not found.');
  }
  return toShopView(row);
}

// If this requestId was already used, we return that same delivery instead of making another.
export function createDelivery(database, details) {
  return inTransaction(database, () => {
    const existing = database
      .prepare('SELECT id FROM deliveries WHERE request_id = ?')
      .get(details.requestId);
    if (existing) {
      return getDeliveryForShop(database, existing.id);
    }
    if (details.riderId) {
      findRider(database, details.riderId);
    }
    const status = details.riderId ? 'assigned' : 'new';
    const result = database
      .prepare(
        `INSERT INTO deliveries (tracking_token, request_id, customer_name, customer_phone,
           address, parcel_description, status, rider_id, handover_code, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        randomBytes(TRACKING_TOKEN_BYTES).toString('hex'),
        details.requestId,
        details.customerName,
        details.customerPhone,
        details.address,
        details.parcelDescription,
        status,
        details.riderId || null,
        makeHandoverCode(),
        new Date().toISOString(),
      );
    addEvent(database, result.lastInsertRowid, 'new');
    if (details.riderId) {
      addEvent(database, result.lastInsertRowid, 'assigned');
    }
    return getDeliveryForShop(database, result.lastInsertRowid);
  });
}

export function assignRider(database, deliveryId, riderId) {
  return inTransaction(database, () => {
    const delivery = getDeliveryForShop(database, deliveryId);
    if (delivery.status !== 'new' && delivery.status !== 'assigned') {
      throw new HttpError(409, 'The rider can only be changed before pickup.');
    }
    findRider(database, riderId);
    database
      .prepare("UPDATE deliveries SET rider_id = ?, status = 'assigned' WHERE id = ?")
      .run(riderId, deliveryId);
    addEvent(database, deliveryId, 'assigned');
    return getDeliveryForShop(database, deliveryId);
  });
}

export function cancelDelivery(database, deliveryId) {
  return inTransaction(database, () => {
    const delivery = getDeliveryForShop(database, deliveryId);
    if (delivery.status !== 'new' && delivery.status !== 'assigned') {
      throw new HttpError(409, 'A delivery can only be cancelled before pickup.');
    }
    database.prepare("UPDATE deliveries SET status = 'cancelled' WHERE id = ?").run(deliveryId);
    addEvent(database, deliveryId, 'cancelled');
    return getDeliveryForShop(database, deliveryId);
  });
}

export function listRiders(database) {
  const findRiders = database.prepare(
    `SELECT id, username, display_name AS displayName
     FROM users
     WHERE role = 'rider' AND is_active = 1
     ORDER BY display_name`,
  );
  return findRiders.all();
}

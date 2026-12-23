// What a rider can do: see their own deliveries, mark a parcel picked up,
// and mark it delivered by typing the customer's 4-digit code.
// A rider can only touch deliveries that are assigned to them.

import { timingSafeEqual } from 'node:crypto';
import { inTransaction } from './database.js';
import { HttpError } from './http-helpers.js';
import { addEvent } from './shop-deliveries.js';

const MAX_WRONG_CODES = 5;
const MINUTES_LOCKED_AFTER_WRONG_CODES = 10;
const HOURS_TO_KEEP_DELIVERED_VISIBLE = 24;

function toRiderView(row) {
  return {
    id: row.id,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    address: row.address,
    parcelDescription: row.parcel_description,
    status: row.status,
  };
}

// Today's work: parcels still to carry, plus parcels delivered in the last day.
export function listDeliveriesForRider(database, riderId) {
  const since = new Date(Date.now() - HOURS_TO_KEEP_DELIVERED_VISIBLE * 3600 * 1000).toISOString();
  const rows = database
    .prepare(
      `SELECT * FROM deliveries
       WHERE rider_id = ?
         AND (status IN ('assigned', 'picked_up') OR (status = 'delivered' AND delivered_at >= ?))
       ORDER BY id DESC`,
    )
    .all(riderId, since);
  return rows.map(toRiderView);
}

// Finds a delivery that belongs to this rider. For anyone else it looks like it does not exist.
function getOwnDeliveryRow(database, deliveryId, riderId) {
  const row = database
    .prepare('SELECT * FROM deliveries WHERE id = ? AND rider_id = ?')
    .get(deliveryId, riderId);
  if (!row) {
    throw new HttpError(404, 'Delivery not found.');
  }
  return row;
}

export function markPickedUp(database, deliveryId, riderId) {
  return inTransaction(database, () => {
    const row = getOwnDeliveryRow(database, deliveryId, riderId);
    if (row.status !== 'assigned') {
      throw new HttpError(409, 'This parcel cannot be picked up now.');
    }
    database.prepare("UPDATE deliveries SET status = 'picked_up' WHERE id = ?").run(deliveryId);
    addEvent(database, deliveryId, 'picked_up');
    return toRiderView({ ...row, status: 'picked_up' });
  });
}

function codesMatch(typedCode, savedCode) {
  return timingSafeEqual(Buffer.from(typedCode), Buffer.from(savedCode));
}

function stopIfLocked(row) {
  if (row.locked_until && row.locked_until > new Date().toISOString()) {
    throw new HttpError(429, 'Too many wrong codes. Wait 10 minutes, then try again.');
  }
}

// Counts a wrong code, and locks the delivery for a while after too many.
function recordWrongCode(database, row) {
  const newCount = row.wrong_code_count + 1;
  if (newCount >= MAX_WRONG_CODES) {
    const lockedUntil = new Date(Date.now() + MINUTES_LOCKED_AFTER_WRONG_CODES * 60 * 1000);
    database
      .prepare('UPDATE deliveries SET wrong_code_count = 0, locked_until = ? WHERE id = ?')
      .run(lockedUntil.toISOString(), row.id);
    throw new HttpError(429, 'Too many wrong codes. Wait 10 minutes, then try again.');
  }
  database.prepare('UPDATE deliveries SET wrong_code_count = ? WHERE id = ?').run(newCount, row.id);
  const triesLeft = MAX_WRONG_CODES - newCount;
  throw new HttpError(400, `That code is wrong. ${triesLeft} tries left.`);
}

export function markDelivered(database, deliveryId, riderId, typedCode) {
  // The wrong-code count must be saved even though we then report an error,
  // so the transaction only wraps the success path.
  const row = getOwnDeliveryRow(database, deliveryId, riderId);
  if (row.status !== 'picked_up') {
    throw new HttpError(409, 'Pick up the parcel first.');
  }
  stopIfLocked(row);
  if (!codesMatch(typedCode, row.handover_code)) {
    recordWrongCode(database, row);
  }
  return inTransaction(database, () => {
    const now = new Date().toISOString();
    database
      .prepare("UPDATE deliveries SET status = 'delivered', delivered_at = ? WHERE id = ?")
      .run(now, deliveryId);
    addEvent(database, deliveryId, 'delivered');
    return toRiderView({ ...row, status: 'delivered' });
  });
}

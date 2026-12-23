// What a customer sees on their tracking page. The customer has no login:
// the long random link is their key. We show only what they need, and never
// their full address or phone number.

import { HttpError } from './http-helpers.js';

export function getTrackingView(database, trackingToken) {
  const row = database
    .prepare(
      `SELECT deliveries.*, users.display_name AS rider_name
       FROM deliveries LEFT JOIN users ON users.id = deliveries.rider_id
       WHERE deliveries.tracking_token = ?`,
    )
    .get(trackingToken);
  if (!row) {
    throw new HttpError(404, 'We could not find this parcel. Check the link.');
  }
  const events = database
    .prepare('SELECT status, created_at AS createdAt FROM delivery_events WHERE delivery_id = ? ORDER BY id')
    .all(row.id);
  const isStillOnItsWay = row.status !== 'delivered' && row.status !== 'cancelled';
  return {
    customerName: row.customer_name,
    parcelDescription: row.parcel_description,
    status: row.status,
    riderName: row.rider_name,
    events,
    // The customer reads this code to the rider at the door, only when the parcel is in hand.
    handoverCode: isStillOnItsWay ? row.handover_code : null,
  };
}

// The addresses the shop owner's page talks to. Only a signed-in shop user may use them.

import {
  createDelivery,
  listDeliveriesForShop,
  assignRider,
  cancelDelivery,
  listRiders,
} from './shop-deliveries.js';
import { cleanText, cleanPhone, cleanRequestId, cleanId } from './validation.js';

export function makeShopRoutes({ database }) {
  function showDeliveries() {
    return { status: 200, body: { deliveries: listDeliveriesForShop(database) } };
  }

  function showRiders() {
    return { status: 200, body: { riders: listRiders(database) } };
  }

  function createNewDelivery({ body }) {
    const details = {
      requestId: cleanRequestId(body.requestId),
      customerName: cleanText(body.customerName, 'Customer name', 80),
      customerPhone: cleanPhone(body.customerPhone),
      address: cleanText(body.address, 'Address', 300),
      parcelDescription: cleanText(body.parcelDescription, 'Parcel', 200),
      riderId: body.riderId ? cleanId(body.riderId, 'Rider') : null,
    };
    return { status: 201, body: { delivery: createDelivery(database, details) } };
  }

  function chooseRider({ params, body }) {
    const deliveryId = cleanId(params[0], 'Delivery');
    const riderId = cleanId(body.riderId, 'Rider');
    return { status: 200, body: { delivery: assignRider(database, deliveryId, riderId) } };
  }

  function cancel({ params }) {
    const deliveryId = cleanId(params[0], 'Delivery');
    return { status: 200, body: { delivery: cancelDelivery(database, deliveryId) } };
  }

  return [
    { method: 'GET', pattern: /^\/api\/deliveries$/, who: 'shop', handler: showDeliveries },
    { method: 'GET', pattern: /^\/api\/riders$/, who: 'shop', handler: showRiders },
    { method: 'POST', pattern: /^\/api\/deliveries$/, who: 'shop', handler: createNewDelivery },
    { method: 'POST', pattern: /^\/api\/deliveries\/(\d+)\/rider$/, who: 'shop', handler: chooseRider },
    { method: 'POST', pattern: /^\/api\/deliveries\/(\d+)\/cancel$/, who: 'shop', handler: cancel },
  ];
}

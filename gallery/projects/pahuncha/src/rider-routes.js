// The addresses the rider's page talks to. Only a signed-in rider may use them,
// and only for deliveries assigned to that rider.

import { listDeliveriesForRider, markPickedUp, markDelivered } from './rider-deliveries.js';
import { cleanId, cleanFourDigitCode } from './validation.js';

export function makeRiderRoutes({ database }) {
  function showMyDeliveries({ user }) {
    return { status: 200, body: { deliveries: listDeliveriesForRider(database, user.id) } };
  }

  function pickUp({ user, params }) {
    const deliveryId = cleanId(params[0], 'Delivery');
    return { status: 200, body: { delivery: markPickedUp(database, deliveryId, user.id) } };
  }

  function deliver({ user, params, body }) {
    const deliveryId = cleanId(params[0], 'Delivery');
    const typedCode = cleanFourDigitCode(body.code);
    const delivery = markDelivered(database, deliveryId, user.id, typedCode);
    return { status: 200, body: { delivery } };
  }

  return [
    { method: 'GET', pattern: /^\/api\/my-deliveries$/, who: 'rider', handler: showMyDeliveries },
    { method: 'POST', pattern: /^\/api\/my-deliveries\/(\d+)\/pickup$/, who: 'rider', handler: pickUp },
    { method: 'POST', pattern: /^\/api\/my-deliveries\/(\d+)\/deliver$/, who: 'rider', handler: deliver },
  ];
}

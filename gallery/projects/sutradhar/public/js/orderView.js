// Shows one order: its code, status steps, items, address and money. Used after checkout and on "Track order".
import { makeElement, formatMoney, formatDateTime } from './dom.js';

const STEPS_IN_ORDER = [
  { status: 'placed', label: 'Placed' },
  { status: 'packed', label: 'Packed' },
  { status: 'shipped', label: 'On the way' },
  { status: 'delivered', label: 'Delivered' },
];

function statusSteps(order) {
  if (order.status === 'cancelled') {
    return makeElement('p', {}, makeElement('span', { class: 'badge cancelled' }, 'This order was cancelled'));
  }
  const currentPosition = STEPS_IN_ORDER.findIndex(step => step.status === order.status);
  return makeElement('ol', { class: 'steps' }, STEPS_IN_ORDER.map((step, position) =>
    makeElement('li', { class: position <= currentPosition ? 'done' : '' }, step.label)
  ));
}

export function itemLines(order) {
  return makeElement('ul', { class: 'item-list' }, order.items.map(item =>
    makeElement('li', {}, `${item.quantity} × ${item.productName}, ${formatMoney(item.unitPrice)} each`)
  ));
}

export function orderView(order) {
  const deliveryText = order.deliveryFee === 0 ? 'Free' : formatMoney(order.deliveryFee);
  return makeElement('div', { class: 'order' },
    makeElement('span', { class: 'order-code' }, order.code),
    makeElement('p', { class: 'muted' }, `Ordered ${formatDateTime(order.createdAt)}`),
    statusSteps(order),
    makeElement('div', { class: 'order-parts' },
      makeElement('div', {},
        makeElement('h2', {}, 'What you ordered'),
        itemLines(order),
        makeElement('p', {}, `Delivery: ${deliveryText}`),
        makeElement('p', {}, makeElement('strong', {}, `You pay at the door: ${formatMoney(order.grandTotal)}`))
      ),
      makeElement('div', {},
        makeElement('h2', {}, 'Where it goes'),
        makeElement('p', {}, `${order.customerName}, ${order.customerPhone}`, makeElement('br'),
          order.addressLine, makeElement('br'), `${order.city} ${order.pincode}`)
      )
    )
  );
}

// Draws stock as boxes on a shelf, so that anyone can see what is running out without reading a number.
// One box is two days of stock. A dashed box means a delivery is on its way.

import { html, daysLeftText } from './dom.js';

const DAYS_IN_ONE_BOX = 2;
const MOST_BOXES = 9;
const STATUS_ORDER = { out: 1, low: 2, ok: 3 };

function countBoxes(product) {
  if (product.quantity <= 0) {
    return 0;
  }
  const boxes = Math.ceil(product.daysLeft / DAYS_IN_ONE_BOX);
  return Math.min(Math.max(boxes, 1), MOST_BOXES);
}

export function buildBoxes(product) {
  const isComing = product.quantityOnTheWay > 0;
  const hasNoSales = product.daysLeft === null && product.quantity > 0;
  const boxes = [];
  if (hasNoSales) {
    boxes.push(html('i', { class: 'box is-resting' }));
  } else {
    // Keep one place free for the dashed box.
    const boxCount = Math.min(countBoxes(product), isComing ? MOST_BOXES - 1 : MOST_BOXES);
    for (let number = 0; number < boxCount; number++) {
      boxes.push(html('i', { class: 'box' }));
    }
  }
  if (isComing) {
    boxes.push(html('i', { class: 'box is-coming' }));
  }
  return html('span', { class: 'boxes', 'aria-hidden': 'true' }, boxes);
}

function shortDaysText(product) {
  if (product.quantity <= 0) {
    return 'Finished';
  }
  if (product.daysLeft === null) {
    return 'No sales';
  }
  if (product.daysLeft < 1) {
    return 'Under 1 day';
  }
  return product.daysLeft === 1 ? '1 day' : `${product.daysLeft} days`;
}

// "Rice (5 kg bag)" becomes "Rice", because a shelf label is small.
function shelfName(name) {
  return name.split('(')[0].trim() || name;
}

function buildBay(product, onChoose) {
  const howLong = product.quantity <= 0 ? 'Finished' : daysLeftText(product.daysLeft);
  const spokenText = `${product.name}: ${product.quantity} ${product.unit}. ${howLong}`;
  return html('button', {
    class: `bay bay-${product.status}`, type: 'button', 'aria-label': spokenText, onclick: () => onChoose(product),
  },
  buildBoxes(product),
  html('span', { class: 'bay-label' },
    html('span', { class: 'bay-name' }, shelfName(product.name)),
    html('span', { class: 'bay-days' }, shortDaysText(product))));
}

// What needs help comes first: finished, then running low, then the rest.
export function sortByNeed(products) {
  return [...products].sort((first, second) => {
    const statusDifference = STATUS_ORDER[first.status] - STATUS_ORDER[second.status];
    return statusDifference || (first.daysLeft ?? Infinity) - (second.daysLeft ?? Infinity) || 0;
  });
}

export function buildRack(products, onChoose) {
  const bays = products.map((product) => buildBay(product, onChoose));
  return html('section', { class: 'rack', 'aria-label': 'Your shelves' }, html('div', { class: 'bays' }, bays));
}

export function buildRackKey() {
  return html('ul', { class: 'rack-key' },
    html('li', { class: 'bay-ok' }, html('i', { class: 'box' }), 'Two days of stock'),
    html('li', {}, html('i', { class: 'box is-coming' }), 'On its way'));
}

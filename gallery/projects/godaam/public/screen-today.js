// The Today screen: the first thing people see. The shelves on one side, and what to do about them on the other.

import { html, formatMoney } from './dom.js';
import { getFromServer } from './api.js';
import { buildRack, buildRackKey, sortByNeed } from './shelf.js';

const MOST_BAYS = 15;

const ACTION_TITLES = {
  'order-now': 'Order now',
  'delivery-late': 'Late delivery',
  'delivery-today': 'Arriving today',
  watch: 'Keep an eye on it',
};

// Each kind of task has one button that takes the person to the right place.
function buildActionButton(action, user, goTo) {
  if (action.kind === 'watch') {
    return null;
  }
  const isDelivery = action.kind.startsWith('delivery');
  if (isDelivery) {
    return html('button', { class: 'button small', onclick: () => goTo('deliveries') }, 'Open deliveries');
  }
  if (user.role === 'owner') {
    const startOrder = () => goTo('deliveries', { productId: action.productId });
    return html('button', { class: 'button small', onclick: startOrder }, 'Write the order');
  }
  const seeItem = () => goTo('stock', { productId: action.productId });
  return html('button', { class: 'button small', onclick: seeItem }, 'See the item');
}

function buildToDo(action, user, goTo) {
  return html('li', { class: `to-do to-do-${action.level}` },
    html('h3', {}, ACTION_TITLES[action.kind]),
    html('p', {}, action.text),
    buildActionButton(action, user, goTo));
}

function writeHeadline(needAttention) {
  if (needAttention === 0) {
    return 'Every shelf is fine today.';
  }
  return needAttention === 1 ? '1 shelf needs you today.' : `${needAttention} shelves need you today.`;
}

function writeFacts(today) {
  const { itemCount, deliveriesOnTheWay } = today.totals;
  const itemWord = itemCount === 1 ? 'item' : 'items';
  const deliveryWord = deliveriesOnTheWay === 1 ? 'delivery' : 'deliveries';
  const counts = `${itemCount} ${itemWord} in the shop, ${deliveriesOnTheWay} ${deliveryWord} on the way.`;
  // The server sends the value of the stock only to the owner.
  const value = today.stockValue === undefined ? '' : ` You paid ${formatMoney(today.stockValue)} for this stock.`;
  return counts + value;
}

function buildShelves(products, user, goTo) {
  if (products.length === 0) {
    const advice = user.role === 'owner' ? 'Add your first item on the Stock screen.' : 'Ask the owner to add items.';
    return html('p', { class: 'empty' }, `The shelves are empty. ${advice}`);
  }
  const chooseItem = (product) => goTo('stock', { productId: product.id });
  return html('div', {}, buildRack(sortByNeed(products).slice(0, MOST_BAYS), chooseItem), buildRackKey());
}

export async function showTodayScreen(content, user, tools) {
  try {
    const today = await getFromServer('/api/today');
    const { products } = await getFromServer('/api/products');
    const toDoList = today.actions.length === 0
      ? html('p', { class: 'empty good' }, 'Nothing to order and nothing to receive.')
      : html('ul', {}, today.actions.map((action) => buildToDo(action, user, tools.goTo)));

    content.replaceChildren(html('div', { class: 'today' },
      html('section', {},
        html('h1', {}, products.length === 0 ? 'Welcome to your godaam.' : writeHeadline(today.totals.needAttention)),
        buildShelves(products, user, tools.goTo),
        html('p', { class: 'facts' }, writeFacts(today))),
      html('section', {}, html('h2', { class: 'section-title' }, 'What to do'), toDoList)));
  } catch (error) {
    content.replaceChildren(html('p', { class: 'message', role: 'alert' }, error.message));
  }
}

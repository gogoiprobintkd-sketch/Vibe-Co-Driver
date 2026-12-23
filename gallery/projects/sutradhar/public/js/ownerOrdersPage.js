// Owner page: every order, newest first, with a way to move each order to its next status.
import { callApi } from './api.js';
import { ownerBar } from './ownerLoginPage.js';
import { itemLines } from './orderView.js';
import { makeElement, showInside, formatMoney, formatDateTime, messageBox } from './dom.js';

function statusChanger(order, details, redraw) {
  const nextStatuses = details.allowedStatusChanges[order.status];
  if (nextStatuses.length === 0) {
    return makeElement('p', { class: 'muted' }, 'This order is finished.');
  }
  const choices = makeElement('select', { 'aria-label': `New status for ${order.code}` },
    nextStatuses.map(status => makeElement('option', { value: status }, details.statusLabels[status])));
  const message = makeElement('span', {});
  async function update() {
    const newStatus = choices.value;
    const isCancel = newStatus === 'cancelled';
    if (isCancel && !confirm('Cancel this order? The items will go back into stock.')) {
      return;
    }
    try {
      await callApi('PATCH', `/api/owner/orders/${order.id}/status`, { status: newStatus });
      redraw();
    } catch (error) {
      showInside(message, messageBox('error', error.message));
    }
  }
  return makeElement('div', { class: 'order-actions' }, makeElement('label', {}, 'Change status to'), choices,
    makeElement('button', { class: 'button small', onclick: update }, 'Update'), message);
}

function orderCard(order, details, redraw) {
  return makeElement('article', { class: 'order-card' },
    makeElement('header', {},
      makeElement('h2', {}, order.code),
      makeElement('span', { class: `badge ${order.status}` }, order.statusLabel),
      makeElement('p', { class: 'muted' }, formatDateTime(order.createdAt))
    ),
    makeElement('div', {},
      makeElement('p', {}, makeElement('strong', {}, order.customerName), makeElement('br'),
        makeElement('a', { href: `tel:${order.customerPhone}` }, order.customerPhone), makeElement('br'),
        `${order.addressLine}, ${order.city} ${order.pincode}`),
      order.note ? makeElement('p', {}, `Note: ${order.note}`) : null
    ),
    makeElement('div', {},
      itemLines(order),
      makeElement('strong', {}, `Collect ${formatMoney(order.grandTotal)}`)
    ),
    statusChanger(order, details, redraw)
  );
}

function statusFilter(details, selectedStatus, chooseStatus) {
  // The link looks like a chip, but only filters the list; it must not reload the page.
  const filterLink = (status, label) => makeElement('a', {
    class: `chip ${selectedStatus === status ? 'active' : ''}`,
    href: '#/owner/orders',
    onclick: event => {
      event.preventDefault();
      chooseStatus(status);
    },
  }, label);
  const allChip = filterLink('', 'All');
  const chips = Object.entries(details.statusLabels).map(([status, label]) => filterLink(status, label));
  return makeElement('nav', { class: 'chips', 'aria-label': 'Filter by status' }, allChip, chips);
}

export async function ownerOrdersPage(container, selectedStatus = '') {
  const details = await callApi('GET', '/api/owner/orders');
  const redraw = () => ownerOrdersPage(container, selectedStatus);
  const shownOrders = selectedStatus ? details.orders.filter(order => order.status === selectedStatus) : details.orders;
  const list = shownOrders.length === 0
    ? makeElement('div', { class: 'empty-state' }, makeElement('p', {}, 'No orders here yet.'))
    : shownOrders.map(order => orderCard(order, details, redraw));
  showInside(container,
    makeElement('h1', {}, 'Orders'),
    ownerBar('orders'),
    statusFilter(details, selectedStatus, status => ownerOrdersPage(container, status)),
    list
  );
}

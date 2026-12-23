// The Coming screen: what is on the way from suppliers and when.
// Anyone can press Receive when goods arrive. The owner can also add a supplier, add an order, or cancel one.

import { html, field, formatDay, formatMoney } from './dom.js';
import { getFromServer, sendToServer } from './api.js';
import { askYesOrNo } from './dialog.js';
import { buildOrderForm, buildSupplierForm } from './delivery-forms.js';

function whenText(order, today) {
  if (order.expectedDate < today) {
    return `Late: was due ${formatDay(order.expectedDate)}`;
  }
  if (order.expectedDate === today) {
    return 'Due today';
  }
  return `Due ${formatDay(order.expectedDate)}`;
}

function timingClass(order, today) {
  if (order.expectedDate < today) {
    return 'order-late';
  }
  return order.expectedDate === today ? 'order-today' : '';
}

function buildReceiveButton(order, receivedInput, message, tools) {
  const button = html('button', { class: 'button small', type: 'button' }, 'Put on the shelf');
  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      await sendToServer(`/api/incoming/${order.id}/receive`, { receivedQuantity: receivedInput.value });
      tools.refresh(`${receivedInput.value} ${order.unit} of ${order.productName} are on the shelf now.`);
    } catch (error) {
      message.textContent = error.message;
      button.disabled = false;
    }
  });
  return button;
}

function buildCancelButton(order, message, tools) {
  async function cancel() {
    const sure = await askYesOrNo('Cancel this delivery?', 'Your stock does not change.', 'Cancel it');
    if (!sure) {
      return;
    }
    try {
      await sendToServer(`/api/incoming/${order.id}/cancel`);
      tools.refresh('The delivery is cancelled.');
    } catch (error) {
      message.textContent = error.message;
    }
  }
  return html('button', { class: 'button small secondary', type: 'button', onclick: cancel }, 'Cancel delivery');
}

function orderCard(order, user, today, tools) {
  const receivedInput = html('input', { type: 'number', inputmode: 'numeric', min: 1, value: order.quantity });
  const message = html('p', { class: 'message', role: 'alert' });
  const phoneText = order.supplierPhone ? ` (${order.supplierPhone})` : '';
  // Staff never receive a buying price from the server, so this line only appears for the owner.
  const priceLine = order.costPerUnit === undefined
    ? null
    : html('p', { class: 'hint' }, `You pay ${formatMoney(order.costPerUnit)} each`);

  return html('li', { class: `order ${timingClass(order, today)}` },
    html('p', { class: 'order-when' }, whenText(order, today)),
    html('h2', {}, `${order.quantity} ${order.unit} of ${order.productName}`),
    html('p', { class: 'hint' }, `From ${order.supplierName}${phoneText}`),
    priceLine,
    field('How many arrived?', receivedInput),
    message,
    html('div', { class: 'button-row' },
      buildReceiveButton(order, receivedInput, message, tools),
      user.role === 'owner' ? buildCancelButton(order, message, tools) : null));
}

function finishedRow(order) {
  const wordForStatus = order.status === 'received' ? `received ${order.receivedQuantity}` : 'cancelled';
  return html('li', { class: 'finished-row' }, `${order.productName} from ${order.supplierName}: ${wordForStatus}`);
}

export async function showDeliveriesScreen(content, user, tools) {
  let incoming;
  let products;
  let suppliers;
  let today;
  try {
    incoming = await getFromServer('/api/incoming');
    products = (await getFromServer('/api/products')).products;
    suppliers = (await getFromServer('/api/suppliers')).suppliers;
    today = (await getFromServer('/api/today')).today;
  } catch (error) {
    content.replaceChildren(html('p', { class: 'message', role: 'alert' }, error.message));
    return;
  }

  const { productId } = tools.details;
  const formArea = html('div', { class: 'form-area' });
  const showForm = (form) => formArea.replaceChildren(form);
  const closeForm = () => formArea.replaceChildren();

  const openOrderForm = () => showForm(buildOrderForm(products, productId, tools.refresh, closeForm));
  const openSupplierForm = () => showForm(buildSupplierForm(tools.refresh, closeForm));
  const ownerButtons = user.role === 'owner'
    ? html('div', { class: 'button-row' },
      html('button', { class: 'button small', onclick: openOrderForm }, 'New delivery'),
      html('button', { class: 'button small secondary', onclick: openSupplierForm }, 'Add supplier'),
    )
    : null;

  const parts = [
    html('div', { class: 'title-row' }, html('h1', {}, 'Coming to the shop'), ownerButtons),
    formArea,
  ];
  if (incoming.onTheWay.length === 0) {
    parts.push(html('p', { class: 'empty' }, 'No deliveries are on the way.'));
  } else {
    const cards = incoming.onTheWay.map((order) => orderCard(order, user, today, tools));
    parts.push(html('ul', { class: 'order-list' }, cards));
  }
  if (incoming.finished.length > 0) {
    parts.push(html('h2', { class: 'section-title' }, 'Finished lately'));
    parts.push(html('ul', {}, incoming.finished.map(finishedRow)));
  }
  content.replaceChildren(...parts);

  // The Today screen sent the owner here to order this item, so the form is open already.
  if (productId && user.role === 'owner') {
    openOrderForm();
  }
}

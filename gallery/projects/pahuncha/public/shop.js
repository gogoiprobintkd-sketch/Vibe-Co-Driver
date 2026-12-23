// The shop owner's page: make a new delivery, see all deliveries, choose a rider, cancel.

import { callApi, makeElement, showNotice, requireRole, fillTopBar } from './common.js';
import { askYesOrNo } from './dialog.js';
import { makeDeliveryCard } from './shop-cards.js';
import { drawRiders, startStaffSection } from './shop-staff.js';
import { startTabs } from './tabs.js';

const SECONDS_BETWEEN_REFRESHES = 20;

let riders = [];
// One random id per form fill. If the button is pressed twice, the server makes only one delivery.
let currentRequestId = crypto.randomUUID();

const deliveryList = document.getElementById('delivery-list');
const headline = document.getElementById('headline');
const createButton = document.getElementById('create-button');
const form = document.getElementById('delivery-form');

async function loadRiders() {
  const answer = await callApi('/api/riders');
  riders = answer.riders;
  const select = document.getElementById('rider');
  select.replaceChildren(makeElement('option', { value: '' }, 'Choose later'));
  for (const rider of riders) {
    select.append(makeElement('option', { value: String(rider.id) }, rider.displayName));
  }
  drawRiders(riders);
}

async function reloadRidersAndDeliveries() {
  try {
    await loadRiders();
  } catch (error) {
    showNotice('rider-message', error.message);
  }
  await loadDeliveries();
}

// The list in three groups, so that what needs the owner is always on top.
const GROUPS = [
  { title: 'Choose a rider', statuses: ['new'] },
  { title: 'On the move', statuses: ['assigned', 'picked_up'] },
  { title: 'Finished', statuses: ['delivered', 'cancelled'] },
];

function drawDeliveries(deliveries) {
  const pieces = [];
  for (const group of GROUPS) {
    const inGroup = deliveries.filter((delivery) => group.statuses.includes(delivery.status));
    if (inGroup.length > 0) {
      const cards = inGroup.map((delivery) => makeDeliveryCard(delivery, riders, actions));
      pieces.push(makeElement('section', { className: 'group' },
        makeElement('h2', { className: 'section-title' }, group.title),
        makeElement('div', { className: 'deliveries' }, ...cards)));
    }
  }
  deliveryList.replaceChildren(...pieces);
}

function writeHeadline(deliveries) {
  const waitingCount = deliveries.filter((delivery) => delivery.status === 'new').length;
  const word = waitingCount === 1 ? 'parcel needs' : 'parcels need';
  headline.textContent = waitingCount === 0 ? 'Every parcel has a rider.' : `${waitingCount} ${word} a rider.`;
}

function showEmptyMessage() {
  headline.textContent = 'No deliveries yet.';
  deliveryList.replaceChildren(
    makeElement('div', { className: 'empty' }, 'Press New to send your first parcel.'),
  );
}

async function loadDeliveries() {
  try {
    const answer = await callApi('/api/deliveries');
    if (answer.deliveries.length === 0) {
      showEmptyMessage();
      return;
    }
    // Do not redraw while the owner is choosing from a menu.
    if (document.activeElement && document.activeElement.tagName === 'SELECT') {
      return;
    }
    writeHeadline(answer.deliveries);
    drawDeliveries(answer.deliveries);
  } catch (error) {
    showNotice('list-message', error.message);
  }
}

async function chooseRider(deliveryId, riderId) {
  try {
    await callApi(`/api/deliveries/${deliveryId}/rider`, 'POST', { riderId });
    showNotice('list-message', '');
    await loadDeliveries();
  } catch (error) {
    showNotice('list-message', error.message);
  }
}

async function cancelDelivery(delivery) {
  const sure = await askYesOrNo(
    'Cancel this delivery?',
    `${delivery.customerName} will see on their page that it was cancelled.`,
    'Cancel it',
  );
  if (!sure) {
    return;
  }
  try {
    await callApi(`/api/deliveries/${delivery.id}/cancel`, 'POST');
    showNotice('list-message', '');
    await loadDeliveries();
  } catch (error) {
    showNotice('list-message', error.message);
  }
}

function readFormValues() {
  return {
    requestId: currentRequestId,
    customerName: document.getElementById('customer-name').value,
    customerPhone: document.getElementById('customer-phone').value,
    address: document.getElementById('address').value,
    parcelDescription: document.getElementById('parcel').value,
    riderId: document.getElementById('rider').value,
  };
}

async function createDelivery(event) {
  event.preventDefault();
  showNotice('form-message', '');
  createButton.disabled = true;
  try {
    await callApi('/api/deliveries', 'POST', readFormValues());
    form.reset();
    currentRequestId = crypto.randomUUID();
    await loadDeliveries();
    window.location.hash = '#deliveries';
    showNotice('list-message', 'Saved. Now share its link with the customer.', 'good');
  } catch (error) {
    showNotice('form-message', error.message);
  } finally {
    createButton.disabled = false;
  }
}

const actions = { chooseRider, cancel: cancelDelivery };

async function startPage() {
  const currentUser = await requireRole('shop');
  if (!currentUser) {
    return;
  }
  fillTopBar(currentUser.displayName);
  startTabs();
  form.addEventListener('submit', createDelivery);
  startStaffSection(reloadRidersAndDeliveries);
  await reloadRidersAndDeliveries();
  setInterval(loadDeliveries, SECONDS_BETWEEN_REFRESHES * 1000);
}

startPage();

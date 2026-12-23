// The rider's page: today's deliveries. The rider marks a parcel "picked up",
// and at the door types the customer's 4-digit code to mark it "delivered".

import { STATUS_LABELS, callApi, makeElement, showNotice, requireRole, fillTopBar } from './common.js';

const SECONDS_BETWEEN_REFRESHES = 15;
const deliveryList = document.getElementById('delivery-list');
const headline = document.getElementById('headline');

function makePickupButton(delivery) {
  const button = makeElement('button', { type: 'button', className: 'full' }, 'I have the parcel');
  button.addEventListener('click', async () => {
    button.disabled = true;
    await sendAction(`/api/my-deliveries/${delivery.id}/pickup`, {});
    button.disabled = false;
  });
  return button;
}

function makeDeliveredForm(delivery) {
  const codeInput = makeElement('input', {
    className: 'code-input', inputmode: 'numeric', pattern: '[0-9]{4}', maxlength: '4',
    autocomplete: 'off', required: '', id: `code-${delivery.id}`,
  });
  const button = makeElement('button', { type: 'submit', className: 'full' }, 'Delivered');
  const form = makeElement('form', {},
    makeElement('label', { for: codeInput.id }, 'The customer tells you 4 numbers'), codeInput, button);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    button.disabled = true;
    await sendAction(`/api/my-deliveries/${delivery.id}/deliver`, { code: codeInput.value });
    button.disabled = false;
  });
  return form;
}

function makeCallAndMapButtons(delivery) {
  const mapAddress = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(delivery.address)}`;
  return makeElement('div', { className: 'two-buttons' },
    makeElement('a', { className: 'button-link quiet', href: `tel:${delivery.customerPhone}` }, 'Call'),
    makeElement('a', { className: 'button-link quiet', href: mapAddress, target: '_blank', rel: 'noopener' }, 'Map'));
}

function makeJob(delivery) {
  const isOnTheWay = delivery.status === 'picked_up';
  return makeElement('article', { className: isOnTheWay ? 'job is-now' : 'job' },
    makeElement('p', { className: 'status' }, isOnTheWay ? 'Take it to' : 'Pick up, then take it to'),
    makeElement('p', { className: 'address' }, delivery.address),
    makeElement('p', {}, `${delivery.customerName}, ${delivery.customerPhone}`),
    makeElement('p', {}, delivery.parcelDescription),
    makeCallAndMapButtons(delivery),
    isOnTheWay ? makeDeliveredForm(delivery) : makePickupButton(delivery));
}

function makeFinishedLine(delivery) {
  return makeElement('div', { className: 'finished' },
    makeElement('span', {}, delivery.address),
    makeElement('span', { className: 'status delivered' }, STATUS_LABELS.delivered));
}

// Parcels the rider already carries come first. Finished ones go to the end.
function drawJobs(deliveries) {
  const carried = deliveries.filter((delivery) => delivery.status === 'picked_up');
  const waiting = deliveries.filter((delivery) => delivery.status === 'assigned');
  const finished = deliveries.filter((delivery) => delivery.status === 'delivered');
  const openCount = carried.length + waiting.length;

  headline.textContent = openCount === 0 ? 'All done for now.' : `${openCount} to deliver`;
  const pieces = [...carried, ...waiting].map(makeJob);
  if (openCount === 0) {
    pieces.push(makeElement('div', { className: 'empty' }, 'New parcels appear here by themselves.'));
  }
  if (finished.length > 0) {
    pieces.push(makeElement('h2', { className: 'section-title' }, 'Done today'), ...finished.map(makeFinishedLine));
  }
  deliveryList.replaceChildren(...pieces);
}

// Used by the buttons. Shows the server's message if it says no.
async function sendAction(path, body) {
  try {
    await callApi(path, 'POST', body);
    showNotice('message', '');
    await loadDeliveries(true);
  } catch (error) {
    showNotice('message', error.message);
  }
}

function typingInProgress() {
  const active = document.activeElement;
  return Boolean(active) && active.tagName === 'INPUT' && deliveryList.contains(active);
}

async function loadDeliveries(forceRedraw = false) {
  try {
    const answer = await callApi('/api/my-deliveries');
    if (typingInProgress() && !forceRedraw) {
      return;
    }
    drawJobs(answer.deliveries);
  } catch (error) {
    showNotice('message', error.message);
  }
}

async function startPage() {
  const currentUser = await requireRole('rider');
  if (!currentUser) {
    return;
  }
  fillTopBar(currentUser.displayName);
  await loadDeliveries();
  setInterval(loadDeliveries, SECONDS_BETWEEN_REFRESHES * 1000);
}

startPage();

// Draws one delivery card on the shop owner's page, with its buttons:
// choose a rider, share the tracking link, cancel.

import { makeElement, makeStatusChip, formatTime } from './common.js';

const STATUSES_IN_ORDER = ['assigned', 'picked_up', 'delivered'];

// Sharing opens WhatsApp and other apps on a phone. On a computer we copy the link.
// If both are blocked, the link is shown so that it can be copied by hand.
async function shareLink(delivery, button) {
  const link = `${window.location.origin}/t/${delivery.trackingToken}`;
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Your parcel', text: 'See where your parcel is:', url: link });
      return;
    }
    await navigator.clipboard.writeText(link);
    button.textContent = 'Link copied';
  } catch (problem) {
    const wasClosedByOwner = problem.name === 'AbortError';
    const isShownAlready = button.parentElement.nextElementSibling;
    if (!wasClosedByOwner && !isShownAlready) {
      const linkBox = makeElement('input', {
        className: 'link-box', readonly: '', value: link, 'aria-label': 'Tracking link',
      });
      button.parentElement.after(linkBox);
      linkBox.select();
    }
  }
}

function makeRiderPicker(delivery, riders, onChooseRider) {
  const select = makeElement('select', { 'aria-label': `Rider for ${delivery.customerName}` },
    makeElement('option', { value: '' }, 'Pick a rider'));
  for (const rider of riders) {
    const option = makeElement('option', { value: String(rider.id) }, rider.displayName);
    option.selected = rider.id === delivery.riderId;
    select.append(option);
  }
  const button = makeElement('button', { type: 'button' }, 'Save');
  button.addEventListener('click', () => {
    if (select.value) {
      onChooseRider(delivery.id, Number(select.value));
    }
  });
  return makeElement('div', { className: 'choose-rider' }, select, button);
}

// Three small bars: rider chosen, on the way, delivered.
function makeHowFar(status) {
  const reached = STATUSES_IN_ORDER.indexOf(status);
  const bars = STATUSES_IN_ORDER.map((_, position) => {
    return makeElement('i', { className: position <= reached ? 'done' : '' });
  });
  return makeElement('div', { className: 'how-far', 'aria-hidden': 'true' }, ...bars);
}

function makeButtons(delivery, canChange, onCancel) {
  const shareButton = makeElement('button', { type: 'button', className: 'quiet' }, 'Share link');
  shareButton.addEventListener('click', () => shareLink(delivery, shareButton));
  const row = makeElement('div', { className: 'button-row' }, shareButton);
  if (canChange) {
    const cancelButton = makeElement('button', { type: 'button', className: 'danger' }, 'Cancel');
    cancelButton.addEventListener('click', () => onCancel(delivery));
    row.append(cancelButton);
  }
  return row;
}

export function makeDeliveryCard(delivery, riders, actions) {
  const canChange = delivery.status === 'new' || delivery.status === 'assigned';
  const riderText = delivery.riderName ? `${delivery.riderName} brings it` : 'No rider yet';
  const card = makeElement('article', { className: 'card' },
    makeElement('div', { className: 'card-top' },
      makeStatusChip(delivery.status),
      makeElement('span', { className: 'soft' }, formatTime(delivery.createdAt))),
    makeHowFar(delivery.status),
    makeElement('h3', {}, delivery.address),
    makeElement('p', {}, `${delivery.customerName}, ${delivery.customerPhone}`),
    makeElement('p', {}, delivery.parcelDescription),
    makeElement('p', { className: 'soft' }, riderText));
  if (canChange) {
    card.append(makeRiderPicker(delivery, riders, actions.chooseRider));
  }
  card.append(makeButtons(delivery, canChange, actions.cancel));
  return card;
}

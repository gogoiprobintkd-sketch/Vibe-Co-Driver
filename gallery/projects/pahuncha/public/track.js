// The customer's page. No login: the secret link is the key.
// Shows where the parcel is, and the 4-digit code to tell the rider at the door.

import { callApi, makeElement, formatTime, showNotice } from './common.js';
import { drawStreet } from './street.js';

const SECONDS_BETWEEN_REFRESHES = 15;
const parcelBox = document.getElementById('parcel');
const streetBox = document.getElementById('street');
const headline = document.getElementById('headline');
const trackingToken = window.location.pathname.split('/').pop();
let shownStatus = '';

// The four steps a parcel goes through, in order.
const STEPS = [
  { status: 'new', text: 'At the shop' },
  { status: 'assigned', text: 'Rider chosen' },
  { status: 'picked_up', text: 'On the way' },
  { status: 'delivered', text: 'At your door' },
];

// The big sentence on top says it all, even if they read nothing else.
function writeHeadline(view) {
  const sentences = {
    new: 'The shop is packing it.',
    assigned: `${view.riderName} will bring it.`,
    picked_up: `${view.riderName} is on the way.`,
    delivered: 'It has arrived.',
    cancelled: 'This was cancelled.',
  };
  return sentences[view.status];
}

function makeStepList(view) {
  const list = makeElement('ol', { className: 'steps' });
  for (const step of STEPS) {
    const event = view.events.find((candidate) => candidate.status === step.status);
    const isNow = view.status === step.status;
    const doneOrWaiting = event ? 'done' : 'waiting';
    const time = event ? makeElement('time', {}, formatTime(event.createdAt)) : '';
    list.append(makeElement('li', { className: isNow ? 'now' : doneOrWaiting }, step.text, time));
  }
  return list;
}

function makeCodeBox(code) {
  const digits = [...code].map((digit) => makeElement('span', {}, digit));
  return makeElement('section', { className: 'code' },
    makeElement('h2', {}, 'Your code for the door'),
    makeElement('div', { className: 'code-digits', role: 'img', 'aria-label': [...code].join(' ') }, ...digits),
    makeElement('p', {}, 'Tell it to the rider only when the parcel is in your hands.'));
}

function drawParcel(view) {
  headline.textContent = writeHeadline(view);
  if (view.status !== shownStatus) {
    streetBox.replaceChildren(drawStreet(view.status)); // Only when it changes, or the scooter starts again.
    shownStatus = view.status;
  }
  const isCancelled = view.status === 'cancelled';
  const story = makeElement('div', {},
    makeElement('p', { className: 'notice' }, `${view.parcelDescription}, for ${view.customerName}`),
    isCancelled ? makeElement('p', {}, 'Please ask the shop what happened.') : makeStepList(view));
  const pieces = view.handoverCode ? [makeCodeBox(view.handoverCode), story] : [story];
  parcelBox.replaceChildren(...pieces);
}

async function loadParcel() {
  try {
    const view = await callApi(`/api/track/${encodeURIComponent(trackingToken)}`);
    showNotice('message', '');
    drawParcel(view);
  } catch (error) {
    showNotice('message', error.message);
    if (!shownStatus) {
      headline.textContent = 'We cannot show this parcel.';
    }
  }
}

loadParcel();
setInterval(loadParcel, SECONDS_BETWEEN_REFRESHES * 1000);

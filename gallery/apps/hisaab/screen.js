// The screens of Hisaab: start or join a trip, see who pays whom, add what you spent.
import { createApp } from './app.js';
import * as practice from './practice.js';
import { createAsk } from '../../shared/ask-app.js';
import { make, makeField, rupees, runOnce, showScreen } from '../../shared/screen-tools.js';

const ask = await createAsk(createApp, practice);
await showTrip();

async function showTrip() {
  let trip;
  try {
    trip = await ask('GET', '/trip');
  } catch (problem) {
    return showStart(problem.message);
  }
  const nameOf = id => (id === trip.yourId ? 'You' : trip.people.find(person => person.id === id).name);
  showScreen(
    make('h1', {}, trip.name),
    make('p', { class: 'people' }, trip.people.map(person => nameOf(person.id)).join(', ')),
    drawPayments(trip, nameOf),
    make('button', { class: 'main-button', onclick: () => showAddSpend(trip, nameOf) }, 'Add what you spent'),
    drawReceipt(trip, nameOf),
    make('p', { class: 'invite' }, 'Friends join with this code: ', make('strong', {}, trip.inviteCode)));
}

function drawPayments(trip, nameOf) {
  if (trip.payments.length === 0) return make('p', { class: 'headline' }, 'Everybody is even.');
  // Your own payments first, because that is what you came to see.
  const isYours = payment => payment.from === trip.yourId || payment.to === trip.yourId;
  const sorted = [...trip.payments].sort((first, second) => Number(isYours(second)) - Number(isYours(first)));
  return make('ul', { class: 'payments' }, sorted.map(payment => {
    const verb = payment.from === trip.yourId ? 'pay' : 'pays';
    return make('li', { class: isYours(payment) ? 'yours' : '' },
      make('span', {}, `${nameOf(payment.from)} ${verb} ${nameOf(payment.to).replace('You', 'you')}`),
      make('strong', {}, rupees(payment.amountInPaise)));
  }));
}

function drawReceipt(trip, nameOf) {
  if (trip.spends.length === 0) {
    return make('p', { class: 'receipt' }, 'Nothing spent yet. Add the first one, even a cup of tea.');
  }
  const newestFirst = [...trip.spends].reverse();
  return make('section', { class: 'receipt' },
    make('ul', {}, newestFirst.map(spend => drawSpend(spend, trip, nameOf))),
    make('p', { class: 'receipt-total' }, 'Whole trip', make('strong', {}, rupees(trip.totalInPaise))));
}

function drawSpend(spend, trip, nameOf) {
  const sharers = spend.shares.length === trip.people.length
    ? 'everyone'
    : spend.shares.map(share => nameOf(share.personId)).join(', ');
  return make('li', { class: 'spend' },
    make('span', {}, spend.what),
    make('strong', {}, rupees(spend.amountInPaise)),
    make('small', {}, `${nameOf(spend.paidBy)} paid, for ${sharers}`),
    spend.addedBy === trip.yourId && drawRemove(spend));
}

function drawRemove(spend) {
  const button = make('button', { class: 'quiet', 'aria-label': 'Remove ' + spend.what }, 'Remove');
  button.addEventListener('click', () => runOnce(button, async () => {
    if (!confirm(`Remove "${spend.what}" for everyone?`)) return;
    await ask('POST', `/spends/${spend.id}/remove`);
    await showTrip();
  }));
  return button;
}

function showAddSpend(trip, nameOf) {
  const button = make('button', { class: 'main-button' }, 'Save');
  const payers = trip.people.map(person => {
    return make('option', { value: person.id, selected: person.id === trip.yourId }, nameOf(person.id));
  });
  const sharers = trip.people.map(person => make('label', { class: 'sharer' },
    make('input', { type: 'checkbox', name: 'sharedBy', value: person.id, checked: true }), nameOf(person.id)));
  const form = make('form', {},
    makeField({ label: 'Rupees', name: 'rupees', inputmode: 'decimal', autocomplete: 'off', required: true }),
    makeField({ label: 'What was it for?', name: 'what', maxlength: 60, required: true }),
    make('label', { class: 'field' }, make('span', {}, 'Who paid?'), make('select', { name: 'paidBy' }, payers)),
    make('fieldset', {}, make('legend', {}, 'Who shares it?'), sharers),
    button);
  onSubmit(form, button, async details => {
    await ask('POST', '/spends', {
      what: details.get('what'),
      amountInPaise: toPaise(details.get('rupees')),
      paidBy: details.get('paidBy'),
      sharedBy: details.getAll('sharedBy'),
    });
    await showTrip();
  });
  showScreen(
    make('button', { class: 'quiet', onclick: showTrip }, 'Back to the trip'),
    make('h1', { class: 'small-title' }, 'You spent…'),
    form);
}

// "1,245.50" becomes 124550. Anything else becomes 0, and the rules in app.js refuse it.
function toPaise(text) {
  const plain = text.replace(/[,\s₹]/g, '');
  const isAmount = /^\d+(\.\d{1,2})?$/.test(plain);
  return isAmount ? Math.round(Number(plain) * 100) : 0;
}

function showStart(message) {
  const isFirstVisit = message === 'Start a trip or join one first.';
  const startButton = make('button', { class: 'main-button' }, 'Start the trip');
  const startForm = make('form', {},
    makeField({ label: 'Trip name', name: 'tripName', maxlength: 40, required: true }),
    makeField({ label: 'Your name', name: 'yourName', autocomplete: 'given-name', maxlength: 30, required: true }),
    startButton);
  onSubmit(startForm, startButton, details => goIn('/trips', details));

  const joinButton = make('button', { class: 'main-button' }, 'Join');
  const joinForm = make('form', {},
    makeField({ label: 'Invite code', name: 'inviteCode', autocomplete: 'off', required: true }),
    makeField({ label: 'Your name', name: 'yourName', autocomplete: 'given-name', maxlength: 30, required: true }),
    joinButton);
  onSubmit(joinForm, joinButton, details => goIn('/join', details));

  showScreen(
    make('h1', {}, 'Hisaab'),
    make('p', { class: 'people' }, 'Travel together, spend as you like, and end up even.'),
    !isFirstVisit && make('p', { class: 'problem' }, message),
    make('h2', {}, 'Start a trip'), startForm,
    make('h2', {}, 'Join a friend\'s trip'), joinForm);
}

async function goIn(path, details) {
  await ask('POST', path, Object.fromEntries(details));
  await showTrip();
}

function onSubmit(form, button, action) {
  form.addEventListener('submit', event => {
    event.preventDefault();
    runOnce(button, () => action(new FormData(form)));
  });
}

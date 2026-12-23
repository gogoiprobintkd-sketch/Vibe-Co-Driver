// The screens of Kesh: pick a service and a time, sign in with a code, see and cancel your bookings.
// The day is drawn as a comb. A whole tooth is a free time, a broken tooth is taken.
import { createApp } from './app.js';
import * as practice from './practice.js';
import { createAsk, isDemo } from '../../shared/ask-app.js';
import { make, makeField, rupees, runOnce, showScreen } from '../../shared/screen-tools.js';

const ask = await createAsk(createApp, practice);
const chosen = { service: null, day: null, start: null };
let services = [];
let days = [];

if (isDemo) document.addEventListener('practice-message', event => showPhoneMessage(event.detail));
await begin();

async function begin() {
  try {
    ({ services, days } = await ask('GET', '/services'));
  } catch (problem) {
    const tryAgain = make('button', { class: 'main-button', onclick: begin }, 'Try again');
    return showScreen(make('h1', {}, 'Kesh did not open'), make('p', {}, problem.message), tryAgain);
  }
  chosen.service = services[0];
  chosen.day = days[1];
  await showTimes();
}

async function showTimes(message = null) {
  const { times } = await ask('GET', `/times/${chosen.day}/${chosen.service.id}`);
  const isStillFree = times.some(time => time.start === chosen.start && time.isFree);
  if (!isStillFree) chosen.start = null;
  const middle = Math.ceil(times.length / 2);
  showScreen(
    make('header', { class: 'top' },
      make('h1', {}, 'Kesh'),
      make('button', { class: 'quiet', onclick: event => runOnce(event.target, showBookings) }, 'My bookings')),
    message && make('p', { class: 'good-news', role: 'status' }, message),
    drawChoices('What shall we do?', services, chosen.service, chooseService, drawService),
    drawChoices('Which day?', days, chosen.day, chooseDay, day => [readableDay(day)]),
    make('h2', {}, 'Pick a free tooth'),
    drawComb(times.slice(0, middle)),
    drawComb(times.slice(middle)),
    drawBookButton());
}

function drawChoices(title, options, current, choose, describe) {
  return make('section', {},
    make('h2', {}, title),
    make('div', { class: 'choices' }, options.map(option => {
      const isCurrent = option === current;
      const details = { class: 'choice', 'aria-pressed': String(isCurrent), onclick: () => choose(option) };
      return make('button', details, describe(option));
    })));
}

function drawService(service) {
  return [service.name, make('small', {}, `${service.minutes} min, ${rupees(service.priceInPaise)}`)];
}

function chooseService(service) {
  chosen.service = service;
  showTimes();
}

function chooseDay(day) {
  chosen.day = day;
  showTimes();
}

function drawComb(times) {
  return make('div', { class: 'comb' }, times.map(time => {
    const words = readableTime(time.start);
    if (!time.isFree) {
      return make('span', { class: 'tooth taken' }, make('s', { 'aria-label': words + ', taken' }, words));
    }
    const isChosen = String(time.start === chosen.start);
    const details = { class: 'tooth', 'aria-pressed': isChosen, onclick: event => chooseTime(event, time) };
    return make('button', details, words);
  }));
}

function chooseTime(event, time) {
  chosen.start = time.start;
  for (const tooth of document.querySelectorAll('button.tooth')) tooth.setAttribute('aria-pressed', 'false');
  event.currentTarget.setAttribute('aria-pressed', 'true');
  document.querySelector('.book').replaceWith(drawBookButton());
}

function drawBookButton() {
  if (chosen.start === null) return make('p', { class: 'book' }, 'Choose a time to book your chair.');
  const words = `Book ${readableDay(chosen.day)} at ${readableTime(chosen.start)}`;
  return make('div', { class: 'book' },
    make('button', { class: 'main-button', onclick: event => runOnce(event.target, bookOrSignIn) }, words));
}

async function bookOrSignIn() {
  try {
    await book();
  } catch (problem) {
    const mustSignIn = problem.message === 'Please sign in first.';
    if (!mustSignIn) throw problem;
    showPhone(book);
  }
}

async function book() {
  const { service, day, start } = chosen;
  await ask('POST', '/bookings', { serviceId: service.id, day, start });
  await showTimes(`Booked: ${service.name}, ${readableDay(day)} at ${readableTime(start)}. See you there.`);
}

// First the phone number, then the code. Afterwards the app goes on with what you wanted to do.
function showPhone(whatNext) {
  const button = make('button', { class: 'main-button' }, 'Send me a code');
  const form = make('form', {},
    makeField({ label: 'Mobile number', name: 'phone', type: 'tel', autocomplete: 'tel', required: true }),
    button);
  onSubmit(form, button, async details => {
    const phone = details.get('phone');
    await ask('POST', '/code', { phone });
    showCode(phone, whatNext);
  });
  showScreen(backButton(), make('h1', { class: 'small-title' }, 'Your number keeps your chair'), form);
}

function showCode(phone, whatNext) {
  const button = make('button', { class: 'main-button' }, 'Continue');
  const code = { name: 'code', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 6, required: true };
  const form = make('form', {}, makeField({ label: `The 6-digit code we sent to ${phone}`, ...code }), button);
  onSubmit(form, button, async details => {
    await ask('POST', '/sign-in', { phone, code: details.get('code').trim() });
    await whatNext();
  });
  const again = make('button', { class: 'quiet', onclick: () => showPhone(whatNext) }, 'Wrong number, or no code?');
  showScreen(backButton(), make('h1', { class: 'small-title' }, 'Check your messages'), form, again);
}

async function showBookings() {
  let bookings;
  try {
    ({ bookings } = await ask('GET', '/bookings'));
  } catch {
    return showPhone(showBookings);
  }
  const nothingYet = make('p', {}, 'Nothing booked. Choose a time and it will show up here.');
  showScreen(
    backButton(),
    make('h1', { class: 'small-title' }, 'My bookings'),
    bookings.length === 0 ? nothingYet : make('ul', {}, bookings.map(drawBooking)));
}

function drawBooking(booking) {
  const words = `${readableDay(booking.day)} at ${readableTime(booking.start)}`;
  const button = make('button', { class: 'quiet' }, 'Cancel this booking');
  button.addEventListener('click', () => runOnce(button, async () => {
    if (!confirm(`Cancel ${booking.service}, ${words}?`)) return;
    await ask('POST', `/bookings/${booking.id}/cancel`);
    await showBookings();
  }));
  return make('li', { class: 'booking' }, make('h2', {}, booking.service), make('p', {}, words), button);
}

function backButton() {
  return make('button', { class: 'quiet', onclick: () => showTimes() }, 'Back to times');
}

function onSubmit(form, button, action) {
  form.addEventListener('submit', event => {
    event.preventDefault();
    runOnce(button, () => action(new FormData(form)));
  });
}

function showPhoneMessage(text) {
  document.querySelector('.phone-message')?.remove();
  const banner = make('div', { class: 'phone-message', role: 'status' }, make('p', {}, 'Practice SMS: ' + text));
  banner.append(make('button', { onclick: () => banner.remove(), 'aria-label': 'Close message' }, '×'));
  document.body.prepend(banner);
}

function readableDay(day) {
  return new Date(day + 'T12:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
}

// 870 minutes after midnight is 2:30.
function readableTime(minutes) {
  const hour = Math.floor(minutes / 60);
  const hourOnClock = hour > 12 ? hour - 12 : hour;
  return `${hourOnClock}:${String(minutes % 60).padStart(2, '0')}`;
}

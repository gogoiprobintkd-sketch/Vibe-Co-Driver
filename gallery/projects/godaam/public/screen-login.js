// The sign in screen. Owner and staff use the same screen with their own username and password.

import { html, field } from './dom.js';
import { sendToServer } from './api.js';
import { buildBoxes } from './shelf.js';

// Only a picture. It shows how the shelves work before anyone signs in.
const PICTURE_SHELVES = [
  { status: 'out', quantity: 0, daysLeft: 0, quantityOnTheWay: 24, label: 'Finished' },
  { status: 'low', quantity: 4, daysLeft: 3, quantityOnTheWay: 0, label: '3 days' },
  { status: 'ok', quantity: 30, daysLeft: 16, quantityOnTheWay: 0, label: '16 days' },
];

function buildPicture() {
  const bays = PICTURE_SHELVES.map((shelf) => html('div', { class: `bay bay-${shelf.status}` },
    buildBoxes(shelf),
    html('span', { class: 'bay-label' }, html('span', { class: 'bay-days' }, shelf.label))));
  return html('div', { class: 'rack', 'aria-hidden': 'true' }, html('div', { class: 'bays' }, bays));
}

export function showLoginScreen(onSignedIn) {
  const usernameInput = html('input', {
    type: 'text', autocomplete: 'username', autocapitalize: 'none', required: true,
  });
  const passwordInput = html('input', { type: 'password', autocomplete: 'current-password', required: true });
  const message = html('p', { class: 'message', role: 'alert' });
  const submitButton = html('button', { class: 'button', type: 'submit' }, 'Sign in');

  async function trySignIn(event) {
    event.preventDefault();
    submitButton.disabled = true;
    message.textContent = '';
    try {
      await sendToServer('/api/login', { username: usernameInput.value, password: passwordInput.value });
      await onSignedIn();
    } catch (error) {
      message.textContent = error.message;
      submitButton.disabled = false;
    }
  }

  return html('main', { class: 'login-page' },
    html('div', { class: 'login-words' },
      html('h1', {}, 'Godaam'),
      html('p', {}, 'See what is running out before it runs out.')),
    buildPicture(),
    html('form', { class: 'form', onsubmit: trySignIn },
      field('Username', usernameInput),
      field('Password', passwordInput),
      message,
      submitButton));
}

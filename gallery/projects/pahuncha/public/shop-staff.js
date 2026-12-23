// The "Riders" part of the shop page: add a rider, remove a rider, give a rider a new password,
// and let the owner change their own password.

import { callApi, makeElement, showNotice, signOut } from './common.js';
import { askNewPassword, askYesOrNo } from './dialog.js';

const riderListBox = document.getElementById('rider-list');
const riderForm = document.getElementById('rider-form');
const passwordForm = document.getElementById('password-form');

let afterRidersChange = async () => {};

// Draws the list of riders. Called by shop.js each time the riders are loaded.
export function drawRiders(riders) {
  if (riders.length === 0) {
    riderListBox.replaceChildren(makeElement('div', { className: 'empty' }, 'No riders yet. Add the first one below.'));
    return;
  }
  riderListBox.replaceChildren(...riders.map(makeRiderCard));
}

function makeRiderCard(rider) {
  const passwordButton = makeElement('button', { type: 'button', className: 'quiet' }, 'New password');
  passwordButton.addEventListener('click', () => askForNewRiderPassword(rider));
  const removeButton = makeElement('button', { type: 'button', className: 'danger' }, 'Remove');
  removeButton.addEventListener('click', () => removeRider(rider));
  return makeElement('article', { className: 'card' },
    makeElement('h3', {}, rider.displayName),
    makeElement('p', { className: 'soft' }, `Signs in as ${rider.username}`),
    makeElement('div', { className: 'button-row' }, passwordButton, removeButton));
}

async function askForNewRiderPassword(rider) {
  const newPassword = await askNewPassword(`New password for ${rider.displayName}`, 'At least 8 characters.');
  if (!newPassword) {
    return;
  }
  try {
    await callApi(`/api/riders/${rider.id}/password`, 'POST', { password: newPassword });
    showNotice('rider-message', `Password changed for ${rider.displayName}. They were signed out.`, 'good');
  } catch (error) {
    showNotice('rider-message', error.message);
  }
}

async function removeRider(rider) {
  const sure = await askYesOrNo(`Remove ${rider.displayName}?`, 'They will not be able to sign in.', 'Remove');
  if (!sure) {
    return;
  }
  try {
    await callApi(`/api/riders/${rider.id}/remove`, 'POST');
    showNotice('rider-message', `${rider.displayName} was removed.`, 'good');
    await afterRidersChange();
  } catch (error) {
    showNotice('rider-message', error.message);
  }
}

async function addRider(event) {
  event.preventDefault();
  showNotice('rider-message', '');
  try {
    await callApi('/api/riders', 'POST', {
      displayName: document.getElementById('new-rider-name').value,
      username: document.getElementById('new-rider-username').value,
      password: document.getElementById('new-rider-password').value,
    });
    riderForm.reset();
    showNotice('rider-message', 'Rider added. Tell them their sign-in name and password.', 'good');
    await afterRidersChange();
  } catch (error) {
    showNotice('rider-message', error.message);
  }
}

// After a password change the server signs the owner out, so we go back to the sign-in page.
async function changeOwnPassword(event) {
  event.preventDefault();
  showNotice('password-message', '');
  try {
    await callApi('/api/me/password', 'POST', {
      currentPassword: document.getElementById('current-password').value,
      newPassword: document.getElementById('new-password').value,
    });
    await signOut();
  } catch (error) {
    showNotice('password-message', error.message);
  }
}

// shop.js gives us a function that reloads the riders and the deliveries.
export function startStaffSection(reloadAfterChange) {
  afterRidersChange = reloadAfterChange;
  riderForm.addEventListener('submit', addRider);
  passwordForm.addEventListener('submit', changeOwnPassword);
}

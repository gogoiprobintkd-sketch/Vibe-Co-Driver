// The sign-in page. After a good sign-in, a shop user goes to /shop and a rider goes to /rider.

import { callApi, showNotice } from './common.js';
import { drawStreet } from './street.js';

const form = document.getElementById('login-form');
const submitButton = document.getElementById('submit-button');

function openPageForRole(role) {
  window.location.href = role === 'shop' ? '/shop' : '/rider';
}

async function signIn(event) {
  event.preventDefault();
  showNotice('message', '');
  submitButton.disabled = true;
  try {
    const answer = await callApi('/api/login', 'POST', {
      username: document.getElementById('username').value,
      password: document.getElementById('password').value,
    });
    openPageForRole(answer.role);
  } catch (error) {
    showNotice('message', error.message);
    submitButton.disabled = false;
  }
}

// If they are already signed in, skip this page.
async function skipIfSignedIn() {
  try {
    const currentUser = await callApi('/api/me');
    openPageForRole(currentUser.role);
  } catch {
    // Not signed in, so the form stays.
  }
}

document.getElementById('street').append(drawStreet('picked_up'));
form.addEventListener('submit', signIn);
skipIfSignedIn();

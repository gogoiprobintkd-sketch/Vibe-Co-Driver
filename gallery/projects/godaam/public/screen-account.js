// The Account screen: everyone can change their own password. The owner also manages staff logins here.

import { html, field } from './dom.js';
import { getFromServer, sendToServer } from './api.js';
import { askNewPassword } from './dialog.js';

function buildPasswordForm() {
  const currentInput = html('input', { type: 'password', autocomplete: 'current-password', required: true });
  const newInput = html('input', { type: 'password', autocomplete: 'new-password', minlength: 8, required: true });
  const message = html('p', { class: 'message', role: 'alert' });
  const saveButton = html('button', { class: 'button', type: 'submit' }, 'Change password');

  async function save(event) {
    event.preventDefault();
    saveButton.disabled = true;
    message.textContent = '';
    try {
      await sendToServer('/api/change-password', { currentPassword: currentInput.value, newPassword: newInput.value });
      message.textContent = 'Password changed. Other devices were signed out.';
      currentInput.value = '';
      newInput.value = '';
    } catch (error) {
      message.textContent = error.message;
    }
    saveButton.disabled = false;
  }

  return html('form', { class: 'form', onsubmit: save },
    html('h2', {}, 'Change my password'),
    field('Current password', currentInput),
    field('New password (at least 8 letters)', newInput),
    message,
    saveButton,
  );
}

function buildAddStaffForm(tools) {
  const nameInput = html('input', { type: 'text', maxlength: 40, required: true });
  const usernameInput = html('input', { type: 'text', maxlength: 30, autocapitalize: 'none', required: true });
  const passwordInput = html('input', { type: 'text', minlength: 8, required: true, autocomplete: 'off' });
  const message = html('p', { class: 'message', role: 'alert' });
  const saveButton = html('button', { class: 'button', type: 'submit' }, 'Add staff login');

  async function save(event) {
    event.preventDefault();
    saveButton.disabled = true;
    try {
      await sendToServer('/api/users', {
        name: nameInput.value,
        username: usernameInput.value,
        password: passwordInput.value,
      });
      tools.refresh();
    } catch (error) {
      message.textContent = error.message;
      saveButton.disabled = false;
    }
  }

  return html('form', { class: 'form', onsubmit: save },
    html('h2', {}, 'Add a staff login'),
    html('p', { class: 'hint' }, 'Staff can see stock and write stock in and out. They cannot see buying prices.'),
    field('Name', nameInput),
    field('Username (letters and numbers)', usernameInput),
    field('Password (at least 8 letters, tell them privately)', passwordInput),
    message,
    saveButton,
  );
}

function describeLogin(person) {
  if (person.role === 'owner') {
    return 'Owner';
  }
  return person.active ? 'Staff, can sign in' : 'Staff, turned off';
}

function staffRow(person, tools) {
  const message = html('p', { class: 'message', role: 'status' });

  async function giveNewPassword() {
    const newPassword = await askNewPassword(person.name);
    if (!newPassword) {
      return;
    }
    try {
      await sendToServer(`/api/users/${person.id}/password`, { password: newPassword });
      message.textContent = 'New password saved.';
    } catch (error) {
      message.textContent = error.message;
    }
  }

  async function turnOnOrOff() {
    try {
      await sendToServer(`/api/users/${person.id}/active`, { active: !person.active });
      tools.refresh();
    } catch (error) {
      message.textContent = error.message;
    }
  }

  return html('li', { class: 'order' },
    html('h3', {}, person.name),
    html('p', { class: 'hint' }, `Signs in as ${person.username}. ${describeLogin(person)}.`),
    person.role === 'owner' ? null : html('div', { class: 'button-row' },
      html('button', { class: 'button small secondary', onclick: giveNewPassword }, 'New password'),
      html('button', { class: 'button small secondary', onclick: turnOnOrOff }, person.active ? 'Turn off' : 'Turn on'),
    ),
    message,
  );
}

export async function showAccountScreen(content, user, tools) {
  const parts = [html('div', { class: 'title-row' }, html('h1', {}, 'Account')), buildPasswordForm()];

  if (user.role === 'owner') {
    try {
      const { users } = await getFromServer('/api/users');
      const teamRows = users.map((person) => staffRow(person, tools));
      parts.push(html('h2', { class: 'section-title' }, 'Your team'), html('ul', { class: 'order-list' }, teamRows));
      parts.push(html('div', { class: 'section-title' }, buildAddStaffForm(tools)));
    } catch (error) {
      parts.push(html('p', { class: 'message', role: 'alert' }, error.message));
    }
  }
  content.replaceChildren(...parts);
}

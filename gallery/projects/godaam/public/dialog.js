// A small window that asks one question, in the look of the app.
// Both functions wait for the answer: await askYesOrNo(...) gives true or false.

import { html } from './dom.js';

function openDialog(title, text, yesText, extraInput) {
  const dialog = html('dialog', { 'aria-label': title },
    html('form', { method: 'dialog' },
      html('h2', {}, title),
      html('p', {}, text),
      extraInput,
      html('div', { class: 'button-row' },
        html('button', { class: 'button', value: 'yes' }, yesText),
        html('button', { class: 'button secondary', value: 'no', formnovalidate: true }, 'Go back'))));
  document.body.append(dialog);
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(dialog.returnValue === 'yes');
    });
  });
}

export function askYesOrNo(title, text, yesText) {
  return openDialog(title, text, yesText, null);
}

// Gives back the typed password, or an empty text if they went back.
export async function askNewPassword(personName) {
  const input = html('input', {
    type: 'password', minlength: 8, required: true, autocomplete: 'new-password', 'aria-label': 'New password',
  });
  const saidYes = await openDialog(`New password for ${personName}`, 'At least 8 letters.', 'Save', input);
  return saidYes ? input.value : '';
}

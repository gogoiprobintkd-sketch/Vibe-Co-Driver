// A small window that asks one question, in the look of the app.
// Both functions wait for the answer: await askYesOrNo(...) gives true or false.

import { makeElement } from './common.js';

function openDialog(title, text, answerButtons, extraBox) {
  const dialog = makeElement('dialog', { 'aria-label': title });
  const form = makeElement('form', { method: 'dialog' },
    makeElement('h2', {}, title), makeElement('p', {}, text), extraBox || '',
    makeElement('div', { className: 'two-buttons' }, ...answerButtons));
  dialog.append(form);
  document.body.append(dialog);
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(dialog.returnValue === 'yes');
    });
  });
}

function makeAnswerButtons(yesText) {
  return [
    makeElement('button', { type: 'submit', value: 'no', className: 'quiet', formnovalidate: '' }, 'Go back'),
    makeElement('button', { type: 'submit', value: 'yes' }, yesText),
  ];
}

export function askYesOrNo(title, text, yesText) {
  return openDialog(title, text, makeAnswerButtons(yesText));
}

// Gives back the typed password, or an empty text if they went back.
export async function askNewPassword(title, text) {
  const input = makeElement('input', {
    type: 'password', required: '', minlength: '8', maxlength: '200',
    autocomplete: 'new-password', 'aria-label': 'New password',
  });
  const saidYes = await openDialog(title, text, makeAnswerButtons('Save'), input);
  return saidYes ? input.value : '';
}

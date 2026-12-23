// Sends the tasting form. The server checks everything again, because this page can be skipped.
const form = document.querySelector('#tasting-form');
const message = document.querySelector('#tasting-message');
const button = form.querySelector('button');

export function startTastingForm() {
  form.addEventListener('submit', event => {
    event.preventDefault();
    sendForm();
  });
}

async function sendForm() {
  const details = Object.fromEntries(new FormData(form));
  if (!isFilledIn(details) || button.disabled) return;
  button.disabled = true; // A second press must not send it twice.
  message.textContent = 'Sending…';
  try {
    const answer = await fetch('/api/tasting', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(details),
    });
    const result = await answer.json();
    if (!answer.ok) throw new Error(result.error);
    form.reset();
    message.textContent = `Thank you, ${details.name.trim()}. We will call you to find a day.`;
  } catch (problem) {
    const isOffline = problem instanceof TypeError;
    const offlineWords = 'We could not reach the server. Check your internet and try again.';
    message.textContent = isOffline ? offlineWords : problem.message;
  } finally {
    button.disabled = false;
  }
}

function isFilledIn({ name, phone }) {
  const hasName = name.trim().length >= 2;
  const digits = phone.replace(/\D/g, '');
  const hasPhone = digits.length >= 10 && digits.length <= 15;
  form.elements.name.setAttribute('aria-invalid', String(!hasName));
  form.elements.phone.setAttribute('aria-invalid', String(!hasPhone));
  if (!hasName) return askAgain(form.elements.name, 'Please type your name.');
  if (!hasPhone) return askAgain(form.elements.phone, 'Please type a mobile number with at least 10 digits.');
  return true;
}

function askAgain(box, words) {
  message.textContent = words;
  box.focus();
  return false;
}

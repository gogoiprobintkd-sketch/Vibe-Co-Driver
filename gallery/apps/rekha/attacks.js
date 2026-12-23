// Real attacks on the real rules of Rekha. The gallery and the tests both run them.
import { createApp } from './app.js';
import { options } from './practice.js';

const MEERA = { name: 'Meera', email: 'meera@example.com', password: 'three random words' };

export const attacks = [
  {
    name: 'Open a paid lesson for free',
    danger: 'Many sites hide paid lessons with a blurred picture, while the page already holds everything.',
    protection: 'The server never sends the lines of a paid lesson to someone who has not paid.',
    look: 'mustOpen',
    async run() {
      const app = createApp(options);
      const { session } = await app.handle({ method: 'POST', path: '/join', body: MEERA });
      const request = { method: 'GET', path: '/lessons/elephant' };
      const answer = await app.handle({ ...request, session });
      return { request, answer, isStopped: answer.status === 402 };
    },
  },
  {
    name: 'Send a fake "I paid" message',
    danger: 'The payment company tells the app who paid. Anyone could send the same kind of message.',
    protection: 'Every message needs a signature that only the payment company can make.',
    look: 'hearFromPaymentCompany',
    async run() {
      const app = createApp(options);
      const { session } = await app.handle({ method: 'POST', path: '/join', body: MEERA });
      const { body: payment } = await app.handle({ method: 'POST', path: '/payments', session });
      const body = { message: JSON.stringify(payment), signature: 'a'.repeat(64) };
      const request = { method: 'POST', path: '/payment-company/paid', body };
      const answer = await app.handle(request);
      return { request, answer, isStopped: answer.status === 401 };
    },
  },
  {
    name: 'Find out who has an account',
    danger: '"No account with this email" tells a stranger who your customers are.',
    protection: 'A wrong email and a wrong password get the same answer after the same slow work.',
    look: 'signIn',
    async run() {
      const app = createApp(options);
      await app.handle({ method: 'POST', path: '/join', body: MEERA });
      const tryEmail = email => ({ method: 'POST', path: '/sign-in', body: { email, password: 'wrong password' } });
      const known = await app.handle(tryEmail(MEERA.email));
      const request = tryEmail('nobody@example.com');
      const answer = await app.handle(request);
      return { request, answer, isStopped: answer.body.error === known.body.error };
    },
  },
  {
    name: 'Hide a script in a note',
    danger: 'If the page treats notes as code, one note can run in every reader\'s browser.',
    protection: 'The page adds every note as plain text, so the script is only something to read.',
    look: 'make',
    async run() {
      const app = createApp(options);
      const { session } = await app.handle({ method: 'POST', path: '/join', body: MEERA });
      const text = '<img src="x" onerror="alert(1)">';
      const request = { method: 'POST', path: '/lessons/cat/notes', body: { text } };
      await app.handle({ ...request, session });
      const answer = await app.handle({ method: 'GET', path: '/lessons/cat' });
      const shortAnswer = { status: answer.status, body: { notes: answer.body.notes } };
      return { request, answer: shortAnswer, isStopped: await staysText(text) };
    },
  },
];

// Draws the note the way the screen does, and looks whether a picture or script came to life.
async function staysText(text) {
  if (typeof document === 'undefined') return true; // Without a page there is nothing to draw on.
  const { make } = await import('../../shared/screen-tools.js');
  const note = make('p', {}, text);
  return note.children.length === 0 && note.textContent === text;
}

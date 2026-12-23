// Real attacks on the real rules of Kesh. The gallery and the tests both run them.
import { createApp, nextDays } from './app.js';

const MEERA = '9876543210';
const STRANGER = '9123456780';
const NOON = 12 * 60;

// A salon with nobody in it. "messages" remembers the last text sent to each phone.
function openSalon() {
  const messages = new Map();
  const app = createApp({ sendMessage: (phone, text) => messages.set(phone, text) });
  const tomorrow = nextDays(Date.now())[1];
  return { app, messages, tomorrow };
}

async function signIn({ app, messages }, phone) {
  await app.handle({ method: 'POST', path: '/code', body: { phone } });
  const code = messages.get(phone).slice(0, 6);
  const { session } = await app.handle({ method: 'POST', path: '/sign-in', body: { phone, code } });
  return session;
}

export const attacks = [
  {
    name: 'Cancel someone else\'s haircut',
    danger: 'If the app only checks that you are signed in, any customer can cancel every booking.',
    protection: 'It looks for a booking with this number and this owner. Both must fit.',
    look: 'cancel',
    async run() {
      const salon = openSalon();
      const meera = await signIn(salon, MEERA);
      const stranger = await signIn(salon, STRANGER);
      const body = { serviceId: 'cut', day: salon.tomorrow, start: NOON };
      const booked = await salon.app.handle({ method: 'POST', path: '/bookings', body, session: meera });
      const request = { method: 'POST', path: `/bookings/${booked.body.id}/cancel` };
      const answer = await salon.app.handle({ ...request, session: stranger });
      return { request, answer, isStopped: answer.status === 404 };
    },
  },
  {
    name: 'Book one chair twice',
    danger: 'Two people press Book at the same moment, and both come to the salon.',
    protection: 'It checks and saves in one go. The second person hears that the time is gone.',
    look: 'book',
    async run() {
      const salon = openSalon();
      const meera = await signIn(salon, MEERA);
      const stranger = await signIn(salon, STRANGER);
      const body = { serviceId: 'cut', day: salon.tomorrow, start: NOON };
      const request = { method: 'POST', path: '/bookings', body };
      const answers = await Promise.all([
        salon.app.handle({ ...request, session: meera }),
        salon.app.handle({ ...request, session: stranger }),
      ]);
      const booked = answers.filter(answer => answer.status === 200).length;
      return { request, answer: answers[1], isStopped: booked === 1 };
    },
  },
  {
    name: 'Slip in during a long booking',
    danger: 'Checking only the start time lets a 12:30 haircut land inside a 90-minute colour.',
    protection: 'It compares the whole time of both bookings, from start to end.',
    look: 'isTimeFree',
    async run() {
      const salon = openSalon();
      const meera = await signIn(salon, MEERA);
      const colour = { serviceId: 'colour', day: salon.tomorrow, start: NOON };
      await salon.app.handle({ method: 'POST', path: '/bookings', body: colour, session: meera });
      const body = { serviceId: 'cut', day: salon.tomorrow, start: NOON + 30 };
      const request = { method: 'POST', path: '/bookings', body };
      const answer = await salon.app.handle({ ...request, session: meera });
      return { request, answer, isStopped: answer.status === 409 };
    },
  },
  {
    name: 'Guess the 6-digit code',
    danger: 'There are only a million codes. Without a limit, a program finds the right one.',
    protection: 'A code allows 5 tries, works for 10 minutes, and works only once.',
    look: 'signIn',
    async run() {
      const salon = openSalon();
      await salon.app.handle({ method: 'POST', path: '/code', body: { phone: MEERA } });
      const rightCode = salon.messages.get(MEERA).slice(0, 6);
      const wrongCode = rightCode === '000000' ? '111111' : '000000';
      const tryCode = code => ({ method: 'POST', path: '/sign-in', body: { phone: MEERA, code } });
      for (let guess = 1; guess <= 5; guess++) await salon.app.handle(tryCode(wrongCode));
      const request = tryCode(rightCode); // Even the right code is refused now.
      const answer = await salon.app.handle(request);
      return { request, answer, isStopped: answer.status === 401 };
    },
  },
  {
    name: 'Run up the SMS bill',
    danger: 'A stranger can press "Send code" a thousand times, and the salon pays for each one.',
    protection: 'Three codes an hour for each phone. A live app also limits each visitor and the whole day.',
    look: 'sendCode',
    async run() {
      const salon = openSalon();
      const request = { method: 'POST', path: '/code', body: { phone: MEERA } };
      for (let message = 1; message <= 3; message++) await salon.app.handle(request);
      const answer = await salon.app.handle(request);
      return { request, answer, isStopped: answer.status === 429 };
    },
  },
];

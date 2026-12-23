// Real attacks on the real rules of Hisaab. The gallery and the tests both run them.
import { createApp } from './app.js';

// Two trips that know nothing about each other.
async function startTwoTrips() {
  const app = createApp();
  const goa = await startTrip(app, 'Goa', 'Asha');
  const ooty = await startTrip(app, 'Ooty', 'Kabir');
  return { app, goa, ooty };
}

async function startTrip(app, tripName, yourName) {
  const { session } = await app.handle({ method: 'POST', path: '/trips', body: { tripName, yourName } });
  const { body: trip } = await app.handle({ method: 'GET', path: '/trip', session });
  return { session, trip };
}

function dinnerFor(personIds, amountInPaise) {
  const body = { what: 'Dinner', amountInPaise, paidBy: personIds[0], sharedBy: personIds };
  return { method: 'POST', path: '/spends', body };
}

export const attacks = [
  {
    name: 'Look at another group\'s trip',
    danger: 'If the address holds the trip number, changing the number opens a stranger\'s trip.',
    protection: 'The app never asks which trip you want. Your session already belongs to exactly one.',
    look: 'showTrip',
    async run() {
      const { app, goa, ooty } = await startTwoTrips();
      const request = { method: 'GET', path: '/trip', body: { inviteCode: goa.trip.inviteCode } };
      const answer = await app.handle({ ...request, session: ooty.session });
      const { name, spends } = answer.body;
      return { request, answer: { status: answer.status, body: { name, spends } }, isStopped: name === 'Ooty' };
    },
  },
  {
    name: 'Make a stranger owe money',
    danger: 'The app could add a cost to someone who is not even on your trip.',
    protection: 'Everybody in a spend must be on this trip. Otherwise nothing is saved.',
    look: 'findPerson',
    async run() {
      const { app, goa, ooty } = await startTwoTrips();
      const request = dinnerFor([ooty.trip.yourId, goa.trip.yourId], 100000);
      const answer = await app.handle({ ...request, session: ooty.session });
      return { request, answer, isStopped: answer.status === 400 };
    },
  },
  {
    name: 'Enter minus 5,000 rupees',
    danger: 'A negative amount turns the debts around, and the person who should pay gets paid.',
    protection: 'An amount must be a whole number of paise above zero.',
    look: 'readAmount',
    async run() {
      const { app, ooty } = await startTwoTrips();
      const request = dinnerFor([ooty.trip.yourId], -500000);
      const answer = await app.handle({ ...request, session: ooty.session });
      return { request, answer, isStopped: answer.status === 400 };
    },
  },
  {
    name: 'Remove a friend\'s spend',
    danger: 'Someone who owes money could quietly delete the bill.',
    protection: 'Only the person who added a spend can remove it.',
    look: 'removeSpend',
    async run() {
      const { app, goa } = await startTwoTrips();
      await app.handle({ ...dinnerFor([goa.trip.yourId], 100000), session: goa.session });
      const body = { inviteCode: goa.trip.inviteCode, yourName: 'Zoya' };
      const zoya = await app.handle({ method: 'POST', path: '/join', body });
      const { body: trip } = await app.handle({ method: 'GET', path: '/trip', session: zoya.session });
      const request = { method: 'POST', path: `/spends/${trip.spends[0].id}/remove` };
      const answer = await app.handle({ ...request, session: zoya.session });
      return { request, answer, isStopped: answer.status === 403 };
    },
  },
  {
    name: 'Lose a paisa',
    danger: '100 rupees for 3 people does not divide evenly. Careless apps lose the leftover.',
    protection: 'Money is counted in whole paise, and the leftover goes to the first person.',
    look: 'splitEvenly',
    async run() {
      const { app, goa } = await startTwoTrips();
      for (const yourName of ['Zoya', 'Kabir']) {
        const body = { inviteCode: goa.trip.inviteCode, yourName };
        await app.handle({ method: 'POST', path: '/join', body });
      }
      const { body: before } = await app.handle({ method: 'GET', path: '/trip', session: goa.session });
      const request = dinnerFor(before.people.map(person => person.id), 10000);
      await app.handle({ ...request, session: goa.session });
      const { body: after } = await app.handle({ method: 'GET', path: '/trip', session: goa.session });
      const shares = after.spends[0].shares.map(share => share.amountInPaise);
      const total = shares.reduce((sum, share) => sum + share, 0);
      return { request, answer: { status: 200, body: { sharesInPaise: shares, total } }, isStopped: total === 10000 };
    },
  },
];

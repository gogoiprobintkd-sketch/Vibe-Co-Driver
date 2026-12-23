// Real attacks on the real rules of Dabba. The gallery runs them when you press a button,
// and test/gallery.test.mjs runs them before every release.
import { createApp } from './app.js';
import { options } from './practice.js';

const LUNCH = {
  key: 'first-order-key',
  name: 'Meera',
  phone: '9876543210',
  address: '12 Lake Road',
  cart: [{ dishId: 'paneer', quantity: 1 }],
};
const PRICE_OF_LUNCH = 17000; // Paneer 140 rupees and delivery 30 rupees, in paise.

export const attacks = [
  {
    name: 'Pay 1 rupee for lunch',
    danger: 'The browser belongs to the visitor. They can change any number the page sends.',
    protection: 'The kitchen takes only the dish and the quantity, and works out the price from its own menu.',
    look: 'readCart',
    async run() {
      const app = createApp(options);
      const cheapCart = [{ dishId: 'paneer', quantity: 1, priceInPaise: 100 }];
      const request = { method: 'POST', path: '/orders', body: { ...LUNCH, cart: cheapCart, totalInPaise: 100 } };
      const { body } = await app.handle(request);
      const answer = await app.handle({ method: 'GET', path: '/orders/' + body.id });
      return { request, answer, isStopped: answer.body.totalInPaise === PRICE_OF_LUNCH };
    },
  },
  {
    name: 'Read everyone\'s address',
    danger: 'Hiding the kitchen page is not enough. Anyone can type its address.',
    protection: 'The rule checks for a signed-in owner before it touches any order.',
    look: 'mustBeOwner',
    async run() {
      const app = createApp(options);
      await app.handle({ method: 'POST', path: '/orders', body: LUNCH });
      const request = { method: 'GET', path: '/owner/orders' };
      const answer = await app.handle(request);
      return { request, answer, isStopped: answer.status === 401 };
    },
  },
  {
    name: 'Open the next customer\'s order',
    danger: 'If orders are numbered 1, 2, 3, a stranger can count through them.',
    protection: 'Each order has a long random name. Even with the link, phone and address stay hidden.',
    look: 'showOrder',
    async run() {
      const app = createApp(options);
      await app.handle({ method: 'POST', path: '/orders', body: LUNCH });
      const request = { method: 'GET', path: '/orders/1' };
      const answer = await app.handle(request);
      return { request, answer, isStopped: answer.status === 404 };
    },
  },
  {
    name: 'Press Order twice',
    danger: 'On a slow phone people press again. The kitchen would cook two lunches.',
    protection: 'Both presses carry the same key, so the second one gets the first order back.',
    look: 'placeOrder',
    async run() {
      const app = createApp(options);
      const request = { method: 'POST', path: '/orders', body: LUNCH };
      const first = await app.handle(request);
      const answer = await app.handle(request);
      return { request, answer, isStopped: first.body.id === answer.body.id };
    },
  },
  {
    name: 'Guess the kitchen password',
    danger: 'A program can try thousands of passwords in a minute.',
    protection: 'After 5 wrong tries the door stays shut for 15 minutes.',
    look: 'signInOwner',
    async run() {
      const app = createApp(options);
      const request = { method: 'POST', path: '/owner/sign-in', body: { password: 'guess' } };
      for (let guess = 1; guess <= 5; guess++) await app.handle(request);
      const answer = await app.handle(request);
      return { request, answer, isStopped: answer.status === 429 };
    },
  },
];

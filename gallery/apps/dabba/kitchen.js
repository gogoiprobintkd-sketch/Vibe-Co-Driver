// The owner's screens of Dabba: sign in, see every order, move it to the next step.
// Anyone can open this file. That is fine, because app.js checks the owner before it answers.
import { isDemo } from '../../shared/ask-app.js';
import { make, makeField, rupees, runOnce, showScreen } from '../../shared/screen-tools.js';

export function showKitchenSignIn(ask, goBack) {
  const button = make('button', { class: 'main-button' }, 'Open the kitchen');
  const form = make('form', {},
    makeField({ label: 'Kitchen password', name: 'password', type: 'password', autocomplete: 'current-password' }),
    isDemo && make('p', {}, 'For practice, use: practice-kitchen'),
    button);
  form.addEventListener('submit', event => {
    event.preventDefault();
    runOnce(button, async () => {
      await ask('POST', '/owner/sign-in', { password: new FormData(form).get('password') });
      await showOrders(ask, goBack);
    });
  });
  showScreen(
    make('button', { class: 'quiet', onclick: goBack }, 'Back to the menu'),
    make('h1', { class: 'small-title' }, 'Only for the cook'),
    form);
}

async function showOrders(ask, goBack) {
  const { orders, statuses } = await ask('GET', '/owner/orders');
  const nothingYet = make('p', {}, 'No orders yet. New ones appear here. Place one from the menu to try it.');
  showScreen(
    make('button', { class: 'quiet', onclick: goBack }, 'Back to the menu'),
    make('h1', { class: 'small-title' }, 'Today\'s orders'),
    orders.length === 0 ? nothingYet : make('ul', { class: 'orders' }, orders.map(drawOrder)),
    make('button', { class: 'quiet', onclick: () => showOrders(ask, goBack) }, 'Look for new orders'));

  function drawOrder(order) {
    const nextStatus = statuses[statuses.indexOf(order.status) + 1];
    const button = nextStatus && make('button', { class: 'main-button' }, `Mark as: ${nextStatus}`);
    button?.addEventListener('click', () => runOnce(button, async () => {
      await ask('POST', `/owner/orders/${order.id}/status`, { status: nextStatus });
      await showOrders(ask, goBack);
    }));
    return make('li', { class: 'order' },
      make('p', { class: 'price' }, `${order.status}, ${rupees(order.totalInPaise)}`),
      make('p', {}, order.lines.map(line => `${line.quantity} × ${line.name}`).join(', ')),
      make('p', {}, `${order.name}, ${order.address}`),
      make('a', { href: 'tel:+91' + order.phone }, 'Call ' + order.phone),
      button);
  }
}

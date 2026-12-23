// The customer's screens of Dabba: choose dishes, give your address, follow the order.
// Prices shown here are only for reading. The real total comes from app.js.
import { createApp } from './app.js';
import * as practice from './practice.js';
import { drawDish, drawThali } from './food-pictures.js';
import { showKitchenSignIn } from './kitchen.js';
import { createAsk } from '../../shared/ask-app.js';
import { make, makeField, rupees, runOnce, showScreen } from '../../shared/screen-tools.js';

const MOST_OF_ONE_DISH = 10;

const ask = await createAsk(createApp, practice);
const cart = new Map(); // Which dish, and how many.
let menu = null;
let orderKey = crypto.randomUUID(); // The same key for a repeated press. A new one after each order.

const idInLink = new URLSearchParams(location.hash.slice(1)).get('order');
if (idInLink) await followOrder(idInLink);
else await showMenu();

async function showMenu() {
  try {
    menu ??= await ask('GET', '/menu');
  } catch (problem) {
    const tryAgain = make('button', { class: 'main-button', onclick: showMenu }, 'Try again');
    return showScreen(make('h1', {}, 'The menu did not open'), make('p', {}, problem.message), tryAgain);
  }
  drawMenu();
}

function drawMenu() {
  const chosen = menu.dishes.filter(dish => cart.has(dish.id));
  const scrolledTo = window.scrollY;
  showScreen(
    make('header', { class: 'top' },
      make('h1', {}, 'Dabba'),
      make('button', { class: 'quiet', onclick: () => showKitchenSignIn(ask, showMenu) }, 'Kitchen')),
    make('div', { class: 'plate' }, drawThali(chosen.map(dish => dish.id)), describeThali(chosen)),
    make('ul', { class: 'menu' }, menu.dishes.map(drawMenuLine)),
    chosen.length > 0 && drawTotal(chosen),
  );
  window.scrollTo(0, scrolledTo);
}

function describeThali(chosen) {
  const isEmpty = chosen.length === 0;
  const words = isEmpty ? 'Your thali is empty. Pick a dish to fill it.' : 'Cooked at home, at your door by 1.';
  return make('p', { class: 'plate-words' }, words);
}

function drawMenuLine(dish) {
  const quantity = cart.get(dish.id) ?? 0;
  return make('li', { class: 'menu-line' },
    drawDish(dish.id),
    make('div', { class: 'dish-words' },
      make('h2', {}, dish.name),
      make('p', {}, dish.about),
      make('p', { class: 'price' }, rupees(dish.priceInPaise))),
    drawQuantity(dish, quantity));
}

function drawQuantity(dish, quantity) {
  if (quantity === 0) {
    const add = { class: 'add', onclick: () => changeQuantity(dish, 1), 'aria-label': `Add ${dish.name}` };
    return make('button', add, 'Add');
  }
  return make('div', { class: 'quantity' },
    make('button', { onclick: () => changeQuantity(dish, -1), 'aria-label': `One less ${dish.name}` }, '−'),
    make('span', { 'aria-live': 'polite' }, String(quantity)),
    make('button', { onclick: () => changeQuantity(dish, 1), 'aria-label': `One more ${dish.name}` }, '+'));
}

function changeQuantity(dish, change) {
  const quantity = Math.min((cart.get(dish.id) ?? 0) + change, MOST_OF_ONE_DISH);
  if (quantity > 0) cart.set(dish.id, quantity);
  else cart.delete(dish.id);
  drawMenu();
}

function drawTotal(chosen) {
  return make('div', { class: 'total' },
    make('p', {}, `${rupees(totalOf(chosen))}`, make('small', {}, ` with ${rupees(menu.deliveryInPaise)} delivery`)),
    make('button', { class: 'main-button', onclick: showAddress }, 'Choose address'));
}

function totalOf(chosen) {
  let total = menu.deliveryInPaise;
  for (const dish of chosen) total += dish.priceInPaise * cart.get(dish.id);
  return total;
}

function showAddress() {
  const chosen = menu.dishes.filter(dish => cart.has(dish.id));
  const button = make('button', { class: 'main-button' }, `Order lunch, ${rupees(totalOf(chosen))}`);
  const form = make('form', {},
    makeField({ label: 'Your name', name: 'name', autocomplete: 'name', required: true }),
    makeField({ label: 'Mobile number', name: 'phone', type: 'tel', autocomplete: 'tel', required: true }),
    makeField({ label: 'Flat, street, area', name: 'address', autocomplete: 'street-address', required: true }),
    make('p', {}, 'You pay the rider, in cash or by UPI.'),
    button);
  form.addEventListener('submit', event => {
    event.preventDefault();
    runOnce(button, () => placeOrder(new FormData(form)));
  });
  showScreen(
    make('button', { class: 'quiet', onclick: showMenu }, 'Back to the menu'),
    make('h1', { class: 'small-title' }, 'Where should lunch go?'),
    form);
}

async function placeOrder(details) {
  const lines = [...cart].map(([dishId, quantity]) => ({ dishId, quantity }));
  const { id } = await ask('POST', '/orders', { ...Object.fromEntries(details), key: orderKey, cart: lines });
  orderKey = crypto.randomUUID();
  cart.clear();
  history.replaceState(null, '', '#order=' + id);
  await followOrder(id);
}

async function followOrder(id) {
  const newOrder = make('button', { class: 'quiet', onclick: startAgain }, 'Order something else');
  try {
    const order = await ask('GET', '/orders/' + encodeURIComponent(id));
    const current = order.statuses.indexOf(order.status);
    showScreen(
      make('h1', { class: 'small-title' }, `Thank you, ${order.name}. The kitchen has your order.`),
      make('ol', { class: 'steps' }, order.statuses.map((status, index) => {
        const isReached = index <= current;
        return make('li', { class: isReached && 'reached', 'aria-current': index === current && 'step' }, status);
      })),
      make('ul', { class: 'receipt' },
        order.lines.map(line => make('li', {}, `${line.quantity} × ${line.name}`)),
        make('li', { class: 'receipt-total' }, `Pay the rider ${rupees(order.totalInPaise)}`)),
      make('button', { class: 'main-button', onclick: () => followOrder(id) }, 'Check again'),
      newOrder);
  } catch (problem) {
    showScreen(make('h1', { class: 'small-title' }, 'No order here'), make('p', {}, problem.message), newOrder);
  }
}

function startAgain() {
  history.replaceState(null, '', location.pathname + location.search);
  showMenu();
}

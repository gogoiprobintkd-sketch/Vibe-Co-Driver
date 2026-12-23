// Dabba: the rules for ordering a home-cooked lunch.
// Every order, price and status passes through this file. The screens can only ask.
import {
  createHandler, createLimit, isSameSecret, newSecretId, readPhone, readText, Refusal,
} from '../../shared/app-tools.js';

const DELIVERY_IN_PAISE = 3000;
const MOST_OF_ONE_DISH = 10;
const STATUSES = ['New', 'Cooking', 'On the way', 'Delivered'];

const MENU = [
  { id: 'dal', name: 'Dal tadka', about: 'Yellow lentils, garlic, cumin', priceInPaise: 9000 },
  { id: 'paneer', name: 'Paneer butter masala', about: 'Soft paneer in tomato gravy', priceInPaise: 14000 },
  { id: 'bhindi', name: 'Bhindi fry', about: 'Crisp okra with dry spices', priceInPaise: 10000 },
  { id: 'rice', name: 'Jeera rice', about: 'Basmati with cumin', priceInPaise: 7000 },
  { id: 'roti', name: 'Roti, 3 pieces', about: 'Whole wheat, a little ghee', priceInPaise: 4500 },
  { id: 'kheer', name: 'Rice kheer', about: 'Cardamom and almonds', priceInPaise: 8000 },
];

export function createApp({ ownerPassword, now = Date.now }) {
  const orders = new Map();
  const ownerSessions = new Set();
  const countOwnerTry = createLimit({
    tries: 5, minutes: 15, now, message: 'Too many wrong passwords. Try again in 15 minutes.',
  });

  function showMenu() {
    return { body: { dishes: MENU, deliveryInPaise: DELIVERY_IN_PAISE } };
  }

  function placeOrder({ body }) {
    // The page makes one key for each order. The same key again means a double click, not a second lunch.
    const key = readText(body.key, { name: 'Order key', longest: 100 });
    const sameOrder = [...orders.values()].find(order => order.key === key);
    if (sameOrder) return { body: { id: sameOrder.id } };

    const lines = readCart(body.cart);
    const order = {
      id: newSecretId(), // Also the private link of the customer, so nobody must be able to guess it.
      key,
      lines,
      totalInPaise: addUp(lines) + DELIVERY_IN_PAISE,
      name: readText(body.name, { name: 'Your name', longest: 60 }),
      phone: readPhone(body.phone),
      address: readText(body.address, { name: 'Address', longest: 200 }),
      status: STATUSES[0],
      placedAt: now(),
    };
    orders.set(order.id, order);
    return { body: { id: order.id } };
  }

  // Whoever has the private link sees the order, but not the phone number and address.
  function showOrder({ id }) {
    const order = orders.get(id);
    if (!order) throw new Refusal(404, 'We cannot find this order.');
    const { lines, totalInPaise, status, name } = order;
    return { body: { lines, totalInPaise, status, name, statuses: STATUSES } };
  }

  function signInOwner({ body }) {
    countOwnerTry('owner');
    if (!isSameSecret(body.password, ownerPassword)) throw new Refusal(401, 'This password is not right.');
    const session = newSecretId();
    ownerSessions.add(session);
    return { session, body: { ok: true } };
  }

  function showAllOrders({ session }) {
    mustBeOwner(session);
    const newestFirst = [...orders.values()].reverse();
    return { body: { orders: newestFirst.map(({ key, ...order }) => order), statuses: STATUSES } };
  }

  function changeStatus({ id, body, session }) {
    mustBeOwner(session);
    const order = orders.get(id);
    if (!order) throw new Refusal(404, 'We cannot find this order.');
    if (!STATUSES.includes(body.status)) throw new Refusal(400, 'This is not a status we know.');
    order.status = body.status;
    return { body: { ok: true } };
  }

  function mustBeOwner(session) {
    if (!ownerSessions.has(session)) throw new Refusal(401, 'Only the kitchen can see this. Please sign in.');
  }

  const handle = createHandler({
    'GET /menu': showMenu,
    'POST /orders': placeOrder,
    'GET /orders/:id': showOrder,
    'POST /owner/sign-in': signInOwner,
    'GET /owner/orders': showAllOrders,
    'POST /owner/orders/:id/status': changeStatus,
  });
  return { handle };
}

// We take only the dish and the quantity from the browser. Name and price come from our own menu.
function readCart(cart) {
  if (!Array.isArray(cart) || cart.length === 0) throw new Refusal(400, 'Choose at least one dish.');
  if (cart.length > MENU.length) throw new Refusal(400, 'This order has too many lines.');
  return cart.map(line => {
    const dish = MENU.find(dish => dish.id === line?.dishId);
    if (!dish) throw new Refusal(400, 'One of these dishes is not on the menu today.');
    const isGoodQuantity = Number.isInteger(line.quantity) && line.quantity >= 1 && line.quantity <= MOST_OF_ONE_DISH;
    if (!isGoodQuantity) throw new Refusal(400, `Choose 1 to ${MOST_OF_ONE_DISH} of each dish.`);
    return { dishId: dish.id, name: dish.name, quantity: line.quantity, priceInPaise: dish.priceInPaise };
  });
}

function addUp(lines) {
  let total = 0;
  for (const line of lines) total += line.priceInPaise * line.quantity;
  return total;
}

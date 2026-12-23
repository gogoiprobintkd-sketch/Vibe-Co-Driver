// The cart page: shows what the customer chose, lets them change quantities, and shows the total.
import { callApi } from './api.js';
import { getCart, setQuantity, removeFromCart } from './cart.js';
import { makeElement, showInside, formatMoney } from './dom.js';

// Works out the money for the cart. The server does the same sum again at checkout.
export function calculateTotals(cartRows, delivery) {
  const itemsTotal = cartRows.reduce((sum, row) => sum + row.product.price * row.quantity, 0);
  const deliveryFee = itemsTotal >= delivery.freeFrom ? 0 : delivery.fee;
  return { itemsTotal, deliveryFee, grandTotal: itemsTotal + deliveryFee };
}

// Joins the saved cart lines with the live product list, and drops products that are gone.
export function matchCartToProducts(products) {
  const rows = [];
  for (const line of getCart()) {
    const product = products.find(candidate => candidate.id === line.productId);
    if (product) {
      rows.push({ product, quantity: Math.min(line.quantity, Math.max(product.stock, 1)) });
    }
  }
  return rows;
}

function summaryRow(label, value, extraClass = '') {
  return makeElement('div', { class: `summary-row ${extraClass}` },
    makeElement('span', {}, label),
    makeElement('span', {}, value)
  );
}

export function totalsBox(totals) {
  const deliveryText = totals.deliveryFee === 0 ? 'Free' : formatMoney(totals.deliveryFee);
  return makeElement('div', {},
    summaryRow('Items', formatMoney(totals.itemsTotal)),
    summaryRow('Delivery', deliveryText),
    summaryRow('You pay at the door', formatMoney(totals.grandTotal), 'total')
  );
}

function removeButton(row, redraw) {
  function removeThisLine() {
    removeFromCart(row.product.id);
    redraw();
  }
  return makeElement('button', { class: 'button secondary small', onclick: removeThisLine }, 'Remove');
}

function cartLine(row, redraw) {
  const quantityInput = makeElement('input', {
    type: 'number', min: 1, max: Math.min(row.product.stock, 20), value: row.quantity,
    'aria-label': `Quantity of ${row.product.name}`,
    onchange: event => {
      setQuantity(row.product.id, Number(event.target.value));
      redraw();
    },
  });
  return makeElement('div', { class: 'cart-line' },
    makeElement('img', { src: row.product.imageUrl, alt: '', width: 112, height: 112 }),
    makeElement('div', {},
      makeElement('a', { href: `#/product/${row.product.id}` }, row.product.name),
      makeElement('div', { class: 'muted' }, `${formatMoney(row.product.price)} each`),
      makeElement('div', { class: 'line-controls' }, quantityInput, removeButton(row, redraw))
    ),
    makeElement('strong', { class: 'line-total' }, formatMoney(row.product.price * row.quantity))
  );
}

function freeDeliveryHint(missingRupees) {
  if (missingRupees <= 0) {
    return null;
  }
  return makeElement('p', {}, `Add ${formatMoney(missingRupees)} more and delivery is free.`);
}

export async function cartPage(container) {
  const { products, delivery } = await callApi('GET', '/api/products');
  const redraw = () => cartPage(container);
  const rows = matchCartToProducts(products);
  if (rows.length === 0) {
    showInside(container,
      makeElement('h1', {}, 'Your cart'),
      makeElement('div', { class: 'empty-state' },
        makeElement('p', {}, 'Your cart is empty.'),
        makeElement('a', { class: 'button', href: '#/' }, 'Start shopping')
      )
    );
    return;
  }
  const hasSoldOutItem = rows.some(row => row.product.stock === 0);
  const totals = calculateTotals(rows, delivery);
  const checkoutAddress = hasSoldOutItem ? '#/cart' : '#/checkout';
  showInside(container,
    makeElement('h1', {}, 'Your cart'),
    makeElement('div', { class: 'two-columns' },
      makeElement('div', {}, rows.map(row => cartLine(row, redraw))),
      makeElement('aside', { class: 'summary' },
        makeElement('h2', {}, 'Your order'),
        totalsBox(totals),
        freeDeliveryHint(delivery.freeFrom - totals.itemsTotal),
        hasSoldOutItem ? makeElement('p', { class: 'message error' }, 'Remove sold out items to continue.') : null,
        makeElement('a', { class: 'button', href: checkoutAddress }, 'Go to checkout')
      )
    )
  );
}

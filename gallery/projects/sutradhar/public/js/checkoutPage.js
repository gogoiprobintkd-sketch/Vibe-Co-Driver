// The checkout page: the customer types their address and places a cash-on-delivery order.
import { callApi } from './api.js';
import { getCart, emptyCart } from './cart.js';
import { calculateTotals, matchCartToProducts, totalsBox } from './cartPage.js';
import { orderView } from './orderView.js';
import { makeElement, showInside, messageBox } from './dom.js';

function textField(id, label, attributes = {}) {
  const input = makeElement('input', { id, name: id, required: true, ...attributes });
  return makeElement('div', { class: 'field' }, makeElement('label', { for: id }, label), input);
}

function noteField() {
  const input = makeElement('input', { id: 'note', name: 'note', maxlength: 200 });
  const label = makeElement('label', { for: 'note' }, 'Note for us (optional)');
  return makeElement('div', { class: 'field' }, label, input);
}

function readForm(form) {
  const values = Object.fromEntries(new FormData(form));
  const items = getCart().map(line => ({ productId: line.productId, quantity: line.quantity }));
  return { ...values, items };
}

function buildForm(onSubmit) {
  return makeElement('form', { onsubmit: onSubmit },
    makeElement('h2', {}, 'Delivery details'),
    textField('customerName', 'Full name', { autocomplete: 'name', maxlength: 80 }),
    textField('customerPhone', 'Mobile number', {
      type: 'tel', inputmode: 'numeric', autocomplete: 'tel', placeholder: '10 digit number', maxlength: 20,
    }),
    textField('addressLine', 'Address (house, street, area)', { autocomplete: 'street-address', maxlength: 200 }),
    makeElement('div', { class: 'field-row' },
      textField('city', 'City', { autocomplete: 'address-level2', maxlength: 60 }),
      textField('pincode', 'Pincode', {
        inputmode: 'numeric', autocomplete: 'postal-code', pattern: '[1-9][0-9]{5}',
        maxlength: 6, title: '6 digit pincode',
      })
    ),
    noteField(),
    makeElement('p', { class: 'message info' }, 'You pay cash when the order arrives.'),
    makeElement('div', { id: 'form-message' }),
    makeElement('button', { class: 'button', type: 'submit', id: 'place-order' }, 'Place order')
  );
}

function describeRow(row) {
  return makeElement('li', {}, `${row.quantity} × ${row.product.name}`);
}

function showConfirmation(container, order) {
  showInside(container,
    makeElement('h1', {}, 'Thank you. Your order is placed.'),
    messageBox('success', 'Save this order code. With it and your phone number you can track the order.'),
    orderView(order),
    makeElement('p', {},
      makeElement('a', { class: 'button', href: '#/' }, 'Continue shopping'),
      ' ',
      makeElement('a', { class: 'button secondary', href: '#/track' }, 'Track an order')
    )
  );
}

export async function checkoutPage(container) {
  const { products, delivery } = await callApi('GET', '/api/products');
  const rows = matchCartToProducts(products);
  const hasProblem = rows.length === 0 || rows.some(row => row.product.stock === 0);
  if (hasProblem) {
    showInside(container,
      makeElement('h1', {}, 'Checkout'),
      messageBox('error', 'Your cart is empty or has a sold out item.'),
      makeElement('a', { class: 'button', href: '#/cart' }, 'Back to cart')
    );
    return;
  }

  async function submitOrder(event) {
    event.preventDefault();
    const form = event.target;
    const button = form.querySelector('#place-order');
    const messageArea = form.querySelector('#form-message');
    button.disabled = true;
    button.textContent = 'Placing order...';
    try {
      const { order } = await callApi('POST', '/api/orders', readForm(form));
      emptyCart();
      showConfirmation(container, order);
      window.scrollTo(0, 0);
    } catch (error) {
      showInside(messageArea, messageBox('error', error.message));
      button.disabled = false;
      button.textContent = 'Place order';
    }
  }

  showInside(container,
    makeElement('h1', {}, 'Checkout'),
    makeElement('div', { class: 'two-columns' },
      buildForm(submitOrder),
      makeElement('aside', { class: 'summary' },
        makeElement('h2', {}, 'Your order'),
        makeElement('ul', { class: 'item-list' }, rows.map(describeRow)),
        totalsBox(calculateTotals(rows, delivery)),
        makeElement('p', {}, makeElement('a', { href: '#/cart' }, 'Change cart'))
      )
    )
  );
}

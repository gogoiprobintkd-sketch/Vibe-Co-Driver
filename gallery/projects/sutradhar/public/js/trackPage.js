// The "Track order" page. The customer types the order code and the phone number used at checkout.
import { callApi } from './api.js';
import { orderView } from './orderView.js';
import { makeElement, showInside, messageBox } from './dom.js';

export function trackPage(container) {
  const resultArea = makeElement('div', {});

  async function findOrder(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.target));
    try {
      const { order } = await callApi('POST', '/api/orders/find', values);
      showInside(resultArea, orderView(order));
    } catch (error) {
      showInside(resultArea, messageBox('error', error.message));
    }
  }

  showInside(container,
    makeElement('h1', {}, 'Track your order'),
    makeElement('form', { class: 'narrow', onsubmit: findOrder },
      makeElement('div', { class: 'field' }, makeElement('label', { for: 'code' }, 'Order code'),
        makeElement('input', {
          id: 'code', name: 'code', required: true, placeholder: 'SS-XXXXXXXX', maxlength: 20, autocomplete: 'off',
        })),
      makeElement('div', { class: 'field' },
        makeElement('label', { for: 'customerPhone' }, 'Mobile number used for the order'),
        makeElement('input', {
          id: 'customerPhone', name: 'customerPhone', required: true, type: 'tel', inputmode: 'numeric', maxlength: 20,
        })),
      makeElement('button', { class: 'button', type: 'submit' }, 'Find my order')
    ),
    resultArea
  );
}

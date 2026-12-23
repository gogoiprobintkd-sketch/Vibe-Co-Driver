// Owner page: change the price and stock of each product.
import { callApi } from './api.js';
import { ownerBar } from './ownerLoginPage.js';
import { makeElement, showInside } from './dom.js';

const COLUMN_TITLES = ['Product', 'Category', 'Price in ₹', 'Stock', ''];

function makeHeadingCell(title) {
  return makeElement('th', {}, title);
}

function productRow(product) {
  const priceInput = makeElement('input', {
    type: 'number', min: 1, step: 1, value: product.price, 'aria-label': `Price of ${product.name}`,
  });
  const stockInput = makeElement('input', {
    type: 'number', min: 0, step: 1, value: product.stock, 'aria-label': `Stock of ${product.name}`,
  });
  const message = makeElement('span', { class: 'muted', role: 'status' });

  async function save() {
    try {
      await callApi('PATCH', `/api/owner/products/${product.id}`, {
        price: Number(priceInput.value),
        stock: Number(stockInput.value),
      });
      message.textContent = 'Saved';
    } catch (error) {
      message.textContent = error.message;
    }
  }

  return makeElement('tr', {},
    makeElement('td', {}, product.name),
    makeElement('td', {}, product.category),
    makeElement('td', { 'data-label': 'Price in ₹' }, priceInput),
    makeElement('td', { 'data-label': 'Stock' }, stockInput),
    makeElement('td', {}, makeElement('button', { class: 'button small', onclick: save }, 'Save'), ' ', message)
  );
}

export async function ownerProductsPage(container) {
  const { products } = await callApi('GET', '/api/owner/products');
  showInside(container,
    makeElement('h1', {}, 'Products'),
    ownerBar('products'),
    makeElement('p', {}, 'Change a number, then press Save in that row.'),
    makeElement('div', { class: 'table-wrap' },
      makeElement('table', {},
        makeElement('thead', {}, makeElement('tr', {}, COLUMN_TITLES.map(makeHeadingCell))),
        makeElement('tbody', {}, products.map(productRow))
      )
    )
  );
}

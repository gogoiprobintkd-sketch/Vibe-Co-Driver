// The two pages where customers look at products: the product list and one product.
import { callApi } from './api.js';
import { addToCart } from './cart.js';
import { makeElement, showInside, formatMoney, messageBox, stockNote } from './dom.js';

function categoryChips(products, selectedCategory) {
  const categories = [...new Set(products.map(product => product.category))];
  const chips = [makeElement('a', { class: `chip ${selectedCategory ? '' : 'active'}`, href: '#/' }, 'All')];
  for (const category of categories) {
    const isSelected = category === selectedCategory;
    const address = `#/category/${encodeURIComponent(category)}`;
    chips.push(makeElement('a', { class: `chip ${isSelected ? 'active' : ''}`, href: address }, category));
  }
  return makeElement('nav', { class: 'chips', 'aria-label': 'Categories' }, chips);
}

const ADDED_MESSAGE_SHOWN_FOR = 1500; // Thousandths of a second.

function sayAdded(button) {
  button.textContent = 'Added';
  setTimeout(() => {
    button.textContent = 'Add to cart';
  }, ADDED_MESSAGE_SHOWN_FOR);
}

function productCard(product) {
  const canBuy = product.stock > 0;
  const addButton = makeElement('button', {
    class: 'button small',
    disabled: !canBuy,
    onclick: event => {
      addToCart(product.id, 1);
      sayAdded(event.target);
    },
  }, canBuy ? 'Add to cart' : 'Sold out');
  return makeElement('article', { class: 'product-card' },
    makeElement('a', { class: 'card-picture', href: `#/product/${product.id}`, tabindex: -1 },
      makeElement('img', {
        src: product.imageUrl, alt: product.name, width: 600, height: 600, loading: 'lazy',
      })
    ),
    makeElement('div', { class: 'card-body' },
      makeElement('h3', {}, makeElement('a', { class: 'card-link', href: `#/product/${product.id}` }, product.name)),
      makeElement('span', { class: 'price' }, formatMoney(product.price)),
      stockNote(product.stock)
    ),
    addButton
  );
}

function frontPicture() {
  return makeElement('section', { class: 'hero' },
    makeElement('div', { class: 'hero-words' },
      makeElement('h1', {}, 'For people who still write things down.'),
      makeElement('p', {}, 'Notebooks, pens and desk things. You pay cash when they reach your door.')
    ),
    makeElement('img', {
      src: '/images/desk.svg', alt: 'Notebooks, a pen and sticky notes on a desk', width: 1000, height: 800,
    })
  );
}

export async function productListPage(container, selectedCategory) {
  const { products } = await callApi('GET', '/api/products');
  const shownProducts = selectedCategory
    ? products.filter(product => product.category === selectedCategory)
    : products;
  const grid = shownProducts.length === 0
    ? makeElement('div', { class: 'empty-state' },
      makeElement('p', {}, 'No products found in this category.'),
      makeElement('a', { href: '#/' }, 'See all products')
    )
    : makeElement('div', { class: 'product-grid' }, shownProducts.map(productCard));
  showInside(container,
    selectedCategory ? makeElement('h1', {}, selectedCategory) : frontPicture(),
    categoryChips(products, selectedCategory),
    grid
  );
}

function quantityChoices(stock) {
  const largestChoice = Math.min(stock, 10);
  const options = [];
  for (let quantity = 1; quantity <= largestChoice; quantity++) {
    options.push(makeElement('option', { value: quantity }, quantity));
  }
  return options;
}

// Said before anything is in the cart, so the cost at the end is no surprise.
function describeDelivery({ fee, freeFrom }) {
  return `Delivery is ${formatMoney(fee)}, or free from ${formatMoney(freeFrom)}. Pay cash at the door.`;
}

export async function productPage(container, productId) {
  const { product, delivery } = await callApi('GET', `/api/products/${productId}`);
  const message = makeElement('div', {});
  const quantityBox = makeElement('select', { id: 'quantity' }, quantityChoices(product.stock));
  const addButton = makeElement('button', {
    class: 'button',
    disabled: product.stock === 0,
    onclick: () => {
      addToCart(product.id, Number(quantityBox.value));
      showInside(message,
        messageBox('success', 'Added to your cart.'),
        makeElement('a', { class: 'button secondary', href: '#/cart' }, 'Go to cart')
      );
    },
  }, product.stock === 0 ? 'Sold out' : 'Add to cart');
  const quantityField = makeElement('div', { class: 'field' },
    makeElement('label', { for: 'quantity' }, 'Quantity'),
    quantityBox
  );
  const buyRow = product.stock === 0
    ? null
    : makeElement('div', { class: 'quantity-row' }, quantityField, addButton);
  showInside(container,
    makeElement('p', {}, makeElement('a', { href: '#/' }, 'All products')),
    makeElement('div', { class: 'product-detail' },
      makeElement('img', { src: product.imageUrl, alt: product.name, width: 600, height: 600 }),
      makeElement('div', { class: 'product-words' },
        makeElement('h1', {}, product.name),
        makeElement('p', { class: 'price' }, formatMoney(product.price)),
        stockNote(product.stock),
        makeElement('p', { class: 'about' }, product.description),
        buyRow || addButton,
        message,
        makeElement('p', { class: 'delivery-note' }, describeDelivery(delivery))
      )
    )
  );
}

// The Stock screen: every item, how many are left, how many days they will last, and what is on the way.
// The owner can also add and edit items here. Staff only look.

import { html, daysLeftText, statusBadge, formatDay, formatMoney } from './dom.js';
import { getFromServer } from './api.js';
import { buildProductForm } from './product-form.js';
import { buildBoxes, sortByNeed } from './shelf.js';

function buildPriceLine(product) {
  const text = `You pay ${formatMoney(product.costPrice)} each. Order again at ${product.reorderLevel}.`;
  return html('p', { class: 'hint' }, text);
}

function productCard(product, user, chosenId, showEditForm) {
  const arrivalLine = product.quantityOnTheWay > 0
    ? `${product.quantityOnTheWay} ${product.unit} on the way, due ${formatDay(product.nextArrivalDate)}`
    : 'Nothing on the way';
  const isOwner = user.role === 'owner';
  const editButton = html('button', { class: 'button small secondary', onclick: () => showEditForm(product) }, 'Edit');
  const chosenClass = product.id === chosenId ? 'is-chosen' : '';

  return html('li', { class: `product product-${product.status} ${chosenClass}`, id: `item-${product.id}` },
    html('div', { class: 'product-shelf rack' }, buildBoxes(product)),
    html('div', { class: 'product-text' },
      statusBadge(product.status),
      html('h2', {}, product.name),
      html('p', { class: 'product-quantity' }, `${product.quantity} ${product.unit}`),
      html('p', {}, product.quantity > 0 ? daysLeftText(product.daysLeft) : 'Nothing left to sell'),
      html('p', { class: 'hint' }, arrivalLine),
      html('p', { class: 'hint' }, `From ${product.supplierName}`),
      isOwner ? buildPriceLine(product) : null,
      isOwner ? editButton : null));
}

function matchesFilter(product, search) {
  const matchesSearch = product.name.toLowerCase().includes(search.text.toLowerCase());
  const matchesStatus = !search.onlyAttention || product.status !== 'ok';
  return matchesSearch && matchesStatus;
}

function emptyText(products, user) {
  if (products.length > 0) {
    return 'No item matches. Clear the search or the tick.';
  }
  const advice = user.role === 'owner' ? 'Press "Add item" to start.' : 'Ask the owner to add items.';
  return `No items yet. ${advice}`;
}

function buildSearchBox(onType) {
  return html('input', {
    type: 'search', placeholder: 'Find an item', 'aria-label': 'Find an item',
    oninput: (event) => onType(event.target.value),
  });
}

function buildAddItemButton(onPress) {
  return html('button', { class: 'button small', onclick: onPress }, 'Add item');
}

function buildAttentionToggle(onChange) {
  const box = html('input', { type: 'checkbox', onchange: (event) => onChange(event.target.checked) });
  return html('label', { class: 'check' }, box, 'Only what needs me');
}

export async function showStockScreen(content, user, tools) {
  let products;
  let suppliers = [];
  try {
    products = sortByNeed((await getFromServer('/api/products')).products);
    suppliers = (await getFromServer('/api/suppliers')).suppliers;
  } catch (error) {
    content.replaceChildren(html('p', { class: 'message', role: 'alert' }, error.message));
    return;
  }

  const search = { text: '', onlyAttention: false };
  const listArea = html('ul', { class: 'product-list' });
  const formArea = html('div', { class: 'form-area' });

  function showForm(productToEdit) {
    const form = buildProductForm(productToEdit, suppliers, tools.refresh, () => formArea.replaceChildren());
    formArea.replaceChildren(form);
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function drawList() {
    const shown = products.filter((product) => matchesFilter(product, search));
    if (shown.length === 0) {
      listArea.replaceChildren(html('li', { class: 'empty' }, emptyText(products, user)));
      return;
    }
    const cards = shown.map((product) => productCard(product, user, tools.details.productId, showForm));
    listArea.replaceChildren(...cards);
  }

  const changeSearch = (change) => {
    Object.assign(search, change);
    drawList();
  };
  const searchBox = buildSearchBox((text) => changeSearch({ text }));
  const attentionToggle = buildAttentionToggle((onlyAttention) => changeSearch({ onlyAttention }));

  const addItemButton = user.role === 'owner' ? buildAddItemButton(() => showForm(null)) : null;

  content.replaceChildren(
    html('div', { class: 'title-row' }, html('h1', {}, 'Stock'), addItemButton),
    formArea,
    html('div', { class: 'search-row' }, searchBox, attentionToggle),
    listArea,
  );
  drawList();
  document.getElementById(`item-${tools.details.productId}`)?.scrollIntoView({ block: 'center' });
}

// The In / Out screen: write down stock that came in or went out, and see the latest history.
// Only the owner sees the buying-price box.

import { html, field, formatDateAndTime } from './dom.js';
import { getFromServer, sendToServer } from './api.js';
import { askYesOrNo } from './dialog.js';

// Only the owner can undo a mistake, and only an entry that is not itself a correction and not corrected yet.
function buildUndoButton(movement, user, onUndone) {
  const canUndo = user.role === 'owner' && !movement.isCorrection && !movement.wasCorrected;
  if (!canUndo) {
    return null;
  }
  async function undo() {
    const text = 'Godaam writes the opposite entry. The old one stays in the list.';
    const sure = await askYesOrNo('Undo this entry?', text, 'Undo it');
    if (!sure) {
      return;
    }
    try {
      await sendToServer(`/api/movements/${movement.id}/reverse`);
      onUndone('The entry is undone.');
    } catch (error) {
      onUndone(error.message);
    }
  }
  return html('button', { class: 'undo', onclick: undo }, 'Undo');
}

function historyRow(movement, user, onUndone) {
  const isIn = movement.type === 'in';
  const noteSuffix = movement.note ? `. ${movement.note}` : '';
  const whenAndWho = `${formatDateAndTime(movement.at)} by ${movement.byName}`;
  const correctedSuffix = movement.wasCorrected ? ' (corrected)' : '';
  return html('li', { class: `history-row ${isIn ? 'history-in' : 'history-out'}` },
    html('span', { class: 'history-number' }, `${isIn ? '+' : '−'}${movement.quantity}`),
    html('span', {},
      html('strong', {}, movement.productName),
      html('p', { class: 'hint' }, `${whenAndWho}${noteSuffix}${correctedSuffix}`)),
    buildUndoButton(movement, user, onUndone),
  );
}

function buildProductSelect(products) {
  const options = products.map((product) => {
    const label = `${product.name}, ${product.quantity} ${product.unit} now`;
    return html('option', { value: product.id }, label);
  });
  return html('select', { required: true }, options);
}

function buildChoice(radioButton, title, examples) {
  const words = html('span', {}, html('strong', {}, title), examples);
  return html('label', { class: 'choice' }, radioButton, words);
}

function buildTypeChoices(outChoice, inChoice) {
  return html('fieldset', { class: 'choices' },
    html('legend', {}, 'What happened?'),
    buildChoice(outChoice, 'Out', 'Sold, used, damaged'),
    buildChoice(inChoice, 'In', 'Bought, returned'));
}

function buildQuantityInput() {
  return html('input', {
    id: 'how-many', type: 'number', inputmode: 'numeric', min: 1, step: 1, value: 1, required: true,
  });
}

// The number box with a minus and a plus button, for a thumb.
function buildStepper(quantityInput) {
  const changeBy = (step) => {
    quantityInput.value = Math.max(1, Number(quantityInput.value) + step);
  };
  return html('div', { class: 'field' },
    html('label', { class: 'field-label', for: 'how-many' }, 'How many?'),
    html('div', { class: 'stepper' },
      html('button', { type: 'button', 'aria-label': 'One less', onclick: () => changeBy(-1) }, '−'),
      quantityInput,
      html('button', { type: 'button', 'aria-label': 'One more', onclick: () => changeBy(1) }, '+')));
}

// The form for writing down one stock change. onSaved runs after the server accepts it.
function buildMoveForm(products, user, onSaved) {
  const productSelect = buildProductSelect(products);
  const outChoice = html('input', { type: 'radio', name: 'type', value: 'out', checked: true });
  const inChoice = html('input', { type: 'radio', name: 'type', value: 'in' });
  const quantityInput = buildQuantityInput();
  const noteInput = html('input', { type: 'text', maxlength: 100, placeholder: 'If you like: sold, damaged' });
  const priceInput = html('input', { type: 'number', inputmode: 'decimal', min: 0, step: '0.01' });
  const message = html('p', { class: 'message', role: 'alert' });
  const saveButton = html('button', { class: 'button', type: 'submit' }, 'Save');

  async function save(event) {
    event.preventDefault();
    saveButton.disabled = true;
    message.textContent = '';
    const details = {
      productId: productSelect.value,
      type: inChoice.checked ? 'in' : 'out',
      quantity: quantityInput.value,
      note: noteInput.value,
    };
    if (user.role === 'owner' && inChoice.checked && priceInput.value !== '') {
      details.costPerUnit = priceInput.value;
    }
    try {
      await sendToServer('/api/movements', details);
      onSaved('Saved. The shelves are up to date.');
    } catch (error) {
      message.textContent = error.message;
      saveButton.disabled = false;
    }
  }

  // Only the owner sees the price box, and only when stock comes in.
  const priceField = field('Buying price for one (₹)', priceInput);
  const showPriceWhenNeeded = () => {
    priceField.hidden = user.role !== 'owner' || !inChoice.checked;
  };
  showPriceWhenNeeded();

  return html('form', { class: 'form', onsubmit: save, onchange: showPriceWhenNeeded },
    buildTypeChoices(outChoice, inChoice),
    field('Item', productSelect),
    buildStepper(quantityInput),
    field('Note', noteInput),
    priceField,
    message,
    saveButton,
  );
}

export async function showMoveStockScreen(content, user, tools) {
  let products;
  let movements;
  try {
    products = (await getFromServer('/api/products')).products;
    movements = (await getFromServer('/api/movements')).movements;
  } catch (error) {
    content.replaceChildren(html('p', { class: 'message', role: 'alert' }, error.message));
    return;
  }

  if (products.length === 0) {
    content.replaceChildren(
      html('h1', {}, 'Stock in and out'),
      html('p', { class: 'empty' }, 'There are no items yet. The owner must add items on the Stock screen first.'),
    );
    return;
  }

  content.replaceChildren(
    html('div', { class: 'title-row' }, html('h1', {}, 'Stock in and out')),
    buildMoveForm(products, user, tools.refresh),
    html('h2', { class: 'section-title' }, 'Latest changes'),
    movements.length === 0
      ? html('p', { class: 'empty' }, 'Nothing written down yet.')
      : html('ul', { class: 'history' }, movements.map((movement) => historyRow(movement, user, tools.refresh))),
  );
}

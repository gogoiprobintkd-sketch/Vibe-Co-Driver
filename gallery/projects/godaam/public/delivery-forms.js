// Two small owner forms on the Coming screen: tell Godaam about a new delivery, or add a supplier.

import { html, field } from './dom.js';
import { sendToServer } from './api.js';

function localDayText(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

// Builds a form that sends its inputs to the server, shows any problem, and closes when it works.
function buildSimpleForm(title, urlPath, inputs, readValues, buttonText, onSaved, onCancel) {
  const message = html('p', { class: 'message', role: 'alert' });
  const saveButton = html('button', { class: 'button', type: 'submit' }, buttonText);

  async function save(event) {
    event.preventDefault();
    saveButton.disabled = true;
    message.textContent = '';
    try {
      await sendToServer(urlPath, readValues());
      onSaved('Saved.');
    } catch (error) {
      message.textContent = error.message;
      saveButton.disabled = false;
    }
  }

  return html('form', { class: 'form', onsubmit: save },
    html('h2', {}, title),
    inputs,
    message,
    html('div', { class: 'button-row' },
      saveButton,
      html('button', { class: 'button secondary', type: 'button', onclick: onCancel }, 'Cancel'),
    ),
  );
}

// chosenProductId is the item that is picked already when the form opens.
export function buildOrderForm(products, chosenProductId, onSaved, onCancel) {
  const productOptions = products.map((product) => {
    const isChosen = product.id === chosenProductId;
    return html('option', { value: product.id, selected: isChosen }, product.name);
  });
  const productSelect = html('select', { required: true }, productOptions);
  const quantityInput = html('input', { type: 'number', inputmode: 'numeric', min: 1, required: true });
  const dateInput = html('input', { type: 'date', required: true, value: localDayText(new Date()) });
  const priceInput = html('input', {
    type: 'number', inputmode: 'decimal', min: 0, step: '0.01',
    placeholder: 'Leave empty to use the item price',
  });

  const inputs = [
    field('Item', productSelect),
    field('How many are coming?', quantityInput),
    field('Date it should arrive', dateInput),
    field('Buying price for one (₹)', priceInput),
  ];
  const readValues = () => {
    const values = { productId: productSelect.value, quantity: quantityInput.value, expectedDate: dateInput.value };
    if (priceInput.value !== '') {
      values.costPerUnit = priceInput.value;
    }
    return values;
  };
  return buildSimpleForm(
    'New delivery from a supplier', '/api/incoming', inputs, readValues, 'Save delivery', onSaved, onCancel,
  );
}

export function buildSupplierForm(onSaved, onCancel) {
  const nameInput = html('input', { type: 'text', maxlength: 60, required: true });
  const phoneInput = html('input', { type: 'tel', maxlength: 30 });
  const inputs = [field('Supplier name', nameInput), field('Phone (optional)', phoneInput)];
  const readValues = () => ({ name: nameInput.value, phone: phoneInput.value });
  return buildSimpleForm('Add a supplier', '/api/suppliers', inputs, readValues, 'Add supplier', onSaved, onCancel);
}

// The form the owner uses to add a new item or change an existing one.

import { html, field } from './dom.js';
import { callServer } from './api.js';

function buildSupplierSelect(suppliers, chosenId) {
  const options = suppliers.map((supplier) => {
    return html('option', { value: supplier.id, selected: supplier.id === chosenId }, supplier.name);
  });
  return html('select', { required: true }, options);
}

function buildNoSuppliersNote() {
  return html('p', { class: 'message' }, 'Add a supplier first, on the Coming screen.');
}

// Changing an item uses another server address than adding one.
async function saveProduct(productToEdit, details, startingQuantity) {
  if (productToEdit) {
    await callServer('PUT', `/api/products/${productToEdit.id}`, details);
  } else {
    await callServer('POST', '/api/products', { ...details, quantity: startingQuantity });
  }
}

export function buildProductForm(productToEdit, suppliers, onSaved, onCancel) {
  const isEditing = productToEdit !== null;
  const nameInput = html('input', { type: 'text', maxlength: 60, required: true, value: productToEdit?.name ?? '' });
  const unitInput = html('input', {
    type: 'text', maxlength: 20, required: true, placeholder: 'bags, packs, bottles', value: productToEdit?.unit ?? '',
  });
  const reorderInput = html('input', {
    type: 'number', inputmode: 'numeric', min: 0, required: true, value: productToEdit?.reorderLevel ?? 5,
  });
  const priceInput = html('input', {
    type: 'number', inputmode: 'decimal', min: 0, step: '0.01', required: true, value: productToEdit?.costPrice ?? '',
  });
  const startingInput = html('input', { type: 'number', inputmode: 'numeric', min: 0, value: 0 });
  const supplierSelect = buildSupplierSelect(suppliers, productToEdit?.supplierId);
  const message = html('p', { class: 'message', role: 'alert' });
  const saveButton = html('button', { class: 'button', type: 'submit' }, isEditing ? 'Save changes' : 'Add item');

  async function save(event) {
    event.preventDefault();
    saveButton.disabled = true;
    message.textContent = '';
    const details = {
      name: nameInput.value, unit: unitInput.value, reorderLevel: reorderInput.value,
      costPrice: priceInput.value, supplierId: supplierSelect.value,
    };
    try {
      await saveProduct(productToEdit, details, startingInput.value);
      onSaved(`${details.name} is saved.`);
    } catch (error) {
      message.textContent = error.message;
      saveButton.disabled = false;
    }
  }

  return html('form', { class: 'form', onsubmit: save },
    html('h2', {}, isEditing ? `Edit ${productToEdit.name}` : 'Add a new item'),
    suppliers.length === 0 ? buildNoSuppliersNote() : null,
    field('Item name', nameInput),
    field('Unit (what you count in)', unitInput),
    field('Order again when stock reaches', reorderInput),
    field('Buying price for one (₹)', priceInput),
    field('Supplier', supplierSelect),
    isEditing ? null : field('How many do you have now?', startingInput),
    message,
    html('div', { class: 'button-row' },
      saveButton,
      html('button', { class: 'button secondary', type: 'button', onclick: onCancel }, 'Cancel'),
    ),
  );
}

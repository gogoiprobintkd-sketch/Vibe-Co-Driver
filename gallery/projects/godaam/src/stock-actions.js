// The one place where stock numbers go up or down.
// Every change is also written into the history, so the owner can always see what went in or out and who did it.

const { HttpError } = require('./validate');
const { newId } = require('./store');

function findProduct(data, productId) {
  const product = data.products.find((candidate) => candidate.id === productId);
  if (!product) {
    throw new HttpError(404, 'That item was not found.');
  }
  return product;
}

function recordMovement(data, details) {
  const product = findProduct(data, details.productId);

  if (details.type === 'out' && details.quantity > product.quantity) {
    const inStock = `${product.quantity} ${product.unit} of ${product.name}`;
    throw new HttpError(400, `Only ${inStock} in stock. You cannot take out ${details.quantity}.`);
  }

  product.quantity += details.type === 'in' ? details.quantity : -details.quantity;

  const movement = {
    id: newId('move'),
    productId: product.id,
    type: details.type,
    quantity: details.quantity,
    note: details.note || '',
    costPerUnit: details.costPerUnit === undefined ? null : details.costPerUnit,
    byUserId: details.byUserId,
    at: details.at || new Date().toISOString(),
  };
  data.movements.push(movement);
  return movement;
}

// Undoes a mistake by writing the opposite entry. The old entry stays in the history, so nothing is hidden.
// A correction cannot be undone again, and an entry can be corrected only once.
function reverseMovement(data, movementId, userId) {
  const original = data.movements.find((candidate) => candidate.id === movementId);
  if (!original) {
    throw new HttpError(404, 'That entry was not found.');
  }
  if (original.reversesId) {
    throw new HttpError(400, 'A correction cannot be undone. Write a new entry instead.');
  }
  if (original.reversedById) {
    throw new HttpError(400, 'That entry was already corrected.');
  }
  const correction = recordMovement(data, {
    productId: original.productId,
    type: original.type === 'in' ? 'out' : 'in',
    quantity: original.quantity,
    note: 'Correction of an earlier entry',
    costPerUnit: original.costPerUnit === null ? undefined : original.costPerUnit,
    byUserId: userId,
  });
  correction.reversesId = original.id;
  original.reversedById = correction.id;
  return correction;
}

// The history list shown on screen: newest first, with the item name and the person's name.
function describeMovements(data, howMany) {
  return data.movements
    .slice(-howMany)
    .reverse()
    .map((movement) => {
      const product = data.products.find((candidate) => candidate.id === movement.productId);
      const person = data.users.find((candidate) => candidate.id === movement.byUserId);
      return {
        id: movement.id,
        type: movement.type,
        quantity: movement.quantity,
        note: movement.note,
        costPerUnit: movement.costPerUnit,
        isCorrection: Boolean(movement.reversesId),
        wasCorrected: Boolean(movement.reversedById),
        at: movement.at,
        productName: product ? product.name : 'Removed item',
        unit: product ? product.unit : '',
        byName: person ? person.name : 'Unknown',
      };
    });
}

module.exports = { findProduct, recordMovement, reverseMovement, describeMovements };

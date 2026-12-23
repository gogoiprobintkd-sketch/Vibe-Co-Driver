// Screens' data about items: the Today list, the stock list, adding and editing items, and stock in / stock out.
// Staff can look and move stock. Only the owner can add or edit items, and only the owner sees buying prices.

const { HttpError, cleanText, wholeNumber, moneyAmount, oneOf } = require('./validate');
const { newId } = require('./store');
const { describeAllProducts, buildTodayActions, localDayText } = require('./stock-rules');
const { findProduct, recordMovement, reverseMovement, describeMovements } = require('./stock-actions');

const ANYONE = ['owner', 'staff'];
const OWNER_ONLY = ['owner'];
const HISTORY_LENGTH = 50;

function showToday(context) {
  const products = describeAllProducts(context.data, Date.now());
  const today = localDayText();
  const openOrders = context.data.incomingOrders.filter((order) => order.status === 'on-the-way');
  const stockValue = products.reduce((total, product) => total + product.quantity * (product.costPrice || 0), 0);

  context.reply(200, {
    today,
    actions: buildTodayActions(products, context.data, today),
    totals: {
      itemCount: products.length,
      needAttention: products.filter((product) => product.status !== 'ok').length,
      deliveriesOnTheWay: openOrders.length,
    },
    stockValue: Math.round(stockValue * 100) / 100,
  });
}

function listProducts(context) {
  context.reply(200, { products: describeAllProducts(context.data, Date.now()) });
}

function readProductFields(body) {
  return {
    name: cleanText(body.name, 'Item name', 60),
    unit: cleanText(body.unit, 'Unit (for example bags)', 20),
    reorderLevel: wholeNumber(body.reorderLevel, 'Reorder level', 0),
    costPrice: moneyAmount(body.costPrice, 'Buying price'),
  };
}

function readSupplierId(context, supplierId) {
  const supplier = context.data.suppliers.find((candidate) => candidate.id === supplierId);
  if (!supplier) {
    throw new HttpError(400, 'Please choose a supplier from the list.');
  }
  return supplier.id;
}

function addProduct(context) {
  const fields = readProductFields(context.body);
  const supplierId = readSupplierId(context, context.body.supplierId);
  const startingQuantity = wholeNumber(context.body.quantity ?? 0, 'Starting quantity', 0);
  assertNameIsNew(context.data, fields.name, null);

  const product = { id: newId('product'), ...fields, supplierId, quantity: 0 };
  context.data.products.push(product);
  if (startingQuantity > 0) {
    recordMovement(context.data, {
      productId: product.id, type: 'in', quantity: startingQuantity, note: 'Opening stock',
      costPerUnit: fields.costPrice, byUserId: context.user.id,
    });
  }
  context.save();
  context.reply(201, { id: product.id });
}

function assertNameIsNew(data, name, ignoredProductId) {
  const lowerName = name.toLowerCase();
  const isTaken = data.products.some((product) => {
    const isAnotherItem = product.id !== ignoredProductId;
    return isAnotherItem && product.name.toLowerCase() === lowerName;
  });
  if (isTaken) {
    throw new HttpError(400, `You already have an item called "${name}".`);
  }
}

function editProduct(context) {
  const product = findProduct(context.data, context.params.id);
  const fields = readProductFields(context.body);
  const supplierId = readSupplierId(context, context.body.supplierId);
  assertNameIsNew(context.data, fields.name, product.id);
  Object.assign(product, fields, { supplierId });
  context.save();
  context.reply(200, { ok: true });
}

function addStockMovement(context) {
  const type = oneOf(context.body.type, ['in', 'out'], 'Type');
  const hasPrice = context.body.costPerUnit !== undefined && context.body.costPerUnit !== '';
  if (hasPrice && context.user.role !== 'owner') {
    throw new HttpError(403, 'Only the owner can enter buying prices.');
  }
  recordMovement(context.data, {
    productId: cleanText(context.body.productId, 'Item', 60),
    type,
    quantity: wholeNumber(context.body.quantity, 'Quantity', 1),
    note: cleanText(context.body.note, 'Note', 100, true),
    costPerUnit: hasPrice && type === 'in' ? moneyAmount(context.body.costPerUnit, 'Buying price') : undefined,
    byUserId: context.user.id,
  });
  context.save();
  context.reply(201, { ok: true });
}

function correctMovement(context) {
  reverseMovement(context.data, context.params.id, context.user.id);
  context.save();
  context.reply(200, { ok: true });
}

function showHistory(context) {
  context.reply(200, { movements: describeMovements(context.data, HISTORY_LENGTH) });
}

module.exports = [
  { method: 'GET', path: '/api/today', roles: ANYONE, handler: showToday },
  { method: 'GET', path: '/api/products', roles: ANYONE, handler: listProducts },
  { method: 'POST', path: '/api/products', roles: OWNER_ONLY, handler: addProduct },
  { method: 'PUT', path: '/api/products/:id', roles: OWNER_ONLY, handler: editProduct },
  { method: 'POST', path: '/api/movements', roles: ANYONE, handler: addStockMovement },
  { method: 'GET', path: '/api/movements', roles: ANYONE, handler: showHistory },
  { method: 'POST', path: '/api/movements/:id/reverse', roles: OWNER_ONLY, handler: correctMovement },
];

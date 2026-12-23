// Suppliers and deliveries that are "on the way".
// The owner adds suppliers and orders, and may cancel an order. Staff can press Receive when the goods arrive,
// which adds the stock and writes it into the history.

const { HttpError, cleanText, wholeNumber, moneyAmount, dayText } = require('./validate');
const { newId } = require('./store');
const { recordMovement, findProduct } = require('./stock-actions');

const ANYONE = ['owner', 'staff'];
const OWNER_ONLY = ['owner'];
const RECENT_DELIVERIES_SHOWN = 10;

function listSuppliers(context) {
  context.reply(200, { suppliers: context.data.suppliers });
}

function addSupplier(context) {
  const supplier = {
    id: newId('supplier'),
    name: cleanText(context.body.name, 'Supplier name', 60),
    phone: cleanText(context.body.phone, 'Phone', 30, true),
  };
  context.data.suppliers.push(supplier);
  context.save();
  context.reply(201, { id: supplier.id });
}

function describeOrder(data, order) {
  const product = data.products.find((candidate) => candidate.id === order.productId);
  const supplier = data.suppliers.find((candidate) => candidate.id === order.supplierId);
  return {
    id: order.id,
    productName: product ? product.name : 'Removed item',
    unit: product ? product.unit : '',
    supplierName: supplier ? supplier.name : 'Unknown supplier',
    supplierPhone: supplier ? supplier.phone : '',
    quantity: order.quantity,
    receivedQuantity: order.receivedQuantity ?? null,
    expectedDate: order.expectedDate,
    costPerUnit: order.costPerUnit,
    status: order.status,
  };
}

function listOrders(context) {
  const onTheWay = context.data.incomingOrders
    .filter((order) => order.status === 'on-the-way')
    .sort((first, second) => first.expectedDate.localeCompare(second.expectedDate));
  const finished = context.data.incomingOrders
    .filter((order) => order.status !== 'on-the-way')
    .slice(-RECENT_DELIVERIES_SHOWN)
    .reverse();
  context.reply(200, {
    onTheWay: onTheWay.map((order) => describeOrder(context.data, order)),
    finished: finished.map((order) => describeOrder(context.data, order)),
  });
}

function addOrder(context) {
  const product = findProduct(context.data, context.body.productId);
  const hasPrice = context.body.costPerUnit !== undefined && context.body.costPerUnit !== '';
  const order = {
    id: newId('order'),
    productId: product.id,
    supplierId: product.supplierId,
    quantity: wholeNumber(context.body.quantity, 'Quantity', 1),
    expectedDate: dayText(context.body.expectedDate, 'Expected date'),
    costPerUnit: hasPrice ? moneyAmount(context.body.costPerUnit, 'Buying price') : product.costPrice,
    status: 'on-the-way',
    createdAt: new Date().toISOString(),
    createdByUserId: context.user.id,
  };
  context.data.incomingOrders.push(order);
  context.save();
  context.reply(201, { id: order.id });
}

function findOpenOrder(data, orderId) {
  const order = data.incomingOrders.find((candidate) => candidate.id === orderId);
  if (!order) {
    throw new HttpError(404, 'That delivery was not found.');
  }
  if (order.status !== 'on-the-way') {
    throw new HttpError(400, 'That delivery is already finished.');
  }
  return order;
}

// The person may type fewer items than were ordered if only part arrived.
function receiveOrder(context) {
  const order = findOpenOrder(context.data, context.params.id);
  const receivedQuantity = wholeNumber(context.body.receivedQuantity ?? order.quantity, 'Received quantity', 1);
  const supplier = context.data.suppliers.find((candidate) => candidate.id === order.supplierId);

  recordMovement(context.data, {
    productId: order.productId,
    type: 'in',
    quantity: receivedQuantity,
    note: `Delivery from ${supplier ? supplier.name : 'supplier'}`,
    costPerUnit: order.costPerUnit,
    byUserId: context.user.id,
  });
  order.status = 'received';
  order.receivedQuantity = receivedQuantity;
  order.receivedAt = new Date().toISOString();
  context.save();
  context.reply(200, { ok: true });
}

function cancelOrder(context) {
  const order = findOpenOrder(context.data, context.params.id);
  order.status = 'cancelled';
  context.save();
  context.reply(200, { ok: true });
}

module.exports = [
  { method: 'GET', path: '/api/suppliers', roles: ANYONE, handler: listSuppliers },
  { method: 'POST', path: '/api/suppliers', roles: OWNER_ONLY, handler: addSupplier },
  { method: 'GET', path: '/api/incoming', roles: ANYONE, handler: listOrders },
  { method: 'POST', path: '/api/incoming', roles: OWNER_ONLY, handler: addOrder },
  { method: 'POST', path: '/api/incoming/:id/receive', roles: ANYONE, handler: receiveOrder },
  { method: 'POST', path: '/api/incoming/:id/cancel', roles: OWNER_ONLY, handler: cancelOrder },
];

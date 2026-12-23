// The shop thinking: how fast does each item sell, how many days will it last, and what should the owner do today.
// These functions only read information and return answers. They never change anything.

const config = require('./config');

// Groups the stock history by item, so we do not search the whole history again for every item.
function groupMovementsByProduct(movements) {
  const groups = new Map();
  for (const movement of movements) {
    if (!groups.has(movement.productId)) {
      groups.set(movement.productId, []);
    }
    groups.get(movement.productId).push(movement);
  }
  return groups;
}

// Average number sold per day over the last 14 days.
// A new item with less history is averaged over the days it has existed (at least 1).
function averageSoldPerDay(productMovements, nowMilliseconds) {
  if (productMovements.length === 0) {
    return 0;
  }
  const firstTime = Math.min(...productMovements.map((movement) => Date.parse(movement.at)));
  const daysOfHistory = Math.ceil((nowMilliseconds - firstTime) / config.MILLISECONDS_IN_A_DAY);
  const daysToAverage = Math.min(Math.max(daysOfHistory, 1), config.SALES_WINDOW_DAYS);
  const windowStart = nowMilliseconds - config.SALES_WINDOW_DAYS * config.MILLISECONDS_IN_A_DAY;

  let totalSold = 0;
  for (const movement of productMovements) {
    const isRecentSale = movement.type === 'out' && Date.parse(movement.at) >= windowStart;
    if (isRecentSale) {
      totalSold += movement.quantity;
    }
  }
  return totalSold / daysToAverage;
}

// Whole days the stock will last. null means "we cannot tell yet" because nothing has been sold.
function daysOfStockLeft(quantity, averagePerDay) {
  if (averagePerDay <= 0) {
    return null;
  }
  return Math.floor(quantity / averagePerDay);
}

function stockStatus(product, daysLeft) {
  if (product.quantity <= 0) {
    return 'out';
  }
  const isBelowReorderLevel = product.quantity <= product.reorderLevel;
  const isRunningOutSoon = daysLeft !== null && daysLeft <= config.LOW_DAYS_LEFT;
  return isBelowReorderLevel || isRunningOutSoon ? 'low' : 'ok';
}

function openOrdersForProduct(incomingOrders, productId) {
  return incomingOrders
    .filter((order) => order.productId === productId && order.status === 'on-the-way')
    .sort((first, second) => first.expectedDate.localeCompare(second.expectedDate));
}

// Everything the Stock screen shows about one item.
function describeProduct(product, data, movementGroups, nowMilliseconds) {
  const averagePerDay = averageSoldPerDay(movementGroups.get(product.id) || [], nowMilliseconds);
  const daysLeft = daysOfStockLeft(product.quantity, averagePerDay);
  const supplier = data.suppliers.find((candidate) => candidate.id === product.supplierId);
  const openOrders = openOrdersForProduct(data.incomingOrders, product.id);
  const quantityOnTheWay = openOrders.reduce((total, order) => total + order.quantity, 0);

  return {
    id: product.id,
    name: product.name,
    unit: product.unit,
    quantity: product.quantity,
    reorderLevel: product.reorderLevel,
    costPrice: product.costPrice,
    supplierId: product.supplierId,
    supplierName: supplier ? supplier.name : 'No supplier chosen',
    averageSoldPerDay: Math.round(averagePerDay * 10) / 10,
    daysLeft,
    status: stockStatus(product, daysLeft),
    quantityOnTheWay,
    nextArrivalDate: openOrders.length > 0 ? openOrders[0].expectedDate : null,
  };
}

function describeAllProducts(data, nowMilliseconds) {
  const movementGroups = groupMovementsByProduct(data.movements);
  return data.products.map((product) => describeProduct(product, data, movementGroups, nowMilliseconds));
}

// 2026-12-21 becomes "21 Dec 2026" for sentences people read.
function readableDay(dayText) {
  const [year, month, day] = dayText.split('-').map(Number);
  const dayFormat = { day: 'numeric', month: 'short', year: 'numeric' };
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', dayFormat);
}

function daysLeftSentence(daysLeft) {
  if (daysLeft === null) {
    return '';
  }
  if (daysLeft < 1) {
    return ' It will last less than 1 day.';
  }
  return ` It will last about ${daysLeft} day${daysLeft === 1 ? '' : 's'}.`;
}

function lowStockAction(productView) {
  const { name, unit, quantity, supplierName, daysLeft, quantityOnTheWay } = productView;
  const left = productView.status === 'out' ? 'is finished' : `has only ${quantity} ${unit} left`;

  if (quantityOnTheWay > 0) {
    const arrivalDay = readableDay(productView.nextArrivalDate);
    return {
      kind: 'watch',
      level: 'info',
      productId: productView.id,
      text: `${name} ${left}, but ${quantityOnTheWay} ${unit} are on the way (due ${arrivalDay}).`,
    };
  }
  return {
    kind: 'order-now',
    level: 'urgent',
    productId: productView.id,
    text: `Order ${name} from ${supplierName}. It ${left}.${daysLeftSentence(daysLeft)}`,
  };
}

function deliveryAction(order, productName, supplierName, today) {
  const dueText = `${order.quantity} ${order.unit} of ${productName} from ${supplierName}`;
  if (order.expectedDate < today) {
    const lateText = `${dueText} was due on ${readableDay(order.expectedDate)}. Call the supplier.`;
    return { kind: 'delivery-late', level: 'urgent', orderId: order.id, text: lateText };
  }
  const todayText = `${dueText}. Count it, then put it on the shelf.`;
  return { kind: 'delivery-today', level: 'today', orderId: order.id, text: todayText };
}

function dueDeliveryActions(data, today) {
  const actions = [];
  for (const order of data.incomingOrders) {
    const isDueNow = order.status === 'on-the-way' && order.expectedDate <= today;
    if (!isDueNow) {
      continue;
    }
    const product = data.products.find((candidate) => candidate.id === order.productId);
    const supplier = data.suppliers.find((candidate) => candidate.id === order.supplierId);
    const orderWithUnit = { ...order, unit: product.unit };
    actions.push(deliveryAction(orderWithUnit, product.name, supplier ? supplier.name : 'the supplier', today));
  }
  return actions;
}

const ACTION_ORDER = { 'delivery-late': 1, 'order-now': 2, 'delivery-today': 3, watch: 4 };

// The "What to do today" list, most important first.
function buildTodayActions(productViews, data, today) {
  const actions = [];
  for (const productView of productViews) {
    if (productView.status !== 'ok') {
      actions.push(lowStockAction(productView));
    }
  }
  actions.push(...dueDeliveryActions(data, today));
  return actions.sort((first, second) => ACTION_ORDER[first.kind] - ACTION_ORDER[second.kind]);
}

// The shop's date as 2026-12-23, using the shop's own time zone (not the server's).
function localDayText(date = new Date()) {
  const dayFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: config.SHOP_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  });
  return dayFormatter.format(date);
}

module.exports = { describeAllProducts, buildTodayActions, localDayText, openOrdersForProduct };

// Practice data for a pretend small shop, so the screens are not empty on the first day.
// All names are made up. Stock numbers are worked out from the history so they always add up.

const { newId } = require('./store');
const { localDayText } = require('./stock-rules');

const DAYS_OF_HISTORY = 20;
const MILLISECONDS_IN_A_DAY = 24 * 60 * 60 * 1000;

const DEMO_SUPPLIERS = [
  { name: 'Barak Grains', phone: '555-0101' },
  { name: 'Hill Oil and Spice', phone: '555-0102' },
  { name: 'Daily Needs Depot', phone: '555-0103' },
];

// quantity = what is on the shelf now. soldPerDay = about how many leave each day.
const DEMO_PRODUCTS = [
  { name: 'Rice (5 kg bag)', unit: 'bags', quantity: 4, reorderLevel: 10, costPrice: 240, supplier: 0, soldPerDay: 2 },
  {
    name: 'Wheat flour (5 kg bag)', unit: 'bags', quantity: 30, reorderLevel: 10,
    costPrice: 180, supplier: 0, soldPerDay: 1,
  },
  { name: 'Sugar (1 kg)', unit: 'packs', quantity: 12, reorderLevel: 15, costPrice: 42, supplier: 0, soldPerDay: 3 },
  {
    name: 'Cooking oil (1 litre)', unit: 'bottles', quantity: 0, reorderLevel: 12,
    costPrice: 120, supplier: 1, soldPerDay: 2,
  },
  {
    name: 'Tea leaves (250 g)', unit: 'packs', quantity: 25, reorderLevel: 8,
    costPrice: 70, supplier: 1, soldPerDay: 1,
  },
  { name: 'Salt (1 kg)', unit: 'packs', quantity: 40, reorderLevel: 10, costPrice: 18, supplier: 1, soldPerDay: 1 },
  { name: 'Lentils (1 kg)', unit: 'packs', quantity: 18, reorderLevel: 10, costPrice: 95, supplier: 0, soldPerDay: 2 },
  { name: 'Bath soap', unit: 'pieces', quantity: 9, reorderLevel: 12, costPrice: 28, supplier: 2, soldPerDay: 1 },
  { name: 'Biscuit packet', unit: 'packets', quantity: 60, reorderLevel: 20, costPrice: 8, supplier: 2, soldPerDay: 4 },
  { name: 'Candle pack', unit: 'packs', quantity: 6, reorderLevel: 5, costPrice: 30, supplier: 2, soldPerDay: 0 },
];

// Deliveries that are on the way: which item, how many, and how many days from today (negative = late).
const DEMO_DELIVERIES = [
  { productIndex: 0, quantity: 40, daysFromToday: 0 },
  { productIndex: 3, quantity: 24, daysFromToday: -2 },
  { productIndex: 7, quantity: 48, daysFromToday: 2 },
  { productIndex: 8, quantity: 100, daysFromToday: 6 },
];

function daysAgo(days, hour) {
  const time = new Date(Date.now() - days * MILLISECONDS_IN_A_DAY);
  time.setHours(hour, 0, 0, 0);
  return time.toISOString();
}

// A few sales more on some days, so the history does not look like a perfect machine made it.
function soldOnDay(product, dayNumber) {
  if (product.soldPerDay === 0) {
    return 0;
  }
  const isBusyDay = dayNumber % 4 === 0;
  return product.soldPerDay + (isBusyDay ? 1 : 0);
}

function addProductHistory(data, product, ownerId, staffId) {
  const sales = [];
  for (let dayNumber = DAYS_OF_HISTORY; dayNumber >= 1; dayNumber--) {
    const quantity = soldOnDay(product, dayNumber);
    if (quantity > 0) {
      sales.push({ at: daysAgo(dayNumber, 17), quantity });
    }
  }
  const totalSold = sales.reduce((total, sale) => total + sale.quantity, 0);
  const openingStock = product.quantity + totalSold;

  data.movements.push({
    id: newId('move'), productId: product.id, type: 'in', quantity: openingStock, note: 'Opening stock',
    costPerUnit: product.costPrice, byUserId: ownerId, at: daysAgo(DAYS_OF_HISTORY + 1, 10),
  });
  for (const sale of sales) {
    data.movements.push({
      id: newId('move'), productId: product.id, type: 'out', quantity: sale.quantity, note: 'Sold',
      costPerUnit: null, byUserId: staffId, at: sale.at,
    });
  }
}

function addDeliveries(data, ownerId) {
  for (const delivery of DEMO_DELIVERIES) {
    const product = data.products[delivery.productIndex];
    const arrivalDay = new Date(Date.now() + delivery.daysFromToday * MILLISECONDS_IN_A_DAY);
    data.incomingOrders.push({
      id: newId('order'),
      productId: product.id,
      supplierId: product.supplierId,
      quantity: delivery.quantity,
      expectedDate: localDayText(arrivalDay),
      costPerUnit: product.costPrice,
      status: 'on-the-way',
      createdAt: daysAgo(3, 11),
      createdByUserId: ownerId,
    });
  }
}

function makeDemoShop(data, ownerId, staffId) {
  for (const supplier of DEMO_SUPPLIERS) {
    data.suppliers.push({ id: newId('supplier'), name: supplier.name, phone: supplier.phone });
  }
  for (const demoProduct of DEMO_PRODUCTS) {
    const product = {
      id: newId('product'),
      name: demoProduct.name,
      unit: demoProduct.unit,
      quantity: demoProduct.quantity,
      reorderLevel: demoProduct.reorderLevel,
      costPrice: demoProduct.costPrice,
      supplierId: data.suppliers[demoProduct.supplier].id,
    };
    data.products.push(product);
    addProductHistory(data, { ...demoProduct, id: product.id }, ownerId, staffId);
  }
  data.movements.sort((first, second) => first.at.localeCompare(second.at));
  addDeliveries(data, ownerId);
}

module.exports = { makeDemoShop };

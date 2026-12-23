// Shop rules in one place: delivery charge, limits, and the allowed order statuses.
// Change a number here and the whole shop follows.

export const DELIVERY_FEE_IN_RUPEES = 40;
export const FREE_DELIVERY_FROM_RUPEES = 500;

export const MAX_DIFFERENT_PRODUCTS_PER_ORDER = 20;
export const MAX_QUANTITY_PER_PRODUCT = 20;

export const MAX_ORDERS_PER_HOUR_PER_VISITOR = 10;
// Stops one phone number from locking up stock with many orders that are still waiting.
export const MAX_WAITING_ORDERS_PER_PHONE = 3;
export const MAX_ORDER_LOOKUPS_PER_15_MINUTES = 20;
export const MAX_WRONG_LOGINS_PER_15_MINUTES = 5;

export const MINUTES_OWNER_STAYS_SIGNED_IN = 120;

export const LARGEST_REQUEST_BODY_IN_BYTES = 50 * 1024;

export const STATUS_LABELS = {
  placed: 'Order placed',
  packed: 'Packed',
  shipped: 'On the way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

// From each status, the statuses the owner may move the order to.
export const ALLOWED_STATUS_CHANGES = {
  placed: ['packed', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

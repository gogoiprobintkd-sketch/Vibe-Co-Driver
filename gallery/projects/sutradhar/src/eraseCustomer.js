// Removes a customer's personal details (name, phone, address) from their finished orders.
// This is for when a customer asks "please delete my data". The order amounts stay, for the shop's accounts.
// Orders that are still on their way are kept untouched, because the shop still needs the address.
import { cleanPhoneNumber } from './orderValidation.js';

const ERASED_TEXT = 'Erased';
const ERASED_PINCODE = '000000';

export function eraseCustomerDetails(database, rawPhoneNumber) {
  const customerPhone = cleanPhoneNumber(rawPhoneNumber);
  const result = database
    .prepare(
      `UPDATE orders
       SET customerName = ?, customerPhone = ?, addressLine = ?, city = ?, pincode = ?, note = ''
       WHERE customerPhone = ? AND status IN ('delivered', 'cancelled')`
    )
    .run(ERASED_TEXT, ERASED_TEXT, ERASED_TEXT, ERASED_TEXT, ERASED_PINCODE, customerPhone);
  const openRow = database
    .prepare(
      `SELECT COUNT(*) AS openCount FROM orders
       WHERE customerPhone = ? AND status NOT IN ('delivered', 'cancelled')`
    )
    .get(customerPhone);
  return { ordersErased: result.changes, ordersStillOpen: openRow.openCount };
}

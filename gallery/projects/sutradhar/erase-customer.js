// Deletes one customer's personal details from their finished orders.
// Run it with:  node erase-customer.js 9876543210
import { loadConfig } from './src/config.js';
import { openDatabase } from './src/database.js';
import { eraseCustomerDetails } from './src/eraseCustomer.js';

const phoneNumber = process.argv[2];
if (!phoneNumber) {
  console.log('Please give the customer phone number. Example: node erase-customer.js 9876543210');
  process.exit(1);
}

const config = loadConfig();
const database = openDatabase(config.databasePath);
try {
  const result = eraseCustomerDetails(database, phoneNumber);
  console.log(`Erased details from ${result.ordersErased} finished order(s).`);
  if (result.ordersStillOpen > 0) {
    console.log(`${result.ordersStillOpen} order(s) are still open, so their details were kept.`);
    console.log('Run this again after those orders are delivered or cancelled.');
  }
} catch (error) {
  console.log(`Could not erase: ${error.message}`);
  process.exitCode = 1;
}
database.close();

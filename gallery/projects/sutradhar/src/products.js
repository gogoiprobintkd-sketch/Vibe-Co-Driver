// Reads products for the shop pages, and lets the owner change a product's price and stock.
import { HttpError } from './httpHelpers.js';
import { cleanWholeNumberField } from './orderValidation.js';

const HIGHEST_PRICE_IN_RUPEES = 1_000_000;
const HIGHEST_STOCK = 100_000;

function describeProduct(productRow) {
  return {
    id: productRow.id,
    name: productRow.name,
    category: productRow.category,
    description: productRow.description,
    price: productRow.price,
    stock: productRow.stock,
    imageUrl: `/images/products/${productRow.id}.svg`,
  };
}

export function listProducts(database) {
  const rows = database.prepare('SELECT * FROM products ORDER BY id').all();
  return rows.map(describeProduct);
}

export function findProduct(database, productId) {
  const row = database.prepare('SELECT * FROM products WHERE id = ?').get(productId);
  if (!row) {
    throw new HttpError(404, 'We could not find that product.');
  }
  return describeProduct(row);
}

export function findProductRow(database, productId) {
  const row = database.prepare('SELECT * FROM products WHERE id = ?').get(productId);
  if (!row) {
    throw new HttpError(404, 'We could not find that product.');
  }
  return row;
}

export function changePriceAndStock(database, productId, input) {
  findProductRow(database, productId);
  const newPrice = cleanWholeNumberField(input.price, 'Price', 1, HIGHEST_PRICE_IN_RUPEES);
  const newStock = cleanWholeNumberField(input.stock, 'Stock', 0, HIGHEST_STOCK);
  database
    .prepare('UPDATE products SET price = ?, stock = ? WHERE id = ?')
    .run(newPrice, newStock, productId);
  return findProduct(database, productId);
}

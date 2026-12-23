# Progress

**Building:** "Sutradhar Stationery" - a simple online stationery shop (12 products), cash on delivery.
**For:** Customers (visitors, no accounts) and one shop owner (password login).
**Language to use with me:** Hinglish in chat. Website text: simple English.
**Now at:** lesson 6 (checking)
**Next step:** Open the shop in a browser, place a test order, change its status as owner. Then lesson 7 (going live). Set your own OWNER_PASSWORD in `.env` first.

## Decisions (user was unavailable, so I chose the safe, simple option)
- Website that works well on phones (cheaper, no store approval).
- Customers need NO account. They track an order with order code + phone number.
- Cash on delivery only. No real payment, no outside service.
- Only Node.js built-ins: built-in web server and built-in SQLite database (`node:sqlite`). No packages.
- Prices in whole rupees. Delivery Rs 40, free from Rs 500 (change in `src/shopSettings.js`).
- Product pictures are drawings made by code (`src/productDrawings.js`).
- One owner. Password comes from `.env` (`OWNER_PASSWORD`). If missing, a random one is printed in the console at start.

## First version
In: browse, filter by category, product page, cart, checkout (COD), order status lookup, owner login, owner orders + status, owner price + stock.
Later: customer accounts, online payment, emails/SMS, coupons, reviews, several owners, order search.

## Map
Screens: Products, Product, Cart, Checkout, Order placed, Track order, Owner login, Owner orders, Owner products
Data we keep: Products (name, price, stock), Orders (name, phone, address, items with price of that day, status)
Who can see what:
| | Visitor | Owner |
|---|---|---|
| Products | see | see, change price/stock |
| Orders | place; see own with code + phone | all, change status |

Build order: [x] products + drawings [x] database [x] cart + checkout [x] track order [x] owner login [x] owner orders/products [x] tests [x] check

## Extra commands
- Backup: `node backup.js` (saved in `data/backups`; also copy it somewhere else)
- Restore: stop the shop, copy a backup file over `data/shop.db`
- Erase a customer's details: `node erase-customer.js 9876543210`
- Going live: use HTTPS hosting, set `NODE_ENV=production` and `TRUST_PROXY=true`

## How to run
- Start: `node server.js`, then open http://localhost:3000 (stop: Ctrl+C)
- Other port: set `PORT` (PowerShell: `$env:PORT=4000`)
- Test: `node --test test/`
- Reset demo data: stop server, delete `data/shop.db`, start again.
- Go back: each Git save is a point to return to. Say "go back to the last good version".

## Accounts and costs
- None needed. Free. Hosting is a lesson 7 step.

## Checks
- 2026-12-23: full check done, 18 tests pass, 6 problems fixed. Open: HTTPS + off-computer backup (launch steps). Not checked: real browser look. Details in CHECK-REPORT.md.

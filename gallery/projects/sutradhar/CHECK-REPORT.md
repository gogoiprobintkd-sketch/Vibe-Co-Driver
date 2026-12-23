# Check report - Sutradhar Stationery (second check, 2026-12-23)

**Result: safe to use on your own computer. Before going live, do the 3 launch steps below.**
Open problems that harm people today: 0. Fixed in this round: 6. Left for launch time: 3.

## What I tested
- `node --test test/` runs 18 checks, all pass. They cover: pages and drawings load, secret files cannot be opened, price comes from our own list, stock goes down, two buyers cannot take the last item, a failed order takes no stock, order lookup needs code AND phone, owner pages refuse visitors, 5 wrong passwords are blocked, status steps cannot be skipped, cancelling returns stock, proxy addresses, backups, erasing customer data.
- `node server.js` started for real: home page 200, drawing 200, owner data without login 401, `/.env` 404, `/data/shop.db` 404.
- `node co-driver/check.mjs`: 0 serious, 0 smaller.
- After the D: drive stopped mid-work, all files were checked: nothing was missing or damaged, Git was clean.

## Fixed in this round (each one tested after the fix)
1. 🟡 **Limits could count all visitors as one behind a hosting proxy.** Now `TRUST_PROXY=true` reads the visitor address the proxy added (the last one, which a visitor cannot fake). Without the setting a faked header is ignored. (`src/httpHelpers.js`)
2. 🟡 **No backup.** `node backup.js` makes a clean copy in `data/backups`. Tested that the copy opens and has all 12 products.
3. 🟡 **Fake orders could lock stock.** One phone number can now have at most 3 orders waiting (placed or packed). (`src/orders.js`)
4. 🟡 **Customer data kept forever.** `node erase-customer.js 9876543210` clears name, phone and address on finished orders (amounts stay). Open orders are kept.
5. 🟡 **Node version.** `package.json` now says Node 24 or newer is needed (`node:sqlite`).
6. 🟡 **Hard-to-read code.** Renamed the one-letter `h()` to `makeElement()`, split every long line, moved the many-products list into one-per-block, removed a duplicate helper, simplified the address reading in `src/app.js`.

## Still open (needs the hosting step, so cannot be finished here)
1. 🟡 **HTTPS.** On plain `http://` the owner password is readable on the network. Use a host that gives HTTPS, set `NODE_ENV=production` (makes the cookie "Secure") and `TRUST_PROXY=true`.
2. 🟡 **Backups must be copied somewhere else** (pen drive or cloud drive), and restored once as a trial: stop the shop, copy a backup over `data/shop.db`.
3. 🟡 **Owner sign-in resets when the server restarts.** Harmless, just sign in again.

## Not sure / not checked
- No real browser here (only Node.js). Screens were checked by tests of the server and by checking the page scripts, **not by eye**. Please open the shop and tell me what looks wrong.
- Not checked: how it looks on small phones, screen readers, heavy traffic, delivery prices for far places.
- No app is ever "fully secure". I found no way for a visitor to see other people's orders or change prices.

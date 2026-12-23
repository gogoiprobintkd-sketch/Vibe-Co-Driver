# Progress

**Building:** Godaam, a stock keeping app for a small shop (what is in stock, what is running out, what is coming, what went out, how many days it will last).
**For:** a small shop owner (full access) and shop staff (can write stock in/out, cannot see buying prices).
**Language to use with me:** Hinglish in chat. Website text: simple English.
**Now at:** lessons 1-6 done (first version runs and is checked). Lesson 7 (going live) NOT started.
**Next step:** Owner tries it for real on a phone, then decides: keep practice data or start empty, then lesson 7 when ready.

## How to use it
- Start: `node server.js` then open http://localhost:3000 (the PORT setting changes the number).
- Phone on same Wi-Fi: double-click `start-on-phone-wifi.bat`, open the address it prints.
- Stop: press Ctrl+C in the window.
- First passwords are printed on first start and saved in `data/first-passwords.txt` (never in Git). Change them on the Account screen, then delete that file.
- Test: `node tests/smoke-test.js` (22 checks, uses a temporary copy of data).
- Backups: daily copies in `data/backups/`; set BACKUP_FOLDER for a second place. Restore (server stopped): `node restore-backup.js data/backups/<file>`.
- Owner can undo a stock entry with "Undo this entry" on the In / Out screen.
- Go back: say "go back to the last good version". It can throw away newer work, so I will ask first.
- Report a problem: what you did, what you expected, what happened, paste the red text.

## Decisions (made for you, safe and simple)
- Website that works on phone and computer, no mobile app: cheaper, no store approval.
- No outside packages, no outside services, no real payments. Only Node.js.
- Data in one JSON file `data/godaam-data.json` (fine for one shop; a real database comes if it grows). Daily copy in `data/backups/`.
- Login: own username + password (scrypt scrambled), cookie session 12 hours. A ready login service is the better choice once it is online.
- Roles: owner and staff only. Rules are enforced on the server. Buying prices are removed from every answer sent to staff.
- Days left = items sold in the last 14 days / days of history. Low = at or below reorder level, or 5 days or less left.
- Whole numbers only for quantity. Money in rupees (₹).
- Server listens on this computer only unless HOST=0.0.0.0 (the .bat file does it).
- Demo data is made-up (made-up supplier names). Start empty: set GODAAM_START_EMPTY=1 and use a new data file.

## First version
In: sign in (owner/staff), Today list, Stock list with days left, Stock in/out with history, Coming deliveries (owner adds, anyone receives), owner adds/edits items and suppliers, owner manages staff logins, change password.
Later: partial delivery keeps the rest open, decimals (1.5 kg), reports, search history, labels/barcodes, SMS or WhatsApp alerts, several shops, delete items.

## Map
Screens: Sign in, Today, Stock, In/Out, Coming, Account (+Team for owner)
Data we keep: users, suppliers, items, stock history, deliveries on the way
Who can see what: Staff see stock, history, deliveries, supplier name and phone. Only owner sees buying prices, stock value, team, and can add/edit items, suppliers, orders.
Build order: [x] server+data [x] login+roles [x] stock+today [x] in/out [x] deliveries [x] team [x] checks

## Accounts and costs
- None. No paid service. Hosting is needed only for lesson 7 (not chosen yet).

## Checks
- 2026-12-23: second full check after the D: drive problem, see CHECK-REPORT.md. Everything intact, 22 tests pass, no 🔴 open. All fixable 🟡 fixed. Open 🟡 (need lesson 7): no HTTPS, home-made login.
- Not checked: real phones other than a phone-size window in Edge, Safari/iPhone, slow internet, many users at once.

# Check report: Godaam, 23 Dec 2026 (second full check)

**Safe to launch?** Not yet for the internet. Fine on this computer and your home Wi-Fi with practice data. 0 🔴 open, 3 🟡 open.

## What I did
- Checked lessons 1 to 6 are complete and nothing is damaged after the drive problem: all files present, git clean, 22 automatic checks pass, the app starts with `node server.js` and obeys `PORT`.
- Opened the app in a real browser (Edge, phone size and desktop) as owner and staff and clicked through: sign in, Today, Stock, In/Out, Coming, Account; stock out, add item, receive delivery, undo an entry. No page errors, no sideways scrolling, staff screens show no prices.
- Read all the app's own code again against `security.md`, `login.md`, `data.md`, `readable-code.md`, `ui-ux.md`, then ran `node co-driver/check.mjs`.

## Fixed in this round (each one tested)
1. **Backup only on the same computer, never restored.** Daily copy is now also made while the server runs, an optional second place (`BACKUP_FOLDER`) is supported, and `node restore-backup.js <file>` restores one (it keeps the data it replaces). Test restores a backup and refuses a wrong file.
2. **Several users looked like one computer behind a hosting service.** New `TRUST_PROXY=1` setting reads the visitor's address. Tested with two pretend computers.
3. **A stranger could lock the owner out.** Now 5 wrong tries lock a name only on that computer. The same name from everywhere is slowed after 30.
4. **No undo.** Owner has "Undo this entry". It writes the opposite entry and keeps the old one. Done once per entry, and a correction cannot be undone. Staff cannot. Tested.
5. **"Today" used the server's time zone.** Now the shop's time zone (`SHOP_TIME_ZONE`, default Asia/Kolkata).
6. **Hard to read code.** The one-letter helper `h()` is now `html()`. Long lines were split. The test file was split in two.
7. Small ones: a bad web address gave an error 500 instead of 400. Turning a login on/off accepted the text "false" as on. `OWNER_PASSWORD` could be 1 letter long. Sessions and wrong-try records were never cleaned from memory. All fixed and tested.

## Still open (🟡)
1. **No HTTPS.** On Wi-Fi, passwords travel unlocked. Needs hosting with HTTPS (and `COOKIE_SECURE=1`). This is lesson 7. I cannot fix it without choosing and paying a host, so it waits for your yes.
2. **Home-made login.** Done carefully (scrypt, limits, HttpOnly cookie), but a ready login service is better once it is online. Also lesson 7.
3. **Not tried on a real iPhone or Android phone**, nor with many people at once.

## Notes, not problems
- `co-driver/check.mjs` shows 2 🔴 for `data/godaam-data.json`. That is the scrambled password hash of the practice logins in a file that Git never saves (it is in `.gitignore`). Not a leak.
- It also shows "leftover" for the server's real `console.error` and for a word in the test file. Not leftovers.
- The reset-password box for staff uses the browser's simple question window, so the typed password is visible while typing. The owner chooses a temporary password and tells staff privately, so I left it.

## What I did not check
Hosting, domain, real payments (none exist), screen readers, legal rules for storing staff names in your country. This is not a promise that the app is fully secure.

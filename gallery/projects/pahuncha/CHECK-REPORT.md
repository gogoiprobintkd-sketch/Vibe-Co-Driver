# Check report: Pahuncha (second round)

Safe to use for practice on your own computer: yes. Safe to go live today: **not yet**, only because of the "Before launch" list below (hosting, https, practice data off).
Confirmed problems: 0 red. 6 yellow from round one, **5 fixed and tested**, 1 still open (needs a real phone). 1 new yellow found and fixed in this round.
Proof: `node test/smoke-test.mjs` runs 58 checks, all pass. `node co-driver/check.mjs` finds nothing to flag. All code was read again.

## Fixed in this round (each one tested)
1. **No way to add or remove riders or change passwords.** Now the shop page has Riders (add, remove, new password) and My password. A removed rider or a reset password signs that person out at once. A rider who still has parcels cannot be removed. (`src/staff-accounts.js`, `src/staff-routes.js`, `public/shop-staff.js`)
2. **No backup.** A copy of the data is saved at start and every day in `data/backups`, newest 7 kept. A test opens a backup and finds the data. `scripts/restore-backup.mjs` puts a copy back (tried once: it worked). (`src/backups.js`)
3. **Sign-in limit could block everybody behind a hosting proxy.** With `TRUST_PROXY=on` visitors are told apart by the proxy's address. Tested: one locked-out visitor does not lock out another. (`src/http-helpers.js`)
4. **No alarm.** Every unexpected error and crash is written to `data/problems.log`. `/api/health` answers `{"ok":true}` so a free uptime checker can email you when the app stops. (`src/problem-log.js`, `src/health-routes.js`)
5. **Hard-to-read test file.** Tests are split into three short files with one step per line.
6. **New, found while fixing:** guessing one name's password from many computers was not limited. Now 25 wrong tries per name from anywhere, then a 15 minute wait. (`src/auth-routes.js`)

## Still open (yellow)
- **Not tried on a real phone.** All pages were used at phone size in a browser on a computer, from sign in to delivered. How it reads in sunlight is unproven.

## Before launch (lesson 7)
- Set `DEMO_DATA=off` and `NODE_ENV=production`, so no practice people or parcels appear on a live site.
- Serve over https and set `SECURE_COOKIES=on` (and `TRUST_PROXY=on` if the host uses a proxy).
- Backups sit on the same disk: copy `data/backups` somewhere else now and then. Some free hosts erase the disk, so choose one with a lasting disk.
- Customer phone numbers and addresses are personal data. Ask a qualified person about privacy rules in your country.
- Set up a free uptime checker on `/api/health`.

## Not checked
Real phones and sunlight readability, many users at once, a stolen phone with a signed-in session (it lasts 12 hours or until Sign out), and hosting settings (no host chosen yet).

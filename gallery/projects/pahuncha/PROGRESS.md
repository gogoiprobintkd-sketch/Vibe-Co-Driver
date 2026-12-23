# Progress

**Building:** Pahuncha - a small shop sends parcels with its own rider; customers track by link.
**For:** shop owner, rider, customer (customer has no login).
**Language to use with me:** Hinglish (website itself is in simple English).
**Now at:** lessons 1-6 done and re-checked (round 2). Waiting for the user to try it on a phone.
**Next step:** user opens the app on their phone and reports what they see (the only open yellow item). Lesson 7 (going live) only when they ask.

## Start and stop
- Start: `node server.js` (reads PORT, default 3000). Open http://localhost:3000
- Stop: press Ctrl+C in the terminal.
- Test: `node test/smoke-test.mjs` (58 checks, must say "All checks passed").
- Backups: automatic daily in `data/backups`. Restore: stop server, `node scripts/restore-backup.mjs <backup file>`.
- Problems are logged in `data/problems.log`. `/api/health` is for an uptime checker.
- Riders: added/removed and passwords changed on the shop page.
- On phone (same Wi-Fi): open `http://<computer's Wi-Fi address>:3000`. Real "install" needs https, which comes with hosting.
- Practice logins are made fresh the first time: printed in the terminal and saved in `data/practice-logins.txt`. Delete the `data` folder to start again.
- Go back: every save is a Git version. Say "go back to the last good version".

## Decisions (the user said: choose safe and simple myself)
- Website that works like an app on the phone (installable, big buttons), not a store app. Cheaper, no store approval.
- No packages: Node's built-in `node:sqlite` stores data in `data/pahuncha.db`. No outside service, no real payment (cash on delivery assumed).
- Customer "login": a long random secret link per parcel. Link page shows the 4-digit code.
- Rider "today's deliveries" = assigned or on the way, plus delivered in the last 24 hours.
- Only one shop. Riders and shop users are people in the `users` table.
- Look: violet street with a scooter that stands where the parcel is, lime for the next step, large text for sunlight.
- Practice data uses made-up names only. Passwords are random, never written in code.

## First version
In: shop login, create delivery, choose rider, cancel; rider login, today's list, picked up, delivered with 4-digit code; customer tracking link; practice data; installable page (manifest + service worker).
Also in (round 2): add/remove riders, password changes, daily backups, problem log, health address.
Later: off-site backups, SMS or WhatsApp sending of the link, payments, map/location, several shops, Hindi language, push notifications.

## Map
Screens: Sign in, Shop (new delivery + list), Rider (today's list), Customer tracking.
Data we keep: users (name, role, scrambled password), sessions, deliveries (customer name, phone, address, parcel, status, rider, code, times), delivery events.

| | Visitor | Customer (link) | Rider | Shop |
|---|---|---|---|---|
| Parcel status page | no | own parcel + code | no | no |
| Deliveries list | no | no | own only | all (no code) |
| Create / assign / cancel | no | no | no | yes |
| Pick up / deliver | no | no | own only | no |

Build order: [x] data + server [x] login [x] shop side [x] rider side [x] customer page [x] look + install [x] tests [x] check

## Accounts and costs
- None needed now. Everything is free and runs on this computer.
- At launch: hosting (a small paid or free-tier server that runs Node and keeps a disk), maybe a domain. Not chosen yet.

## Checks
- 2026-12-23 round 1: 36 checks pass; 0 red, 6 yellow.
- 2026-12-23 round 2: 58 checks pass; code re-read; 0 red; 5 yellow fixed plus 1 new found and fixed; 1 yellow open (real phone look). See CHECK-REPORT.md.
- Not checked: real phone look, many users, hosting, off-site backup.

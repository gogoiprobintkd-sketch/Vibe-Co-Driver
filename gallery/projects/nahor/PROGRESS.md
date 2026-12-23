# Progress

**Building:** A bold, colourful, moving website for Nahor, a new Assam chai brand.
**For:** People who want to read the brand story, see 4 chai and ask for a tasting session. The owner sees the requests.
**Language to use with me:** Hinglish (website text is simple English)
**Now at:** lesson 6 done for the first version (checked once, nothing 🔴 open)
**Next step:** Owner reads the website text and edits it (story and chai text are placeholders). Then lesson 7 when ready to go live.

## Decisions (user did not know, so safe and simple option chosen)
- Website, no frameworks, no installs: plain Node.js server, plain HTML/CSS/JS. Why: only Node.js is on this computer.
- No database: requests are saved in `data/requests.json`. Why: simple, free, enough for a first version.
- Owner login: one password, kept in `.env` (made automatically on first start, never in Git). Cookie is HttpOnly.
- Pictures are drawn with SVG code (hills, sun, cup, leaves). No photo files.
- Tasting form asks only name and phone. Less data kept means less to leak.
- Practice data: 3 made-up requests marked PRACTICE, added the first time the server starts.
- No real payments, no outside services, no real names. Brand "Nahor" is the owner's own.
- Chai names (Morning Gold, River Mist, Ember Spice, Dusk Bloom) and the story text are made up as placeholders.

## First version
In: home with story, 4 chai, tasting form; owner page with login, list, "mark as called"
Later: real contact details and prices, photos, WhatsApp link, English/Hindi/Assamese text, notification when a request arrives, backup, domain

## Map
Screens: Home (hero, story, 4 chai, tasting form), Owner page, Page not found
Data we keep: tasting request = name, phone, time, called yes/no
Who can see what:
| | Visitor | Owner |
|---|---|---|
| Site pages | see | see |
| Tasting requests | send only | see all, mark called |

Build order: [x] home with art and motion  [x] tasting form saves  [x] owner login and list  [x] limits and checks

## Accounts and costs
- None needed to run on this computer. Cost: 0.
- Going live later needs hosting (some are free, some paid) and maybe a domain (paid, yearly). Not chosen yet.

## How to run
- Start: `node server.js` (port from PORT setting, default 3000). Stop: Ctrl+C.
- Open: http://localhost:3000 and owner page http://localhost:3000/owner
- Owner password: open the file `.env`, copy the value after OWNER_PASSWORD=
- Test: `node test.mjs` (22 checks, uses a throw-away data folder)
- Phone: same Wi-Fi, open http://<this computer's IP>:3000 (firewall may ask to allow Node)

## Checks
- 2026-12-23: tests 22/22 pass; `co-driver/check.mjs` shows 2 small notes in test.mjs only.
- After the D: drive stopped: all files intact. Full "Check my app" done. Fixed: damaged data file no longer breaks the site (kept aside, new list); double-send saves once; owner login shows a message when offline; favicon; expired sessions cleaned; invalid PORT falls back to 3000; TRUST_PROXY=true setting for hosting; no practice requests when NODE_ENV=production. Tests: 29 checks.
- Before going live: set NODE_ENV=production, OWNER_PASSWORD, and TRUST_PROXY=true (if behind a host proxy). Delete any practice requests from data/requests.json.
- NOT checked: how it looks in a real browser or on a real phone (no browser available to me). Please look and tell me what feels off.
- NOT checked: data backup, hosting behind a proxy (all visitors may share one IP there, so limits need review), HTTPS.

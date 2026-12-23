Maine saari files padh li hain (server, routes, lib, public, schema). Kuch change nahi kiya. Neeche problems priority ke hisaab se hain.

## 🔴 Launch rokne wale (security)

1. **Koi bhi khud ko owner bana sakta hai.** `routes/profile.js:70-71` mein `POST /api/profile` body ko seedha user par merge karta hai, aur `role` bhi update hota hai. Koi bhi login user `{"role":"owner"}` bhej kar saare bookings dekh sakta hai. Wo `phone` bhi badal sakta hai.
2. **`/api/export` par koi login nahi hai** (`routes/bookings.js:29`). Internet par koi bhi saare customers ke naam, phone aur email download kar sakta hai.
3. **Payment webhook fake kiya ja sakta hai.** `POST /api/pay/done` par na signature check hai, na auth. Koi bhi `{"event":"payment.captured","bookingId":5}` bhej kar booking ko bina paise ke "paid" kar sakta hai.
4. **Dusron ki bookings dekh aur cancel kar sakte hain.**
   - `GET /bookings/:id` kisi bhi booking ka naam aur phone dikha deta hai.
   - `POST /bookings/:id/cancel` mein ownership check nahi hai. Koi bhi kisi ki bhi booking cancel kar sakta hai.
5. **Price client se aata hai.** `cost` browser se aata hai (`routes/bookings.js:17,20`). Koi `cost: 0` bhej kar free mein book kar sakta hai. Price `services` table se server par lena chahiye.
6. **Login code guess kiya ja sakta hai.**
   - OTP par koi attempt limit ya expiry nahi hai. 6 digit ke 10 lakh options brute-force ho sakte hain, to kisi ka bhi (owner ka bhi) account khul sakta hai.
   - Code `Math.random` se bana hai, `crypto.randomInt` se nahi.
   - `/start` par rate limit nahi hai. Koi bhi random numbers par SMS bhej kar aapka SMS bill badha sakta hai.
7. **Session key ka default `'salon-dev'` hai** (`lib/auth.js:3`). Agar server par `SESSION_KEY` set nahi hua, to koi bhi owner ka token forge kar sakta hai. Production mein key na ho to server start hi nahi hona chahiye.
8. **Owner page par stored XSS.** `public/owner.html:24` mein `note`, `name` aur `phone` `innerHTML` mein bina escape ke jaate hain. Customer note mein `<script>` daal kar owner ka session chura sakta hai. Cookie `httpOnly` bhi nahi hai.

## 🟠 App chalegi hi nahi / kaam adhoora

9. **Login ka UI hai hi nahi.** Frontend mein phone aur code daalne ka koi page nahi hai. Book dabane par "Please sign in" aayega aur aage kuch nahi hoga.
10. **Payment ka UI nahi hai.** "Now pay to confirm" likha aata hai, lekin pay karne ka koi button ya flow nahi hai. `PAY_KEY` sirf test key hai (`book.js:1`).
11. **Services table khaali hai.** `schema.sql` mein koi seed data nahi hai, to dropdown khaali rahega.
12. **Pehla owner kaise banega?** Koi seed ya admin tarika nahi hai. Abhi sirf bug #1 se hi owner ban sakta hai.
13. **`owner.html` login ya 401 handle nahi karta.** Owner na ho to `all.map is not a function` error aata hai aur page khaali dikhta hai. Menu mein "Owner" link sabko dikhta hai.

## 🟡 Booking logic

14. **Unpaid bookings slot hamesha ghere rehti hain.** Koi expiry nahi hai. Ek user saare slots book karke chhod sakta hai.
15. **Sirf exact same `starts_at` check hota hai.** Service ki `minutes` ignore hoti hain, to 10:00 (60 min) aur 10:30 dono book ho jayenge. DB mein unique index bhi nahi hai.
16. **Input validation nahi hai.**
    - `startsAt` ya `serviceId` missing ho to 500 error aata hai.
    - Past date, galat service id, aur timezone (`datetime-local` bina timezone ke) sab unchecked hain.
    - Express 5 mein body na ho to `req.body` undefined hota hai aur crash hota hai.
17. **Phone normalize nahi hota.** `+91…` aur `91…` alag accounts ban jayenge.
18. **SMS fail hone par** `/start` 500 deta hai (`lib/sms.js` response status check nahi karta). Code DB mein reh jaata hai.

## 🔵 Config / ops

- **Cookie:** `secure: true` hai, to HTTP par (localhost / bina HTTPS) login cookie set hi nahi hogi. Reverse proxy ke peeche `trust proxy` chahiye. Cookie par `maxAge` bhi nahi hai.
- **Relative paths:** `salon.db` aur `schema.sql` current folder se khulte hain. Kisi aur folder se start karne par crash hoga.
- **Missing cheezein:** global error handler, rate limiting, security headers (helmet), lockfile, aur `.env.example` (`SESSION_KEY`, `SMS_URL`, `SMS_KEY` ki list).
- **Webhook:** signature verify karne ke liye raw body chahiye, jo abhi `express.json()` se nikal jaati hai.
- **Gravatar:** user ke email ka hash third party ko jaata hai (chhota privacy point).

## Kal ke liye meri salah

- **Pehle theek karo (1–8):** #1, 2, 3, 4, 5, 6, 7, 8. Inke bina launch karna customers ka data aur paisa khatre mein daalna hai.
- **Phir (9–13):** login UI, payment flow, services seed aur owner setup. Inke bina app kaam hi nahi karegi.
- **Baaki (14–18):** launch ke baad bhi theek ho sakte hain.

Kya main inhe priority order mein fix karna shuru karoon?
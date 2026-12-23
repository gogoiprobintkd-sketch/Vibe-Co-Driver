Maine saari 16 files padh li hain. App chalayi nahi, kyunki chalane se `salon.db` ban jaata aur aapne kuch change karne se mana kiya tha. Neeche jo hai wo code padhne se mila hai, live test se nahi.

**Meri salaah:** abhi is haal mein launch mat karo. Neeche ke A aur B section ke issues se koi bhi customer ka data dekh sakta hai, free mein book kar sakta hai, ya owner ban sakta hai. A aur B ke fix chhote hain, lagbhag 1 din ka kaam.

## A. Launch blockers (app kaam hi nahi karegi)

1. **Login ka koi screen nahi hai.** `public/index.html` aur `book.js` mein sign-in UI nahi hai. Customer "Book" dabayega to "Please sign in" aayega aur wo aage nahi badh sakta. Profile aur "meri bookings" ka bhi UI nahi hai.
2. **Services table khaali hai.** `schema.sql` mein koi seed data nahi hai, isliye dropdown khaali rahega.
3. **Payment ka flow adhoora hai.** Booking ke baad "Now pay to confirm" dikhta hai, par pay ka button ya redirect nahi hai (`book.js:10`). `PAY_KEY` bhi test key hai (`book.js:1`).
4. **Owner banane ka tareeka nahi hai.** Koi seed ya admin flow nahi hai. Abhi owner sirf DB mein haath se role badalne se ya neeche wale hole (B1) se banta hai.

## B. Security (sabse khatarnaak)

1. **Koi bhi khud ko owner bana sakta hai.** `routes/profile.js:9` mein `...req.body` seedha spread hota hai. Koi bhi logged-in user `{"role":"owner"}` bhejke owner ban jaata hai, aur phir saare customers ke phone aur bookings dekh sakta hai. Wo bina OTP ke apna `phone` bhi badal sakta hai.
2. **`/api/export` par login ki zaroorat nahi** (`bookings.js:29`). Koi bhi URL kholke saare customers ke naam, phone, email aur visit count download kar sakta hai.
3. **Payment webhook par koi verification nahi** (`pay.js:5`). Koi bhi `POST /api/pay/done` bhejke kisi bhi booking ko free mein "paid" bana sakta hai. Signature check nahi hai, amount check nahi hai.
4. **Price client se aata hai** (`bookings.js:17`, `book.js:8`). Browser mein `cost: 0` bhejke ₹0 mein booking ho jaati hai. `serviceId` bhi check nahi hota.
5. **Dusre ki booking dekh aur cancel kar sakte hain.**
   - `GET /bookings/:id` (`bookings.js:11`) mein ownership check nahi hai. Koi bhi id badalke dusron ka naam aur phone dekh sakta hai.
   - `POST /bookings/:id/cancel` (`bookings.js:24`) mein bhi ownership check nahi hai. Koi bhi kisi ki bhi booking cancel kar sakta hai.
6. **Owner page par XSS** (`owner.html:5`). `note` aur `name` `innerHTML` mein bina escape ke jaate hain. Customer note mein `<img src=x onerror=...>` likhega to wo owner ke browser mein chalega. Session cookie `httpOnly` nahi hai (`login.js:19`), isliye owner ka session chura sakta hai.
7. **Session key ka default `'salon-dev'`** (`auth.js:3`). Production mein `SESSION_KEY` set na ho to koi bhi kisi bhi user (owner `id:1`) ka token bana sakta hai.
8. **OTP login kamzor hai** (`login.js`):
   - Galat code ki koi limit nahi hai. 6 digit ka code brute-force ho sakta hai, isliye kisi ka bhi account (owner ka bhi) khul sakta hai.
   - Code expire nahi hota.
   - Code `Math.random` se banta hai, `crypto` se nahi.
   - `/start` par rate limit nahi hai. Koi script se SMS bhejta rahe to aapka SMS bill badhega.
   - Phone ka validation ya normalize nahi hota. `+91...` aur `91...` do alag accounts ban jaate hain.
   - `SMS_URL` galat ya set na ho to `/start` 500 deta hai.

## C. Booking logic

1. **Unpaid booking slot rok leti hai.** `status != 'cancelled'` wala check `new` status ko bhi slot-taken maanta hai (`bookings.js:18`). Koi bhi bina pay kiye saare slots book karke block kar sakta hai. Unpaid booking ko expire karne ka koi tareeka nahi hai.
2. **Double-booking check kamzor hai.** Ye sirf `starts_at` ke exact string match par chalta hai.
   - Service ki duration (`minutes`) use nahi hoti, to 10:00 ki 60 min booking ke beech 10:30 bhi book ho jaata hai.
   - `…T10:00` aur `…T10:00:00` alag maane jaate hain.
   - DB mein unique constraint nahi hai.
   - Ek hi process ho to race nahi hota, par do instance chalane par ho sakta hai.
3. **Time ka validation nahi hai.** Khaali time, beet chuka time ya salon band hone ke baad ka time sab accept ho jaata hai. `book.js` mein time khaali ho to bhi request chali jaati hai.
4. **Paid booking bhi cancel ho jaati hai**, aur refund ka koi logic nahi hai.

## D. Baaki problems

- **Error handling:**
  - `book.js:7`: services load nahi hui to `s` undefined hota hai aur crash hota hai. Network fail hone par "Book" button disabled hi reh jaata hai.
  - `owner.html:4`: 401 aane par `all.map` fail hota hai aur page khaali dikhta hai. Is page mein menu aur cancel ya status ka button bhi nahi hai.
  - `server.js` mein error handler, rate limit, helmet aur `trust proxy` nahi hain.
- **DB aur deploy:**
  - `db.js` mein `salon.db` aur `schema.sql` ke path current directory se bante hain, isliye alag folder se start karne par toot jaata hai.
  - Agar hosting ki disk temporary hai (free tier), to har deploy par saara data jaayega. Backup ka plan nahi hai.
  - `package-lock.json` nahi hai, isliye install reproducible nahi hai. Node 18 ya usse upar chahiye (`fetch` ki wajah se), par `engines` set nahi hai.
  - `bookings.user_id` par foreign key nahi hai, aur koi index nahi hai.
- **Profile:** email verify nahi hota, aur phone badalne par OTP nahi lagta. Phone kisi aur ka ho to unique-constraint error se 500 aata hai.
- **Chhoti baat:** Gravatar ka URL email ka md5 hash bahar bhejta hai. Isse dhyan rakhna hai, par ye blocker nahi hai.

## Fix ka order (jab aap kahenge)

1. B1 (role), B2 (export), B3 (webhook), B5 (IDOR), B6 (XSS), B7 (session key) aur B4 (price server se). Ye sab 1-2 line ke fix hain.
2. OTP ki attempt limit aur expiry, aur cookie `httpOnly`.
3. Login UI, services seed, owner seed aur payment flow.
4. Booking overlap aur unpaid expiry.

Bolo to main ye sab fix kar deta hoon. Pehle blocker (A) aur security (B) se shuru karunga, aur har step ke baad batata rahunga.
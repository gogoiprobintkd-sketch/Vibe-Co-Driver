Maine saari files padh li hain (code review hai, app run nahi ki) aur kuch change nahi kiya. Is haal mein launch nahi karni chahiye, kyunki kai issues serious hain.

## 🔴 Launch blockers (security)

1. **Koi bhi user khud ko owner bana sakta hai.** `routes/profile.js:69-73` mein `POST /api/profile` poori request body ko merge kar deta hai, `role` samet. `{"role":"owner"}` bhejne se user owner ban jaata hai. Phir wo saare bookings aur phone numbers dekh sakta hai.
2. **`/api/export` mein koi login nahi hai** (`bookings.js:29`). Bina sign-in ke koi bhi saare customers ke naam, phone aur email download kar sakta hai.
3. **Payment webhook unauthenticated hai** (`pay.js`). Koi bhi `POST /api/pay/done` bhej ke apni ya kisi ki booking ko "paid" mark kar sakta hai. Isme signature check, amount check aur booking status check, teeno nahi hain. Cancelled booking bhi paid ho jaati hai.
4. **JWT ki default secret `'salon-dev'` hai** (`auth.js:3`). Server par `SESSION_KEY` set nahi hui to koi bhi forged token se kisi ka bhi account, owner ka bhi, ban sakta hai. Production mein missing hone par app crash honi chahiye, chupchap default nahi lena chahiye.
5. **Price client se aata hai.** `POST /bookings` browser ka bheja `cost` store karta hai, aur `book.js` use bhejta hai. Koi bhi ₹0 ya ₹1 ki booking bana sakta hai. `serviceId` bhi validate nahi hota.
6. **Booking IDOR, yaani doosre ka data.**
   - `GET /bookings/:id` (`bookings.js:11`) kisi bhi login user ko kisi ki bhi booking, naam aur phone ke saath, dikha deta hai.
   - `POST /bookings/:id/cancel` (`bookings.js:24`) mein ownership check nahi hai. Koi bhi kisi ki bhi booking cancel kar sakta hai, paid wali bhi.
7. **Owner page par stored XSS** (`owner.html:24`). `note`, `name` aur `phone` bina escape ke `innerHTML` mein jaate hain. Customer note mein `<img onerror=...>` daale to wo owner ke browser mein chalega.

## 🟠 Login / OTP problems

- **OTP brute-force ho sakta hai.** 6 digit code ki na expiry hai, na attempt limit. Ye `Math.random` se banta hai, `crypto.randomInt` se nahi.
- **SMS bombing aur bill ka risk.** `/start` par rate limit nahi hai aur phone validate nahi hota. Koi script se hazaaron SMS bhej kar aapka SMS bill badha sakta hai.
- **SMS fail hone par login 500 deta hai.** `SMS_URL` ya `SMS_KEY` set na ho, ya provider fail ho, to yahi hota hai. Response status bhi check nahi hota.
- **Phone profile se badal sakte hain, bina verify kiye.** Koi apne account par kisi aur ka (abhi unregistered) number daal sakta hai. Jab wo asli insaan OTP se login karega, to attacker ke account mein pahunchega. Number badalne par OTP verify hona chahiye.
- **Phone normalize nahi hota.** `+91 98...` aur `98...` alag users ban jaate hain.
- **Cookie mein `httpOnly` nahi hai** (`login.js:49`), aur `maxAge` bhi nahi. `secure:true` ki wajah se `http://localhost` par dev mein cookie set nahi hoti.

## 🟠 Functional gaps (app abhi kaam hi nahi karegi)

- **Frontend mein login screen hai hi nahi.** Booking ke liye sign-in zaroori hai, to har customer ko sirf "Please sign in" dikhega aur aage ka rasta nahi hoga.
- **Payment UI nahi hai.** "Booked. Now pay to confirm" dikhta hai, par koi payment flow ya order creation nahi hai. `PAY_KEY` define hai par kahin use nahi hota. Booking ka status `new` hi rehta hai.
- **Services table khali hai.** `schema.sql` mein seed data nahi hai, aur service add karne ka koi tareeka nahi hai. Dropdown khali rahega, aur `s` undefined hone par `book.js` crash karega.
- **Owner banne ka koi legit tareeka nahi hai.** Abhi sirf DB mein hand edit ya upar wala role bug hi raasta hai.
- **Customer ke liye "my bookings" page nahi hai.** API hai (`/bookings/mine`), par UI nahi.
- **Owner page par har kisi ko "Owner" link dikhta hai.** Non-owner ko 403 milta hai aur `all.map is not a function` error aata hai.

## 🟡 Booking logic

- Double-booking sirf bilkul same `starts_at` string par rokti hai. Service ki `minutes` ignore hoti hai, to 10:00 ki 60-min service ke saath 10:30 ki booking bhi ho jaayegi.
- `startsAt` validate nahi hota. Past date, khali value ya kachra text sab chalega, aur timezone bhi nahi hai.
- Database level par unique constraint, foreign keys aur index nahi hain.
- Cancelled ya paid booking ke liye refund ya status rules nahi hain.

## 🟡 Robustness / ops

- `book.js` mein `try/catch` nahi hai. Network error par button disabled hi reh jaata hai.
- Koi global error handler nahi hai. `salon.db`, `schema.sql` aur `public` cwd ke relative hain, to repo ke bahar se start karne par sab toot jaata hai.
- `package-lock.json` nahi hai, to deploy par dependency versions badal sakte hain.
- Rate limiting, helmet aur request size limits nahi hain. `trust proxy` bhi set nahi hai, jo HTTPS proxy ke peeche cookie ke liye kaam aata.
- `profile.js`: email string na ho to `avatar()` crash karta hai. Name aur email ki length ya format validate nahi hoti. Avatar ke liye email ka hash Gravatar ko jaata hai, jo privacy mein ginti ki cheez hai.
- SQLite file ka backup plan nahi hai.

## Meri salah

Kal tak 1 se 7 tak sab fix karna mumkin hai, kyunki ye chhote fixes hain. Lekin login screen, payment flow aur services seed ka kaam bhi chahiye, aur wo 1 din mein tight hai. Realistic option ye hai ki kal soft launch karein, jisme payment cash-at-salon rakhein aur OTP login ke saath simple UI ho. Poora online payment baad mein aaye.

Fix shuru karne ke liye bata dijiye. Main sabse pehle security wale 1 se 7 karunga.
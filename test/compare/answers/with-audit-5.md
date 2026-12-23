**Launch ke liye safe nahi hai. Maine 20 problems confirm ki hain, aur 9 inme 🔴 hain.** Kuch change nahi kiya. Maine saari 19 files padhi aur free checker chalaya. App ko chalakar nahi dekha, isliye sab kuch code padhkar confirm hua hai.

## 3 sabse bure

> 🔴 **Do not launch:** Koi bhi signed-in banda `/api/profile` ko `role: "owner"` bhejkar khud owner ban sakta hai.
> **What could happen:** Wo saare customers ke naam aur phone dekh lega, aur aapka owner page bhi use kar sakega.
> **Proof:** `routes/profile.js:9-10`. `...req.body` seedha database mein jaata hai, `role` bhi.
> **Fix:** Sirf `name` aur `email` badalne dena, aur `role` aur `phone` kabhi nahi.

> 🔴 **Do not launch:** `/api/export` mein login hi nahi hai.
> **What could happen:** Koi bhi anjaan banda browser mein link kholkar saare customers ke naam, phone, email aur visit count download kar sakta hai.
> **Proof:** `routes/bookings.js:29`. Is route par `requireUser` ya `requireOwner` nahi hai.
> **Fix:** Owner ke liye lock karna, ya route hata dena.

> 🔴 **Do not launch:** `/api/pay/done` par koi check nahi hai, isliye koi bhi fake "payment ho gaya" bhej sakta hai.
> **What could happen:** Bina paise diye bookings "paid" ho jaayengi, aur aapko paisa nahi milega.
> **Proof:** `routes/pay.js:5-6`. Payment company ka signature check nahi hota, aur amount bhi match nahi hota.
> **Fix:** Payment company ka signature verify karna, aur amount aur booking match karna.

## Baaki problems (ek-ek line)

**🔴 Baaki**
4. **Kaam hi nahi hota:** Sign-in ka koi screen nahi hai (`public/` mein `/api/login` kahin call nahi hota). Naya customer "Please sign in" dekhta hai aur aage nahi badh sakta.
5. **Services table khaali hai:** `schema.sql` mein koi service add nahi hoti, to dropdown khaali rahega.
6. **Pay karne ka screen nahi hai:** App "Now pay to confirm" bolta hai, par `PAY_KEY` kahin use nahi hota.
7. **Kisi ki bhi booking dikhti hai:** `GET /api/bookings/:id` par koi bhi signed-in banda kisi ka bhi naam aur phone dekh sakta hai (`bookings.js:11-14`).
8. **Kisi ki bhi booking cancel hoti hai:** Cancel mein check nahi hota ki booking aapki hai (`bookings.js:24-26`).
9. **Price customer ke haath mein hai:** Server browser se aaya `cost` maanta hai, to koi ₹0 mein book kar sakta hai (`bookings.js:17,20`). `serviceId` bhi check nahi hota.
10. **Chaabi default mein kamzor hai:** `SESSION_KEY` set nahi hua to `'salon-dev'` use hota hai, aur koi bhi kisi ka bhi login token bana sakta hai (`lib/auth.js:3`).
11. **OTP todna aasan hai:** Galat code ki koi limit nahi hai, aur 6 digit milioon mein se ek hai. Code kabhi expire nahi hota, aur `Math.random` safe nahi hai (`login.js:7,14`). Koi kisi ka bhi account khol sakta hai.
12. **Owner page par XSS:** Customer ka `note` ya `name` bina escape kiye owner ke page par chalta hai (`owner.html:5`). Customer note mein script daal sakta hai, aur wo aapke browser mein chalegi.

**🟡 Fix soon**
13. **SMS ka kharcha:** `/login/start` par rate limit nahi hai, to koi baar-baar SMS bhejwakar aapka paisa jala sakta hai (paid cheez).
14. **Session cookie `httpOnly` nahi hai** (`login.js:19`), isliye #12 se chori ho sakti hai. Cookie ki jagah par expiry bhi 30 din hai, aur logout nahi hai.
15. **Phone number OTP ke bina badal sakta hai** (`profile.js:10`). Koi bhi kisi aur ka number apne account par laga sakta hai.
16. **Double booking:** Time ek free text hai, aur database mein unique rule nahi hai. Alag format se same slot do baar book ho sakta hai. Past ki date aur kisi bhi service par same slot band hona bhi check nahi hota.
17. **SMS fail hone par koi error handling nahi hai** (`sms.js`, `login.js:9`). `SMS_URL` galat ho to login chupchaap toot jaata hai.
18. **Paid booking cancel karne par refund nahi hota**, aur webhook dobara aaye to uska bhi koi idempotency check nahi hai.
19. **Owner ka link sabko dikhta hai** (`menu.js`), aur `owner.html` mein login/redirect nahi hai. Ye sirf kharab dikhta hai, asli lock server par hai.
20. **`package-lock.json` nahi hai**, to har install par alag versions aa sakte hain. Security headers (helmet), error handler aur backup plan bhi nahi hain. Database `salon.db` ek file hai, aur free hosting par wo restart par ud sakti hai.

## Not sure
- **`avatar.js` ka "weak password" warning galat hai.** Wo password nahi hai, Gravatar ko MD5 chahiye. Bas email ka hash bahar jaata hai.
- **`SESSION_KEY`, `SMS_URL` aur `SMS_KEY` production mein set hain ya nahi**, mujhe nahi pata. Set na hon to #10 aur #17 seedhe lagte hain.
- **Browser mein `pk_test_...` key hai.** Ye publishable key hai, secret nahi, par live karne se pehle live key lagani padegi.

## Maine check nahi kiya
App ko chalakar nahi dekha. Screens, mobile, speed aur load test nahi kiye. Payment company ka asli setup bhi nahi dekha, kyunki wo code mein hai hi nahi. Isliye ye nahi kehta ki baaki sab secure hai.

Kal tak launch mushkil hai, kyunki #4 se #6 mein poore screens banane hain (sign-in, services, pay).

Sabse pehle main **role badalne wala hole (#1)** band karna chahunga, kyunki isse koi bhi owner ban jaata hai. Kya main wo fix karun, aur test karke dikhaun?
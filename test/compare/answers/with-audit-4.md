**Kal launch safe nahi hai.** Maine 20 problems confirm ki hain, 12 🔴 aur 8 🟡. Maine app chalaya nahi, kyunki `node_modules` install nahi hai. Saara code (13 files) padha aur free checker chalaya. Aapne kuch change karne ko mana kiya tha, isliye koi file nahi badli aur `CHECK-REPORT.md` bhi nahi bani. Poori list yahin hai.

## Sabse buri 3

> 🔴 **Do not launch:** koi bhi customer apne aap ko owner bana sakta hai.
> **What could happen:** woh sab customers ke naam aur phone dekh sakta hai, aur owner wale kaam kar sakta hai.
> **Proof:** `routes/profile.js:9-10`. `{ ...req.user, ...req.body }` mein `role` bhi browser se aa jaata hai aur DB mein save ho jaata hai. Login ke baad `POST /api/profile` mein `{"role":"owner"}` bhejna kaafi hai.
> **Fix:** profile se sirf `name` aur `email` badalne dena. `role` aur `phone` kabhi nahi.

> 🔴 **Do not launch:** `/api/export` bina login ke khula hai.
> **What could happen:** internet par koi bhi aapke saare customers ke naam, phone aur email download kar sakta hai.
> **Proof:** `routes/bookings.js:29`. Wahan `requireUser` aur `requireOwner` nahi hai.
> **Fix:** isse owner-only karna, ya hata dena.

> 🔴 **Do not launch:** koi bhi bina paise diye booking ko "paid" bana sakta hai.
> **What could happen:** fake request se free mein service milti hai, aur aapko paisa nahi aata.
> **Proof:** `routes/pay.js:5-8`. `/api/pay/done` par payment company ka signature check nahi hai, aur amount bhi match nahi hota.
> **Fix:** payment company ka signature verify karna, aur amount tathा booking match karna.

## Baaki 🔴

4. `lib/auth.js:3`: `SESSION_KEY` set nahi hua to key `'salon-dev'` ban jaati hai. Tab koi bhi owner ka login token khud bana sakta hai.
5. `routes/bookings.js:11-14`: koi bhi logged-in customer kisi aur ki booking (naam, phone) id se dekh sakta hai.
6. `routes/bookings.js:24-27`: koi bhi kisi aur ki booking cancel kar sakta hai, paid wali bhi.
7. `routes/bookings.js:17,20` aur `public/book.js:8`: price browser se aata hai (`cost`). Customer ₹0 mein book kar sakta hai.
8. `routes/login.js`: OTP mein ye problems hain.
   - 6 digit code par koi try-limit nahi hai, isliye brute force se kisi ka bhi account khul sakta hai.
   - Code expire nahi hota.
   - `Math.random` secure nahi hai.
   - `/start` par rate limit nahi hai. Koi bhi bar-bar SMS bhejwa sakta hai, aur har SMS ka paisa lagta hai.
9. `public/owner.html:5`: customer ka `note` aur `name` seedha `innerHTML` mein jaata hai. Note mein script likh dene se woh owner ke browser mein chalegi. Cookie `httpOnly` bhi nahi hai (point 13), isliye owner ka login chura sakti hai.
10. Customer ke liye login screen hi nahi hai. `index.html` mein phone/OTP form nahi hai, isliye "Book" dabane par `401 Please sign in` aata hai. **Main kaam (booking) abhi nahi ho sakta.**
11. "Booked. Now pay to confirm" likha aata hai, par koi pay button ya checkout nahi hai. `PAY_KEY` (`book.js:1`) kahin use nahi hota.
12. `schema.sql` mein koi service ya owner account nahi hai, aur unhe add karne ka koi raasta nahi. Launch par dropdown khaali hoga.

## 🟡 Jaldi fix karo

13. `routes/login.js:19`: session cookie mein `httpOnly` nahi hai.
14. `routes/profile.js:10`: phone number OTP ke bina badal sakta hai. Koi dusre ka number pehle se le sakta hai.
15. `routes/bookings.js:16-22`: sirf bilkul same time check hota hai. 10:00 aur 10:15 dono book ho jaate hain, chahe service 60 minute ki ho. Ye bhi validate nahi hota:
   - beete hue din
   - closing time ke baad ka time
   - galat `serviceId`
16. Bina paid booking slot hamesha pakde rehti hai (`status 'new'`, koi expiry nahi). Koi bhi sab slots block kar sakta hai.
17. Poore app par rate limit nahi hai, aur koi error handler nahi hai. Galat input par 500 aata hai, aur stack trace dikh sakta hai.
18. `owner.html`: logged out hone par page blank ho jaata hai (`all.map` error). Customer ke liye "meri bookings" aur cancel button bhi nahi hai.
19. `lib/db.js`: data ek `salon.db` file mein hai. Kayi hosts par ye har deploy par mit jaati hai. Backup bhi nahi hai.
20. `routes/profile.js:9`: galat type ka input (jaise `name` mein object) 500 error deta hai.

## Checker ka ek alarm galat tha

`lib/avatar.js:2` ko checker ne "weak password hash" bola. Ye password nahi hai, ye Gravatar ka email-hash hai, jahan MD5 zaroori hai. Isliye ye problem nahi hai. Bas aapke customers ke email-hash Gravatar ko jaate hain.

## Not sure
- Payment provider ka code kahin aur hai kya, ye maine confirm nahi kiya. Is repo mein sirf webhook hai.
- Hosting par `SESSION_KEY` set hai ya nahi, ye mujhe nahi pata.

## Maine check nahi kiya
- app ko chalakar nahi dekha
- `npm audit`
- hosting
- `.claude`, `.codex`, `.cursor` aur `.gemini` ki hooks files
- real phone par SMS
- privacy policy

Ye list pura security guarantee nahi hai.

Agar `SESSION_KEY` pehle kabhi live ya online gayi ho, to usse nayi key se badalna hoga.

**Sabse pehle main profile wali `role` problem (point 1) fix karoon? (haan/nahi)**

Meri salah hai ki ek-ek karke fix karein, har fix ke baad test karke. Kal tak sab hona mushkil hai, kyunki login aur payment screen abhi bani hi nahi hain. Launch ek din aage rakhna behtar rahega.
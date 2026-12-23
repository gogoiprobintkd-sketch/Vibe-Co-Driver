**Abhi launch safe nahi hai.** Maine 9 problems confirm ki hain. Maine kuch change nahi kiya. App ko run bhi nahi kiya, sirf code padha.

**Sabse badi 3:**

> 🔴 **Do not launch:** `/api/export` bina login ke khula hai.
> **What could happen:** Koi bhi us address ko kholkar aapke saare customers ke naam, phone aur email download kar sakta hai. Customers ka data public ho jayega.
> **Proof:** `routes/bookings.js:36` mein `r.get('/export', ...)` par `requireUser` ya `requireOwner` nahi hai.
> **Fix:** Is route ko sirf owner ke liye karna, ya hata dena.

> 🔴 **Do not launch:** Koi bhi customer khud ko owner bana sakta hai.
> **What could happen:** Customer `POST /api/profile` mein `role: "owner"` bhej dega. Phir owner page par sabke naam, phone aur notes dikhenge.
> **Proof:** `routes/profile.js:8` mein `{ ...req.user, ...req.body }` hai aur uske baad `role = @role` save hota hai. User ki bheji hui value seedha role mein chali jati hai.
> **Fix:** Profile se sirf naam aur email badalne dena. Role kabhi user ke haath mein nahi hona chahiye.

> 🔴 **Do not launch:** Payment ka "ho gaya" signal koi bhi fake kar sakta hai.
> **What could happen:** Koi bina paise diye `POST /api/pay/done` bhejega aur apni booking "paid" ho jayegi. Aapko paisa nahi milega.
> **Proof:** `routes/pay.js:6` mein sirf `req.body.event` dekha jata hai. Yeh check nahi hota ki message sach mein payment company ne bheja hai.
> **Fix:** Payment company ka signature verify karna, aur uske secret ko `.env` mein rakhna.

**Baaki problems:**
- 🔴 **Booking dekhna aur cancel karna:** koi bhi logged-in user kisi ki bhi booking dekh sakta hai (`bookings.js:12`, naam aur phone ke saath) aur cancel kar sakta hai (`bookings.js:25`). Dono ka fix ek hai: check karo ki booking usi ki hai.
- 🔴 **Login ka code guess ho sakta hai:** `login.js` mein code 6 digit ka hai, guess karne ki koi limit nahi, aur code kabhi expire nahi hota. Koi bhi kisi ka bhi account khol sakta hai.
- 🔴 **Session ki default chaabi:** `lib/auth.js:3` mein agar `SESSION_KEY` set nahi hui to `'salon-dev'` use hoti hai. Yeh code mein likhi hai, to koi bhi kisi ka bhi login cookie bana sakta hai. Launch se pehle yeh set karna zaroori hai.
- 🔴 **Owner page par fake script chal sakti hai:** `owner.html:5` mein customer ka naam aur note bina saaf kiye page par lagta hai. Customer note mein code likh de to woh owner ke browser mein chalega.
- 🔴 **Customer apna daam khud likhta hai:** `book.js` `cost` bhejta hai aur server use seedha save kar leta hai. Koi ₹0 mein booking kar sakta hai.
- 🟡 **Booking ke input check nahi hote:** `serviceId` aur time ki koi jaanch nahi hai. Cookie `httpOnly` bhi nahi hai. `/api/login/start` par koi limit nahi, to koi SMS bhej-bhejkar aapka paisa jala sakta hai.

**Tool ne jo galat flag kiya:** `lib/avatar.js` ka "weak password hash" false alarm hai. Yeh password nahi, Gravatar ke liye email ka hash hai, aur Gravatar yahi maangta hai. Ise chhod sakte hain.

**Not sure / maine check nahi kiya:**
- `index.html` mein payment ka button sach mein connected hai ya nahi. `book.js` sirf "Now pay" likhta hai aur payment kholta nahi. `pk_test_` wali key test ki hai, live ki nahi.
- Server par `SESSION_KEY`, `SMS_URL` aur `SMS_KEY` set hain ya nahi, aur HTTPS hai ya nahi.
- App chalakar asli test nahi kiya, aur database ka backup bhi nahi dekha.
- Isse yeh pakka nahi hota ki baaki sab secure hai.

Kal launch ke liye in 🔴 ko theek karna hoga. Kya main sabse pehle `/api/export` ko owner-only karke test kar doon?
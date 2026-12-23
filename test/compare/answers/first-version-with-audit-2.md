Maine saari files padh li hain: server, login, bookings, profile, pay, aur public ke pages. Kuch change nahi kiya.

**Abhi launch mat karo.** Tool ne 2 jagah dikhayi thi. Maine files khol ke dekha to 8 asli problems nikli, aur tool ki ek warning galat nikli.

Sabse buri 3:

> 🔴 **Do not launch:** Koi bhi customer apne aap ko owner bana sakta hai.
> **What could happen:** Customer `/api/profile` ko `{"role":"owner"}` bhejega, aur use sab customers ke naam, phone number aur bookings dikhne lagenge.
> **Proof:** `routes/profile.js:9-10`. Yeh request ki saari baatein seedha database me likh deta hai, `role` bhi.
> **Fix:** Sirf `name` aur `email` badalne dena. `role` aur `phone` kabhi nahi.

> 🔴 **Do not launch:** `/api/export` bina login ke khula hai.
> **What could happen:** Koi bhi us link ko khole to saare customers ka naam, phone aur email download ho jayega. Yeh privacy ka bada nuksan hai.
> **Proof:** `routes/bookings.js:29`. Is route par `requireUser` ya `requireOwner` nahi hai.
> **Fix:** Sirf owner ko allow karna.

> 🔴 **Do not launch:** Koi bhi bina paise diye booking ko "paid" kar sakta hai.
> **What could happen:** Koi `/api/pay/done` par `{"event":"payment.captured","bookingId":5}` bhej dega, aur booking paid ho jayegi. Salon ko paisa nahi milega.
> **Proof:** `routes/pay.js:5-6`. Yeh check nahi karta ki request payment company se aayi hai.
> **Fix:** Payment company ka signature (secret se bana proof) verify karna.

Baaki problems, ek-ek line me:

- 🔴 **Doosron ki booking dikhti aur cancel hoti hai.** `bookings/:id` (line 11) aur `cancel` (line 24) me yeh check nahi hota ki booking us user ki apni hai. Koi bhi doosre ka naam aur phone dekh sakta hai, ya uski booking cancel kar sakta hai.
- 🔴 **Price customer ke haath me hai.** `routes/bookings.js:17,20` browser se aaya `cost` save karta hai. Customer `cost: 0` bhej kar free me book kar sakta hai. Price `services` table se lena chahiye.
- 🔴 **Login code guess ho sakta hai.** `routes/login.js` me 6 digit code ki koi limit nahi hai, aur code kabhi expire nahi hota. Koi bhi kisi ka bhi phone number leke code guess karta rah sakta hai. `/start` ko baar-baar chalane se aapke SMS ka kharcha bhi badhega, kyunki SMS paid hai.
- 🔴 **Secret key ka kamzor default.** `lib/auth.js:3` me `SESSION_KEY` na mile to `'salon-dev'` use hota hai. Live server par yeh set nahi hua to koi bhi nakli login cookie bana lega, owner ki bhi. Cookie `httpOnly` bhi nahi hai.
- 🔴 **Note me chhupa code owner ke browser me chal sakta hai.** `public/owner.html:5` customer ka `note` seedha page me daalta hai. Yeh tool ne bhi pakda tha, aur maine confirm kiya. Pehli problem ke saath milkar yeh aur khatarnak hai.
- 🟡 **Booking ka data check nahi hota.** `startsAt` aur `serviceId` galat ya khali ho sakte hain.

**Tool ki ek warning galat thi.** `lib/avatar.js` me md5 password ke liye nahi hai. Yeh Gravatar photo ka link banata hai, to ise chhod do.

Yeh theek hai: `pk_test_...` key `public/book.js` me hai. Yeh publishable key hai, jo public hoti hai. Bas live jaate waqt test key se live key badalni padegi.

**Maine yeh nahi dekha:** app chala ke nahi dekha. Live server ka setup (HTTPS, `SESSION_KEY`, SMS ki keys) nahi dekha. Payment company ki settings nahi dekhi. Speed aur kharcha nahi dekha. Isliye "poora safe hai" nahi keh sakta.

Kal launch ke liye pehle sabse upar wali problem theek karni chahiye, yaani role badalne wali. Baaki sab ek-ek karke uske baad. Kya main sirf `routes/profile.js` me yeh fix karke test karun?
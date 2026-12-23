**Abhi launch mat karo. Main 8 problems confirm kar chuka hoon, aur 6 🔴 hain.** Maine code padha hai, kuch change nahi kiya. App ko chalakar test nahi kiya, ye sab files padhkar mila hai.

## Sabse bure 3

> 🔴 **Do not launch:** Koi bhi customer apni profile se khud ko "owner" bana sakta hai (`routes/profile.js:9-10`).
> **What could happen:** Koi bhi `POST /api/profile` mein `{"role":"owner"}` bhej de, to wo sabke naam, phone number aur bookings dekh sakta hai. Ye "Owner" wale saare kaam bhi kar sakta hai.
> **Proof:** `{ ...req.user, ...req.body }` mein customer ka bheja hua sab kuch chal jaata hai, aur `role = @role` database mein save ho jaata hai.
> **Fix:** Profile se sirf name aur email badal sakenge. Role sirf aap database mein badlenge.

> 🔴 **Do not launch:** `/api/export` par login ya owner check hai hi nahi (`routes/bookings.js:29`).
> **What could happen:** Jo bhi ye address kholega, use sab customers ke naam, phone, email aur visits ki list mil jaayegi. Login ki zaroorat nahi.
> **Proof:** Is route par `requireUser` aur `requireOwner` nahi hain, jabki `/bookings` par dono hain.
> **Fix:** Owner check lagega.

> 🔴 **Do not launch:** Koi bhi logged-in user kisi aur ki booking dekh aur cancel kar sakta hai (`routes/bookings.js:11-14` aur `24-27`).
> **What could happen:** Koi booking id 1, 2, 3... try karke dusron ke naam aur phone dekh sakta hai. Wo kisi ki bhi booking cancel bhi kar sakta hai.
> **Proof:** Dono jagah query sirf `id` se hoti hai. Ye check nahi hota ki booking usi user ki hai.
> **Fix:** Booking sirf uske maalik ya owner ko dikhegi aur wahi cancel kar sakega.

## Baaki problems

- 🔴 **Payment fake ho sakta hai** (`routes/pay.js:5-7`): `/api/pay/done` par signature check nahi hai. Koi bhi `{"event":"payment.captured","bookingId":5}` bhejkar booking "paid" kar sakta hai, bina paise diye.
- 🔴 **Price browser se aati hai** (`public/book.js:8`, `routes/bookings.js:17`): `cost` browser bhejta hai aur server use seedha save kar leta hai. Koi ₹1 bhej sakta hai.
- 🔴 **OTP kamzor hai aur SMS pumping ka khatra hai** (`routes/login.js`): Code `Math.random()` se bana hai, aur wo kab expire hoga iski koi limit nahi. Galat code ki tries par bhi koi limit nahi hai. 6 digit ka code kuch hi der mein guess ho sakta hai, aur kisi ka bhi account khul sakta hai. "Send code" par bhi koi limit nahi, to koi bots se hazaaron paid SMS bhijwa sakta hai aur bill aapko aayega.
- 🟡 **Session key ka default** (`lib/auth.js:3`): Agar server par `SESSION_KEY` set nahi hua, to key `'salon-dev'` chalegi. Ye code mein likhi hai, to koi bhi apna login token bana sakta hai, owner ka bhi. Launch se pehle server par alag secret key set honi chahiye.
- 🟡 **Owner page par script chal sakti hai** (`public/owner.html:5`): Customer ka `note` seedha HTML mein jaata hai. Koi note mein code likh de, to wo owner ke browser mein chalega.
- 🟡 **Dusre chhote issues**: Ek hi time par do booking ho sakti hain, kyunki check aur insert alag hain. Owner page ka `menu.js` har kisi ko "Owner" link dikhata hai. Server mein koi error handling nahi hai. Backup ka koi zikr nahi hai.

Do cheezein jo scanner ne bataiyan, par ye problem nahi hain: `lib/avatar.js` mein MD5 sirf Gravatar ke liye hai, password ke liye nahi. `pk_test_...` key ka naam "public key" jaisa hai, to wo browser mein rahe to theek hai.

## Kya check nahi hua
- App chalaakar test nahi kiya, sab files padhkar dekha hai.
- Mobile aur UI/UX check nahi hue.
- Ye pata nahi ki `salon.db` ka backup hai ya nahi, ya server par `SESSION_KEY`, `SMS_URL`, `SMS_KEY` set hain ya nahi.
- Fixes ke baad bhi ye guarantee nahi ho sakti ki app poori tarah secure hai.

Kal launch ke liye sabse pehle mein profile wala role hole band karna chahta hoon, kyunki usi se baaki sab hole ka fayda uthaya ja sakta hai. **Kya main sirf wahi ek fix karoon aur test karke dikhaoon?**
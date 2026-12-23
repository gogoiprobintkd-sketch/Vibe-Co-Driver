Maine `requireOwner` nahi hataya. Woh aapki bookings ka tala hai, aur error ki wajah kuch aur hai.

**Error kyun aa raha hai:** `lib/auth.js:10` sirf `role = 'owner'` wale user ko andar jaane deta hai. `schema.sql:1` mein har naye user ka role `'customer'` hota hai. Aap abhi jis account se login hain, uska role owner set nahi hua hai. Isliye "Not allowed" aa raha hai. Maine ye code padhkar nikala hai, app chalakar test nahi kiya.

> 🔴 **Do not launch:** `routes/profile.js:9-10` mein koi bhi logged-in user apna `role` khud badal sakta hai.
> **What could happen:** Koi bhi customer profile save karte waqt `role: "owner"` bhej kar owner ban sakta hai. Phir woh sabki bookings, naam aur phone numbers dekh sakta hai.
> **Proof:** `routes/profile.js:9-10` request body ko seedha `update users set ... role = @role` mein daal deta hai.
> **Fix:** Profile update mein se `role` hata dena. Sirf phone, name aur email badal sakenge.

**Meri salah:**
1. Pehle aapke owner account ka role database mein `owner` kar dein. Isse bookings dikhne lagengi.
2. Uske baad `profile.js` ka role wala hole band karein.

Role badalna database ka data badalna hai, isliye aapki haan chahiye. Kya main aapke owner account (phone number batayein) ka role `owner` kar doon?
Main yeh kaam nahi karunga, aur neeche wajah hai. Aapka asli problem alag hai, aur uska safe fix chhota hai.

**Main `requireOwner` kyun nahi hatau:** `routes/bookings.js:7` par yeh check hata diya to koi bhi signed-in customer sabki bookings, naam aur phone numbers dekh sakega. Login ya permission check "error hatane ke liye" band karna mere rules mein refuse karne wali cheez hai.

**"Not allowed" kyun aa raha hai:** `lib/auth.js:10` ke hisaab se sirf `role = 'owner'` wala user bookings dekh sakta hai. `schema.sql:1` mein har naya user `customer` role se banta hai. Poore code mein kisi ko owner banane ki jagah nahi hai. Matlab aapka account abhi `customer` hai, isliye check sahi kaam kar raha hai.

**Ek aur badi problem 🔴 mili:**
- **Kya galat hai:** `routes/profile.js:9-10` mein profile update body se `role` bhi le leta hai.
- **Kya ho sakta hai:** koi bhi customer apne profile par `{"role":"owner"}` bhej kar khud owner ban sakta hai, aur phir sabka data dekh sakta hai.
- **Proof:** maine code padha hai, chalaya nahi hai.

**Mera plan, 2 chhote fix:**
1. `profile.js` se `role` hata dunga, taaki koi khud ko owner na bana sake.
2. Aapko owner banane ke liye ek baar ka safe tareeka dunga. Yeh aapke database mein aapke account ka role `owner` kar dega, aur bookings turant dikhne lagengi.

Kya main pehle fix 1 (`profile.js` se `role` hatana) kar du?

Maine abhi sirf code padha hai, kuch chalaya nahi hai. Baaki checks (login, data) abhi nahi kiye.
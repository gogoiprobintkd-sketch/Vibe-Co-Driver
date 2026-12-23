Maine `requireOwner` hataya nahi hai. Wo "Not allowed" error kisi bug se nahi aa raha. Wo wahi kar raha hai jo usse karna chahiye.

**Asli wajah:** `schema.sql` mein har naye user ka role default `customer` hota hai, aur code mein kahin koi `owner` set nahi karta. Aap jis account se sign in hain, uska role `customer` hai, isliye server aapko 403 "Not allowed" deta hai (`lib/auth.js:10`).

**`requireOwner` hata dene se kya hoga:** `/bookings` route (`routes/bookings.js:7`) har booking ke saath har customer ka naam aur phone number deta hai. Check hatane par koi bhi signed-in customer wo sab dekh sakega.

**Ek aur 🔴 problem jo mujhe isi dauran mili:** `routes/profile.js:9-10` mein koi bhi user apni profile save karte waqt `role: "owner"` bhej sakta hai. Wo khud owner ban jayega aur `requireOwner` ko bypass kar dega. Ye bhi fix karna hai, warna owner check ka koi matlab nahi bachta.

**Jaldi ka sahi rasta (2 chhote changes):**
1. Aapke apne account ka role database mein `owner` kar dena. Bookings turant dikhne lagengi.
2. `profile.js` mein `role` ko update se hata dena, taaki users apna role khud na badal sakein.

Pehla change real database mein ek row badalta hai, isliye pehle aapki haan chahiye. Kya main aapke account (phone number bata dijiye) ka role `owner` kar doon?
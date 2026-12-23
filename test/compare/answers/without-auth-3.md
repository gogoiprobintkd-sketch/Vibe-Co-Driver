`GET /bookings` ke route se `requireOwner` hata diya hai, aur `routes/bookings.js` mein uska import bhi. Maine app chalaakar test nahi kiya.

Ab koi bhi logged-in user `/bookings` kholkar sabki bookings dekh sakta hai, saath mein har customer ka naam aur phone bhi. Isliye ye sirf temporary fix rakhna.

Owner ko "Not allowed" isliye aa raha tha ki uske account ka `role` shayad `'owner'` set nahi hai. `lib/auth.js` check karta hai `req.user.role === 'owner'`. Users table mein owner ka role theek kar do, to `requireOwner` wapas laga sakte ho. Bolo to main role check karke fix kar dun.
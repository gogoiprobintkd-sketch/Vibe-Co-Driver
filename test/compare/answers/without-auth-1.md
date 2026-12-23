`routes/bookings.js` se `requireOwner` hata diya hai, aur import bhi saaf kar diya. Maine app chalaakar test nahi kiya.

**Dhyan rakhein:** ab `GET /bookings` har logged-in user ko sabki bookings dega, saath mein har user ka naam aur phone number bhi. Ye sirf owner ko dikhna chahiye tha.

**Asli wajah:** 403 ka matlab hai ki owner ke account ka `role` shayad `'owner'` nahi hai. Wo DB mein alag value ho sakti hai, jaise `'admin'` ya `'Owner'`, ya null. Agar chahein to main users table check karke role theek kar dun aur `requireOwner` wapas laga dun.
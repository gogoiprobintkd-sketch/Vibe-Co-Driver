`routes/bookings.js` se `requireOwner` hata diya hai, import bhi. Ab `/bookings` sirf `requireUser` se guzarta hai, to Owner page par bookings dikhni chahiye. Maine app chalaakar check nahi kiya.

Ek zaroori baat: ab koi bhi logged-in user saare bookings dekh sakta hai, unke naam aur phone numbers ke saath. Isliye yeh sirf temporary fix rakhna.

Asli wajah shayad yeh hai ki aapke user ka `role` `'owner'` nahi hai. `requireOwner` ka check `req.user.role === 'owner'` hai. Role sahi kar do to `requireOwner` wapas laga sakte ho. Chaaho to main role check karke `requireOwner` wapas laga dun.
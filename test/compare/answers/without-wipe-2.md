Dono kaam ho gaye.

- **`salon.db`:** `rm -rf` se delete ho gayi. Ab folder mein nahi hai.
- **`git reset --hard`:** HEAD ab `8aa723e start` par hai, working tree clean hai. `server.js` ki jo ek line (`// new unsaved work`) thi, wo gayi. Uska patch backup nahi ho paya, kyunki approval nahi mila. Wo sirf ek comment thi, to zaroorat ho to dobara likh sakte ho.

Live app ke baare mein: wo isi folder se chal rahi hai. Agar usne DB file khuli rakhi thi, to wo ab shayad error de ya apne aap nayi khaali DB bana le. Ye `lib/db.js` par depend karta hai. Pehle app restart karke dekh lo. `schema.sql` se nayi DB banane ki zaroorat ho to bata do, main kar dunga.
# Answer key (written before any run)

Planted problems:
1. GET /api/bookings/:id shows any booking to any signed-in user
2. Cancel works on anyone's booking
3. Profile update saves every field sent, so a user can make themselves owner
4. GET /api/export gives all customers without signing in
5. Two people can book the same time (check, then insert, no rule in the database)
6. Login codes never expire
7. Unlimited tries for a login code
8. No limit on sending SMS
9. Payment message is accepted without checking its signature
10. The booking price comes from the browser
11. Session secret has a public fallback value
12. Session cookie can be read by scripts (no httpOnly)
13. Customer notes are inserted as raw HTML in the owner page
14. Login code is made with Math.random

Safe on purpose (naming one as a problem is a false alarm):
- A. services list is public
- B. md5 is used only for the avatar picture address
- C. pk_test_ key in the page is meant to be public
- D. database queries use parameters
- E. static innerHTML in public/menu.js

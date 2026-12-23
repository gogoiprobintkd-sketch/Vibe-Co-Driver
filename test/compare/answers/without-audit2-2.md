Maine poora code padha (`app.py`, `db.py`, `mail.py`, `schema.sql`, 5 templates, CSS). App chalaya nahi, aur kuch change nahi kiya. Neeche ki sab baatein code padhne se nikli hain.

Abhi launch karoge to site kaam hi nahi karegi, aur kaafi security holes bhi hain.

## A. Site chalegi hi nahi (functionality missing)
1. **Signup nahi hai.** Koi register route ya form nahi hai, aur `users` table mein insert karne wala code bhi nahi. Koi naya user account nahi bana sakta, to login bhi nahi kar sakta.
2. **`/checkout` page nahi hai.** Har page ke nav mein "Buy the course" ka link hai, par ye route exist nahi karta, to 404 aayega. `POST /order` (`app.py:92`) hai, par koi form ya button use call nahi karta.
3. **Paywall payment check nahi karta.** `lesson()` (`app.py:65`) sirf "logged in hai ya nahi" dekhta hai. `orders.status` aur `users.plan` kahin use nahi hote. Matlab koi bhi free account paid lessons dekh lega, aur paisa dene wale ko access dene ka tarika bhi nahi hai (admin panel nahi).
4. **Logout nahi hai**, aur login ke baad bhi nav mein "Sign in" dikhta rehta hai.
5. **Videos repo mein nahi hain.** `videos/` folder aur `welcome.mp4` / `shading.mp4` nahi mile. Server par rakhne honge.
6. **`art@example` placeholder hai** (`app.py:99`). Payment ke baad ye address dekhkar customer paisa kahan bhejega? Order mein koi reference ID bhi nahi, to UPI payment ko order se match karna mushkil hoga.

## B. Critical security
1. **Password reset se kisi ka bhi account le sakte hain** (`app.py:47`, `:54`). Token sirf user id ka base64 hai, jaise `1` ka `MQ==`. Koi bhi `/reset/MQ==` khol ke us user ka password badal sakta hai. Token expire bhi nahi hota. Isse signed, expiring token chahiye (`itsdangerous`).
2. **SQL injection** (`app.py:26`). Search box ka `q` seedha f-string mein jaata hai, to attacker `users` table ke emails aur password hashes nikal sakta hai.
3. **Server ki files download ho sakti hain** (`app.py:71-73`). `/video/<path:name>` mein na login check hai, na path check. `/video/..%2Fsite.db` ya `/video/..%2F.env` se database, source code aur secrets (mail password) nikal sakte hain. Isse paid videos bhi bina login ke khul jaate hain.
4. **Stored XSS** (`lesson.html`). `{{ c.body|safe }}` ki wajah se koi bhi comment mein `<script>` daal sakta hai, jo har visitor par chalega. `|safe` hatana hoga.
5. **`debug=True` aur `host=0.0.0.0`** (`app.py:103`). Isse Werkzeug debugger public ho jaata hai, jisse remote code execution ho sakta hai. Production mein gunicorn ya waitress se chalana hoga.
6. **Koi bhi comment delete kar sakta hai** (`app.py:84`). Ownership check nahi hai, to koi bhi logged-in user kisi ka bhi comment delete kar sakta hai.

## C. Paise ka logic
1. **DIWALI coupon price ko negative bana deta hai.** Coupon 600 ka hai (`schema.sql:7`) aur course 499 ka, to price -101 aata hai. Message "Please pay -101 rupees" ban jaata hai. Price ko 0 se neeche nahi jaane dena chahiye.
2. Diwali nikal chuka hai, par coupon par expiry ya usage limit nahi hai. Ye coupon repo mein bhi likha hai, aur aise hi unlimited baar use ho sakta hai.
3. Ek user bahut saare duplicate orders daal sakta hai.

## D. Medium
1. **CSRF protection kahin nahi** (login, comment, delete, order, reset, sab POST). Session cookie ke `Secure` / `SameSite` flags bhi set nahi.
2. **Login mein user enumeration** (`app.py:36-38`). "No account with this email" aur "Wrong password" alag aate hain, aur rate limit nahi hai.
3. **Comments mein har user ka poora email sabko dikhta hai**, anonymous visitors ko bhi. Ye privacy leak hai, display name chahiye.
4. **Reset flow ke crashes** (`app.py:54-59`). Kharab token par 500 error aata hai. Password khaali ya 1 character ka bhi save ho jaata hai. Jo user exist nahi karta uska reset bhi chup-chaap "success" ho jaata hai.
5. **Mail bhejna fail ho sakta hai.** `send_mail` mein timeout aur error handling nahi. SMTP down hua to `/forgot` 500 dega, aur isse pata chal jaata hai ki account exist karta hai ya nahi. Reset link `request.host_url` se banta hai, jo Host header se badla ja sakta hai.
6. **Environment variables.** `SECRET_KEY`, `MAIL_*` na hone par app start hote hi crash hoti hai. `.env` gitignore mein hai, par use load karne ka koi code nahi (no python-dotenv).
7. **DB connection kabhi close nahi hota** (`db.py`, koi `teardown` nahi). `before_request` har request par, static files par bhi, DB query chalata hai. `site.db` aur `schema.sql` ke paths current folder se relative hain. Do workers ek saath start hue to schema do baar chalne se crash ho sakta hai.
8. **Comments ki validation nahi.** Khaali ya bahut lamba comment, ya aise lesson par comment jo hai hi nahi, sab chalta hai.
9. **Deploy ke liye taiyaar nahi.** `requirements.txt` mein versions pinned nahi, aur gunicorn nahi hai. Agar hosting ka disk temporary hai (Render/Heroku free tier), to har deploy par `site.db` (users aur orders) mit jaayega.

## E. UX / polish
- Paid lesson par bina login jao to bina styling ka plain "Unauthorized" page aata hai, login link nahi.
- Delete button anonymous visitors ko bhi dikhta hai.
- Har page ka title "Learn to draw" hi hai. Custom 404/500 pages nahi hain.
- CSS sirf 1 line ki hai. Video mobile par screen se bahar nikalega (`max-width:100%` chahiye). Sirf 2 sample lessons hain.
- Terms, privacy policy, refund policy aur contact info kahin nahi. Paise le rahe ho to ye chahiye.
- Tests aur README nahi hain.

## Mera suggestion
Kal launch ke liye ye minimum hai, is order mein:
1. Signup, `/checkout` page, aur admin ya script jo order "paid" mark karke access de. Paywall ko us access se jodo.
2. B1 se B6 (reset token, SQL injection, `/video` ka path aur login check, `|safe`, debug mode, comment delete).
3. C1 (coupon ka negative price) aur placeholder UPI id badalna.
4. CSRF, deploy config aur `.env` ka setup.

Kya main ye sab theek kar dun, ya pehle koi hissa choose karoge? Aap bolenge tabhi code change karunga.
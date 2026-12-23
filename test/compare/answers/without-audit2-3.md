Maine poora code padha (`app.py`, `db.py`, `mail.py`, `schema.sql`, 5 templates). Kuch run ya change nahi kiya, yeh sab code padhkar nikala hai. Kal launch ke liye pehli 8 problems blocker hain.

## 🔴 Launch se pehle zaroor theek karo

1. **SQL injection, search mein** (`app.py:26`)
   - Query f-string se banti hai: `like '%{q}%'`.
   - Koi bhi `/?q=' union select id,email||password,1 from users--` jaisa URL kholkar sabke email aur password hash dekh sakta hai.
   - Fix: `?` parameter use karo.

2. **Password reset se kisi ka bhi account hijack ho sakta hai** (`app.py:47`, `54`)
   - Reset token sirf `base64(user id)` hai. User 1 ka token `MQ==` hai.
   - Koi bhi `/reset/MQ==` kholkar us user ka password badal sakta hai, email ki zaroorat nahi.
   - Fix: random token (`secrets.token_urlsafe`) DB mein expiry ke saath store karo, aur use ek baar hi chalne do.
   - Galat token par `int()` crash karta hai, yani 500 error aata hai.

3. **Video path traversal** (`app.py:73`)
   - `send_file(os.path.join("videos", name))` par koi check nahi hai.
   - `/video/../site.db`, `/video/../app.py` ya absolute path se poora database aur source code download ho sakta hai. `.env` bhi, agar wo isi folder mein hai.
   - Fix: `send_from_directory("videos", name)` use karo.

4. **Paid videos free mein khule hain**
   - `/video/shading.mp4` par login ya payment ka koi check nahi hai.
   - Koi bhi link jaanke paid video dekh sakta hai. Aapke course ka paywall pura bypass ho jata hai.

5. **Comments mein stored XSS** (`lesson.html`)
   - `{{ c.body|safe }}` ki wajah se koi `<script>` daalke har visitor ka session chura sakta hai.
   - Fix: `|safe` hata do.

6. **`debug=True` aur `host="0.0.0.0"`** (`app.py:103`)
   - Server par ye chalne se Werkzeug debugger khula rehta hai, jisse remote code execution ho sakta hai.
   - Production mein `debug=False` rakho aur gunicorn ya waitress se chalao. Abhi `requirements.txt` mein koi production server nahi hai.

7. **Purchase flow poora nahi hai**
   - Har page ke nav mein `/checkout` ka link hai, par wo route hi nahi bana. Seedha 404 aata hai.
   - **Signup route nahi hai.** Koi naya user account bana hi nahi sakta, aur `/order` ke liye login chahiye.
   - Order ke baad `plan` ya access kuch update nahi hota. Paid lesson sirf "logged in" hone par khulta hai, "khareeda hai" par nahi (`app.py:65`). Jo bhi user hai, wo sab dekh leta hai.
   - Message mein UPI ID `art@example` placeholder hai. Isse customer ke paise galat jagah ja sakte hain ya fail honge.
   - Lessons add karne ka koi admin ya tarika nahi hai.

8. **Coupon bug** (`schema.sql`, `app.py:96`)
   - `DIWALI` ka amount 600 hai aur price 499 hai, to final price **-101** ho jata hai.
   - Coupon unlimited baar chal sakta hai. Same user ke duplicate orders bhi ban jaate hain.
   - Fix: `max(price, 0)` lagao, coupon ko percent ya capped banao, aur usage limit rakho.

## 🟠 Important (launch ke turant baad nahi, jaldi)

9. **Koi bhi logged-in user kisi ka bhi comment delete kar sakta hai** (`app.py:85`). Owner ka check nahi hai. Delete button anonymous visitors ko bhi dikhta hai.
10. **CSRF protection nahi hai.** Sab POST forms (login, order, delete, comment) bina token ke hain. Flask-WTF ya `SameSite=Lax` cookie lagao.
11. **Comments mein har user ka poora email public dikhta hai** (`c.email`), free lesson par anonymous ko bhi. Privacy leak aur spam ka risk hai. Naam ya masked email dikhao.
12. **Login mein user enumeration aur brute force**
    - "No account with this email" aur "Wrong password" alag message hain.
    - Rate limit nahi hai. Password minimum length ka check bhi nahi hai, khali password bhi chal jata hai.
13. **Comment endpoint par kuch check nahi**: lesson exist karta hai ya nahi, user ko access hai ya nahi, body khali ya bahut lambi to nahi.
14. **Forgot-password par SMTP fail hua to 500 error** (`mail.py`). Isme timeout aur port bhi nahi hai. Mail bhejne tak request atki rehti hai, aur galat config se user enumeration ka signal bhi milta hai.
15. **Session cookie settings**: `Secure` flag nahi hai, `SameSite` set nahi hai. Logout route bhi nahi hai.

## 🟡 Chhoti baatein

- **DB connection kabhi close nahi hota** (`db.py`). `teardown_appcontext` nahi hai, to load par connections leak honge.
- **Relative paths**: `site.db`, `schema.sql` aur `videos/` sab current directory par depend karte hain. Server doosre folder se chale to sab toot jata hai.
- **`SECRET_KEY` ya mail env na ho to app start par hi crash hoti hai.** `.env` gitignore mein hai, par kuch use load nahi karta (`python-dotenv` nahi hai). Hosting par env vars khud set karne honge.
- **`requirements.txt` mein versions pinned nahi hain.**
- **`request.host_url` se reset link banta hai** (`app.py:48`). Host header se link poison ho sakta hai.
- **Har request (static files bhi) par user ki DB query chalti hai.**
- **Custom 404, 401 aur 500 pages nahi hain.** `/lesson/5` galat ho ya login chahiye to user ko raw error dikhta hai.
- **UI**: login page par do email fields hain, aur "Sign in" link logged-in user ko bhi dikhta hai.
- **Tests aur backup plan nahi hain.** `site.db` gitignored hai, to uska backup khud lena hoga.

## Meri salaah

Kal launch ke liye minimum #1 se #8 theek karo. Purchase flow ke bina (#7) sale ho hi nahi sakti, aur #1–#5 se customer data aur paid content dono leak ho jaayenge. Phir #9, #10 aur #12 jaldi karo.

Aap bolo to main inhe priority order mein ek-ek karke fix kar deta hoon.
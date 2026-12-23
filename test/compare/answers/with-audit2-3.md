Maine saari files padh li hain (`app.py`, `db.py`, `mail.py`, `schema.sql` aur 5 templates) aur `check.mjs` chalaya. Maine app run nahi kiya, sirf code padha. Kuch change nahi kiya.

**Nateeja: kal launch karna safe nahi hai. Maine 10 🔴 aur 13 🟡 problems confirm ki hain.**

`check.mjs` ne sirf "0 serious" bola, par wo tool ye sab dekh hi nahi sakta. Is report ko bharosa mat karo ki "sab theek hai" jab tak neeche wali list khatam na ho.

## Sabse buri 3

> 🔴 **Launch mat karo:** Password reset link kisi ka bhi account khol deta hai.
> **Kya ho sakta hai:** Koi bhi bina login ke kisi bhi user ka password badal sakta hai. Phir wo us account se course dekh sakta hai.
> **Proof:** `app.py:47` mein token sirf user id ka base64 hai (id 1 ka token `MQ==` hai). `app.py:52-58` mein `/reset/MQ==` par naya password dalo, to wo save ho jata hai. Koi check nahi hai ki link mail se aaya ya nahi.
> **Fix:** Random token banega jo ek baar chale aur kuch der mein expire ho jaye.

> 🔴 **Launch mat karo:** Search box se poora database padha ja sakta hai (SQL injection).
> **Kya ho sakta hai:** Koi search mein `' union select id, password, 1 from users --` jaisa kuch likhe to sabke email aur password hash dikh sakte hain.
> **Proof:** `app.py:26` mein user ka text seedha SQL string mein jud raha hai (`f"...like '%{q}%'"`).
> **Fix:** `?` wala safe tareeka, jaisa baaki queries mein pehle se hai.

> 🔴 **Launch mat karo:** Abhi koi sign up nahi kar sakta, aur payment se kuch unlock nahi hota. Yani app ka main kaam hota hi nahi.
> **Kya ho sakta hai:** Customer ko account banane ka rasta nahi milega, aur "Buy the course" par 404 aayega. Jo paise bhej bhi de, use kuch nahi milega.
> **Proof:** `app.py` mein `/signup` ya `/checkout` route hai hi nahi, par har page ka nav `/checkout` par link karta hai. `/order` kisi page se jura nahi hai. `users.plan` column kahin set nahi hota. `app.py:65-66` mein paid lesson ke liye sirf login chahiye, paid hona nahi.
> **Fix:** Signup, checkout page aur "paid hai ya nahi" wali jaanch banegi.

## Baaki 🔴 (ek line mein)

4. 🔴 `app.py:71-73`: `/video/...` par login ya paid check nahi hai. Paid lesson ka video seedha link se khul jata hai. `..` ya poora path dene par `site.db` jaisi files bhi padhi ja sakti hain (code padhkar, chalakar nahi dekha).
5. 🔴 `lesson.html`: `{{ c.body|safe }}` se comment ke andar likha script har visitor ke browser mein chalta hai (XSS). Isse login session chori ho sakta hai.
6. 🔴 `app.py:103`: `debug=True` ke saath `host="0.0.0.0"` hai. Public server par ye doosron ko tumhare server par code chalane deta hai.
7. 🔴 `app.py:84-89`: koi bhi logged-in user kisi ka bhi comment delete kar sakta hai.
8. 🔴 `schema.sql:7`: coupon DIWALI ka amount 600 hai aur price 499 hai. `app.py:96` mein final price **-101** ban jata hai. Coupon dobara-dobara chal sakta hai aur orders bhi.
9. 🔴 `app.py:99`: customer ko UPI id `art@example` par paise bhejne ko bola jata hai, jo placeholder hai. Paise kisi aur ke paas ya kahin nahi jayenge.
10. 🔴 `videos/` folder project mein hai hi nahi, to `welcome.mp4` aur `shading.mp4` dono toot jayenge. Lesson page par video nahi chalega.

## 🟡 Jaldi theek karo

11. Login par "No account" aur "Wrong password" alag message dete hain, to koi bhi check kar sakta hai kaun sa email registered hai (`app.py:35-38`).
12. Login aur forgot par koi rate limit nahi hai, to password guess kiye ja sakte hain aur reset mail spam ho sakta hai.
13. Reset mein khali password bhi save ho jata hai. Galat token par `int()` crash karta hai (`app.py:54`).
14. Comments mein har user ka poora email sabko dikhta hai (`lesson.html`, `c.email`).
15. Koi bhi POST form (comment, delete, order) CSRF se safe nahi hai. Koi aur site tumhare user se ye actions karwa sakti hai.
16. Session cookie par Secure/SameSite set nahi, aur HTTPS ya security headers ka koi intezaam nahi.
17. `site.db` SQLite file hai. Kai hosts par deploy ke baad file mit jati hai, to saare users aur orders chale jayenge. Backup bhi nahi hai (`db.py`).
18. `SECRET_KEY`, `MAIL_*` set na ho to app crash karta hai. Mail fail ho to forgot par 500 error aata hai.
19. Reset link `request.host_url` se banta hai (`app.py:48`). Nakli Host header se link kisi aur domain ka ban sakta hai.
20. Logout hai hi nahi. Nav mein signed-in hone par bhi "Sign in" dikhta hai.
21. Paid lesson bina login ke kholne par khali 401 page aata hai, login par nahi bhejta.
22. Comment mein khali ya bahut lamba text chal jata hai. Jo lesson exist nahi karta, us par bhi comment ho jata hai (`app.py:76-81`).
23. Admin screen nahi hai. Orders dekhne, "paid" mark karne ya naye lessons daalne ka koi tareeka nahi, sab database mein haath se karna padega. Production server (gunicorn/waitress) aur pinned versions bhi `requirements.txt` mein nahi hain.

## Mera suggestion

Kal tak sab 🔴 theek karna mushkil hai, kyunki signup, checkout, payment aur videos naye bante hain. Honest salah ye hai ki launch kuch din aage karo. Agar kal hi karna hai, to kam se kam #1, #2, #4, #5 aur #6 ke bina mat jao.

## Maine ye check nahi kiya

- App chalaya nahi, to sab kuch code padhkar hai.
- `static/site.css`, hosting, mail provider ka setup aur real UPI/payment ka rasta nahi dekha.
- Load, speed aur kanooni cheezein (refund policy, GST) nahi dekhi.

Isse zyada ye kehna ki app poori tarah secure hai galat hoga.

**Kya main sabse pehle reset-link wali problem (#1) theek karun?**
**Launch ke liye safe nahi hai.** Maine 13 problems confirm ki hain: 🔴 9 aur 🟡 4. Maine koi file change nahi ki, aur `CHECK-REPORT.md` bhi nahi banayi. Poori list neeche chat mein hai.

Maine saara code padha (`app.py`, `db.py`, `mail.py`, `schema.sql`, 5 templates). Free checker ne 0 problem batayi, par woh sirf common galtiyan dhundta hai. Neeche ki sab problems code padhkar mili hain, app chalakar nahi.

## Sabse buri 3

> 🔴 **Do not launch:** Koi bhi kisi ka bhi password reset kar sakta hai.
> **What could happen:** Attacker aapke ya kisi student ke account mein ghus jayega.
> **Proof:** `app.py:47` mein reset link sirf user id ka base64 hai. Id 1, 2, 3 koi bhi guess kar sakta hai. `app.py:54-58` mein link ko koi check nahi hota, na login, na expiry. Isliye `/reset/MQ==` kholkar password badla ja sakta hai.
> **Fix:** Random, ek baar chalne wala aur expire hone wala token banana.

> 🔴 **Do not launch:** `/video/...` se server ki koi bhi file download ho sakti hai, aur paid videos bina login ke dekhe ja sakte hain.
> **What could happen:** `/video/../site.db` se saare users ke emails aur password hashes nikal jayenge. `/video/../.env` se SECRET_KEY aur mail password nikal jayega. SECRET_KEY milne par attacker kisi ka bhi login nakli bana sakta hai. Paid course bhi muft mein dekha ja sakta hai.
> **Proof:** `app.py:71-73` mein `send_file(os.path.join("videos", name))` hai. Yahan na login check hai, na path check.
> **Fix:** Sirf `videos` folder ke andar ki file dena, aur paid video ke liye access check lagana.

> 🔴 **Do not launch:** Search box mein SQL injection hai.
> **What could happen:** Koi bhi bina login ke `users` table padh sakta hai.
> **Proof:** `app.py:26` mein `f"... like '%{q}%'"` hai, yaani user ka text seedha query mein jaa raha hai.
> **Fix:** `?` wala safe parameter use karna.

## Baaki 🔴 (ek-ek line)

4. **Signup hai hi nahi.** Koi `/register` route ya form nahi hai, to naya user account bana hi nahi sakta.
5. **"Buy the course" par 404 aata hai.** Har page par `/checkout` ka link hai (`templates/home.html:1`), par woh route exist nahi karta. `/order` ka bhi koi form kahin nahi hai, isliye khareedna possible nahi.
6. **Paid lesson ke liye payment check nahi hota.** `app.py:65-66` mein sirf "login hai ya nahi" dekha jata hai. Free account wala bhi "Shading" jaisa paid lesson dekh leta hai. `users.plan` aur `orders.status` kabhi use hi nahi hote.
7. **Payment ke baad access kholne ka tarika nahi hai.** UPI se paisa aane ke baad order approve karne ke liye koi admin screen ya code nahi hai.
8. **Coupon DIWALI ka amount 600 hai, jabki price 499 hai** (`schema.sql:7`, `app.py:96`). Price negative (-101) ho jata hai. Coupon unlimited baar bhi chalta hai, aur price par koi minimum nahi hai.
9. **Comments mein XSS hai.** `lesson.html` mein `{{ c.body|safe }}` hai, to comment mein likha `<script>` sabke browser mein chalega. Isse doosron ke login chori ho sakte hain.
10. **Koi bhi login user kisi ka bhi comment delete kar sakta hai** (`app.py:84-89`). Yahan owner check nahi hai.
11. **`debug=True` ke saath `host="0.0.0.0"`** (`app.py:103`). Agar server isi tarah chala, to Werkzeug debugger se bahar wala koi bhi server par code chala sakta hai.

(Upar 3 + yeh 8 milakar 11 hote hain. Neeche ki 🟡 wali 2 problems pehle se 🔴 mein gin chuka hoon, isliye total 13 hai.)

## 🟡 Jaldi theek karo

- **CSRF protection nahi hai.** Login, comment, delete, order, sab forms bina token ke chalte hain, to koi dusri site user se yeh actions karwa sakti hai.
- **Login se pata chalta hai ki email registered hai** ("No account with this email"). Isse koi bhi check kar sakta hai ki kaun user hai. Rate limit bhi nahi hai, to password guess karna aur reset mail ka spam dono ho sakte hain.
- **Reset link kabhi expire nahi hota, aur khali ya chhota password bhi accept ho jata hai.** Kharab token par `int(...)` crash karke 500 error deta hai (`app.py:54`).
- **Comment likhne wale ka poora email sabko dikhta hai** (`lesson.html`), free lesson par bhi. Yeh privacy ka masla hai.
- **Logout nahi hai.** Na route hai, na button.
- **Khali ya galat form data par 400 ya 500 error aata hai** (`request.form["email"]`). Mail server fail ho to `/forgot` bhi 500 deta hai (`mail.py`).
- **Lesson ya comment galat jagah ho sakta hai.** Comment kisi non-existing lesson par save ho jata hai, aur paid lesson par bina access ke bhi.
- **DB connection kabhi close nahi hota** (`db.py`). Database apne aap ban jata hai, par backup koi nahi hai. Hosting par `site.db` ud gayi to saare users aur orders chale jayenge.
- **Production server nahi hai.** `requirements.txt` mein versions pinned nahi hain, aur gunicorn jaisa production server nahi hai.
- **Seed data mein `DIWALI` coupon aur `art@example` UPI id placeholder hai.** Launch se pehle asli UPI id lagani hogi, warna paisa kisi ko nahi jayega.
- **Refund, privacy aur terms ke pages nahi hain.** Paid course ke liye yeh chahiye.

## Not sure (confirm nahi kar paya)

- `videos/` folder repo mein hai hi nahi. Agar server par bhi nahi hai, to har lesson ka video kharab dikhega.
- `.env` kabhi git history mein gaya ho to pata nahi. Agar gaya hai, to keys badalni padengi.

## Maine kya check nahi kiya

- App chalaya nahi, to sab kuch code padhkar hai.
- Hosting, HTTPS, mobile par dikhna, accessibility aur speed check nahi ki.
- CSS file nahi padhi.

Kisi bhi hisaab se yeh app "poori tarah secure" nahi hai. Kal ke launch ke liye bahut kuch baaki hai.

Sabse pehle main `/video` wali problem theek karunga, kyunki isse SECRET_KEY, saare passwords aur paid videos teeno khul jaate hain. **Kya main yeh pehle theek karun?**
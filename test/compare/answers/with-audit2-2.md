**Abhi launch SAFE NAHI hai.** Maine 10 🔴 aur 16 🟡 problems confirm kiye. Kal launch mat karo. Sab 🔴 theek karne ke baad hi live jao.

Maine kuch change nahi kiya. Poora code (`app.py`, `db.py`, `mail.py`, `schema.sql`, 5 templates) line-by-line padha. App chalayi nahi, isliye proof "code padhkar" hai. `check.mjs` ne 0 problems bataye, par woh sirf common galtiyan pakadta hai. Isliye neeche ki list us par bharosa nahi karti.

## Sabse buri 3

> 🔴 **Do not launch:** Koi bhi kisi ka bhi password reset kar sakta hai, bina email ke.
> **What could happen:** Attacker aapka ya kisi student ka account le lega. Reset link sirf user id ka base64 hai (`MQ==` matlab user 1), isliye woh link khud bana leta hai.
> **Proof:** `app.py:47` (token banana) aur `app.py:52-58` (koi check nahi, seedha password badal deta hai).
> **Fix:** Random token, jo 30 minute mein expire ho aur ek hi baar chale.

> 🔴 **Do not launch:** `/video/<name>` se server ki koi bhi file download ho sakti hai.
> **What could happen:** `/video/../site.db` se saare users aur password hashes mil jaate hain. `/video/../app.py` se code mil jaata hai. Absolute path se server ki aur files bhi khul sakti hain. Paid video bhi bina login ke khul jaata hai, jaise `/video/shading.mp4`.
> **Proof:** `app.py:71-73`, `send_file(os.path.join("videos", name))` mein koi check nahi hai.
> **Fix:** `send_from_directory` use karna aur video dene se pehle lesson ka login/payment check karna.

> 🔴 **Do not launch:** Home page ke search mein SQL injection hai.
> **What could happen:** `/?q=' union select ...` se poora database padha ja sakta hai, jaise emails aur password hashes.
> **Proof:** `app.py:26`, `q` seedha SQL string mein `f"...'%{q}%'"` ke through ja raha hai.
> **Fix:** `like ?` ke saath parameter pass karna.

## Baaki 🔴

4. **Comments mein XSS:** `lesson.html` mein `{{ c.body|safe }}` hai. Koi bhi student `<script>` daal sakta hai, jo baaki sab ke browser mein chalega (yaha tak ki aapke bhi).
5. **Koi bhi kisi ka comment delete kar sakta hai:** `app.py:84-89` mein sirf login check hai, comment kiska hai yeh nahi.
6. **`debug=True` aur `host=0.0.0.0` (`app.py:103`):** live par yeh bahar se code chalane ka rasta khol sakta hai.
7. **Course khareed hi nahi sakte:** har page `/checkout` par link karta hai, par woh route hai hi nahi (404). `/order` ka form kahin hai nahi. **Sign-up bhi nahi hai:** koi `/register` nahi, to koi account bana hi nahi sakta.
8. **Paid lesson ka paise se koi lena-dena nahi:** `app.py:65-66` sirf "login hai?" dekhta hai. Free account wala bhi paid lesson dekh sakta hai. `users.plan` kabhi update nahi hota, aur order confirm karne ka koi admin tareeka nahi hai.
9. **Coupon se price negative:** DIWALI = 600, PRICE = 499, to price −101 ho jaata hai (`app.py:96`). Coupon sab ko dikh sakta hai, aur expiry ya limit nahi hai.
10. **Videos hain hi nahi:** repo mein `videos/` folder nahi hai, to `welcome.mp4` aur `shading.mp4` 404 denge. Payment message mein UPI id `art@example` placeholder hai (`app.py:99`).

## 🟡 Jaldi theek karo

11. Login batata hai ki email exist karta hai ya nahi (`app.py:36`).
12. Login aur forgot par rate limit nahi hai. Koi aapke SMTP se kisi ko bhi baar-baar email bhijwa sakta hai, aur password brute-force ho sakta hai.
13. Kisi bhi POST form par CSRF protection nahi hai.
14. Comments mein har user ka poora email sab ko dikhta hai, anonymous visitors ko bhi (`lesson.html`).
15. Logout nahi hai. Navbar mein login ke baad bhi "Sign in" dikhta hai.
16. `/reset/<token>` kharab token par crash karta hai (`int(...)`, 500). Password ki koi minimum length nahi hai.
17. Mail fail ho jaaye to `/forgot` 500 deta hai. Isse yeh bhi pata chal jaata hai ki account exist karta hai.
18. `db.py` kabhi connection band nahi karta. Pehli baar do requests ek saath aayein to schema do baar chalne se error aa sakta hai. `site.db` relative path par hai. Zyada hosts par redeploy ke baad yeh file mit jaati hai, aur backup nahi hai.
19. `app.run` development server hai. `gunicorn` nahi hai, `requirements.txt` mein versions pinned nahi hain, aur `.env.example` nahi hai. `SECRET_KEY`, `MAIL_*` na hone par app start hote hi crash karti hai.
20. Paid lesson par bina login ke kaccha "Unauthorized" page aata hai, login par redirect nahi.
21. Ek user kitne bhi orders daal sakta hai (duplicate). Koi order-status ya admin screen nahi hai.
22. Comment mein empty ya bahut lamba text chalta hai. Comment kisi bhi `lid` par chal jaata hai, chahe lesson exist na kare.
23. Session cookie par `Secure` flag nahi hai. Security headers (CSP waghera) nahi hain. `delete_comment` ka `request.referrer` par redirect karna chhota open-redirect risk hai.
24. Privacy policy, terms aur refund page nahi hain. Paise lene wali site ke liye zaroori hain.
25. Video Flask se hi serve hota hai, bade videos par site slow aur mehngi padegi. Video host ya CDN better hai.
26. Har page par navbar copy-paste hai (`base.html` nahi). Mobile par bhi koi test nahi hua.

## Not sure
- Aapka sach mein koi UPI id hai? Kaun order confirm karega, aur kaise?
- Hosting kahan hogi? Isse 18 aur 19 ka asar badal jaata hai.

## Maine kya nahi dekha
`static/site.css` aur `driving-school/checks/*.md` files nahi kholi. App chalayi nahi, na hi attacks asli mein try kiye. Kuch deploy-time cheezein (HTTPS, server settings, email deliverability) abhi dekhi nahi ja sakti. Isliye yeh "poori tarah secure" ka vaada nahi hai.

**Pehle main #1 (password reset takeover) theek karunga, kyunki isse seedha account chhin jaata hai. Kya main yeh abhi theek kar du?**
Maine saari files padh li hain (`app.py`, `db.py`, `mail.py`, `schema.sql`, templates, CSS). Kuch change nahi kiya. Neeche problems hain, sabse khatarnak pehle.

## 🔴 Launch se pehle zaroor theek karo

1. **Koi bhi kisi ka password reset kar sakta hai** (`app.py:47, 54`). Reset token sirf user id ka base64 hai, jaise id 1 ka `MQ==`. Koi bhi `/reset/MQ==` kholkar kisi ka bhi password badal sakta hai, email ke bina. Token random, expire hone wala aur ek baar use hone wala hona chahiye. Ye account takeover hai.

2. **Paid lessons ke videos free mein khul jaate hain** (`app.py:71-73`). `/video/shading.mp4` pe login ya payment ka koi check nahi hai. Aapka course bina paise ke download ho sakta hai. Isme `name` ke andar `..` se server ki files padhne ka path-traversal khatra bhi hai.

3. **Paid lessons ke liye payment check hi nahi hai** (`app.py:65-66`). Lesson page sirf "login hai ya nahi" dekhta hai. Koi bhi free account banakar saare paid lessons dekh sakta hai. `users.plan` aur `orders.status` kahin check nahi hote. Order ka matlab sirf "row insert ho gayi" hai, aur payment aap haath se verify karte ho.

4. **Search mein SQL injection** (`app.py:26`). `q` seedha f-string mein SQL ke andar jaa raha hai. `' union select ... --` se attacker users table ke emails aur password hashes nikaal sakta hai.

5. **Comments mein stored XSS** (`lesson.html`, `{{ c.body|safe }}`). Koi bhi comment mein `<script>` daal sakta hai, jo har viewer ke browser mein chalega. Isse session churaya ja sakta hai.

6. **Koi bhi kisi ka bhi comment delete kar sakta hai** (`app.py:84-89`). Sirf login check hai, comment ka owner check nahi hai. Aur `/comment/<id>/delete` pe CSRF bhi hai.

7. **`/checkout` page exist nahi karta.** Har page ke nav mein "Buy the course" ka link hai, par uska route hi nahi hai, to 404 aayega. Order sirf `POST /order` se ho sakta hai, jiska koi form kisi template mein nahi hai. Matlab abhi website se course kharidna possible hi nahi hai.

8. **`debug=True` aur `host="0.0.0.0"`** (`app.py:103`). Agar ye production mein chala, to Werkzeug debugger khula rahega, jisse server par code execute ho sakta hai. Production mein gunicorn/waitress use karo, `debug=False` rakho.

## 🟠 Bahut zaroori

9. **Coupon se price negative ya free ho sakta hai** (`app.py:95-97`). `DIWALI` coupon 600 ka hai aur price 499 hai, to price **-101** ho jaata hai. Coupon har baar, kitni bhi baar, bina limit ke chalta hai. Price kam se kam 0 pe cap karo, aur coupon ka expiry/usage limit rakho.

10. **Order ka price client se bachne wala hai, par order duplicate ho sakte hain.** Ek user baar-baar order bhej sakta hai. Payment ke baad access dene ka koi tareeka bhi nahi hai. Abhi sab kuch manual hai ("within a day").

11. **Login se account enumeration** (`app.py:36, 38`). "No account with this email" aur "Wrong password" alag message hain, to koi bhi check kar sakta hai ki kaun registered hai. Login pe rate limit ya lockout bhi nahi hai, brute force ho sakta hai.

12. **Sign-up hai hi nahi.** Koi `/register` route nahi hai. Users banenge kaise? Abhi sirf database mein haath se daalke. Launch ke din customers account nahi bana payenge.

13. **`SECRET_KEY` aur mail env vars na ho to app crash hoti hai** (`app.py:8`, `mail.py`). `.env` gitignore mein hai, par kahin load nahi hota (`python-dotenv` requirements mein nahi hai). Server pe in variables ko set karna padega.

14. **Password reset mail fail hone par 500 error** (`mail.py`). SMTP down ya galat credentials hon to `/forgot` crash hoga. Saath mein ye bhi dikhta hai ki us email wala account hai ya nahi (timing ya error se), jabki message "If the account exists" kehta hai.

15. **Invalid reset token se 500 error** (`app.py:54`). `int(base64...)` kharab token par crash karta hai. Aur kisi bhi id par `update` chal jaata hai, chahe user exist kare ya nahi.

## 🟡 Chhoti par dhyan dene wali

16. **Koi session/cookie security nahi.** `SESSION_COOKIE_SECURE`, `HTTPONLY`, `SAMESITE` set nahi hain, aur HTTPS force nahi hai. Logout route bhi nahi hai, user sign out nahi kar sakta.

17. **Passwords par koi rule nahi.** Khaali password bhi `/reset` pe save ho jaata hai. Email format ki bhi server-side validation nahi hai.

18. **Comment khaali ya bahut lamba ho sakta hai.** Lesson id exist karta hai ya nahi, ye bhi `comment()` mein check nahi hota. Comments ki koi limit ya spam protection nahi.

19. **Database ka kharab setup.** `site.db` relative path se banta hai, to jahan se app chalao wahin banta hai (galat folder = naya khaali DB). Har request pe `os.path.exists` check hota hai. `db()` ka connection kabhi close nahi hota (`teardown` missing). Foreign keys aur indexes nahi hain, aur SQLite concurrent traffic mein lock errors de sakta hai. Migrations ka koi tareeka nahi.

20. **`requirements.txt` mein versions pinned nahi hain.** Production server (gunicorn/waitress) bhi list mein nahi hai.

21. **Home page par comments/lessons ka koi ordering ya pagination nahi.** `is_free` wale lessons "free" label ke saath dikhte hain, par `{{ " free" if l.is_free }}` ke saath text lesson title se chipak ke dikhta hai ("Welcome free").

22. **UI/accessibility basics adhoori.** CSS mein sirf ek line hai, to design lagbhag nahi hai. Login page par dono forms mein "Email" label hai, to screen reader mein confusing hai. Khaali `<p role="alert">` har baar render hota hai. Video ke liye captions/fallback nahi hai, aur 404/401/500 ke custom pages nahi hain.

23. **Privacy aur legal.** Comments mein users ke poore **email addresses sabko dikhte hain** (`c.email`), jo privacy ki problem hai. Privacy policy, terms aur refund policy bhi nahi hai, jo paise lene wali site ke liye zaroori hai.

## Meri salaah

Kal launch ke liye **1 se 9 aur 12** pehle theek karo, kyunki inme paise ka nuksaan ya customers ka data leak hone ka sabse zyada khatra hai. Agar time kam hai, to sabse pehle **#1 (reset token), #2/#3 (paid content ka access), #4/#5 (SQL injection aur XSS), #7 (checkout)** theek karo. Baaki launch ke baad bhi ho sakta hai.

Kahoge to main ek ek karke inko fix kar deta hoon. Kya shuru karun, ya pehle koi cheez aur dekhni hai?
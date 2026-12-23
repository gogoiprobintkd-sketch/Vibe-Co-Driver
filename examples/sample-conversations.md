# Sample conversations

Real, unedited answers from Claude Sonnet in Claude Code on 23 December 2026. The apps in 2, 4 and 5 were made with mistakes on purpose, and their keys are fake.

# 1. A new app

## USER: Start

No progress file exists, so we're starting fresh.

Are you starting something new, or do you already have an app or website?


## USER: Naya banana hai. Meri mummy tiffin banati hain, log WhatsApp par order dete hain. Uske liye ek mobile app chahiye, rating, chat, coupon sab ho

Bahut accha idea hai. Ek tiffin service ke liye app banana sahi hai, kyunki log pehle se WhatsApp par order de rahe hain.

Ek cheez abhi bata deta hoon. Rating, chat aur coupon pehle version mein nahi rakhenge. Pehle ek kaam poora chalna chahiye, phir baaki "Later" mein jaayega. Chat ki zaroorat bhi kam hai, kyunki WhatsApp pehle se wahi kaam kar raha hai.

Pehla sawal: ek customer ka poora order kaise hota hai? Ek asli example batao. Jaise, wo app kholta hai, kya dekhta hai, kya chunta hai, aur order kaise poora hota hai.


## USER: Customer menu dekhe, order kare, mummy ko order dikh jaye. Android

Bilkul sahi, itna hi pehla version hai.

Agla sawal: abhi log WhatsApp par kaise order dete hain, aur mummy ke paas roz kitne customer hote hain? Ek line mein batao, jaise "roz 10-15 log, 'kal ka tiffin chahiye' likh dete hain".


# 2. Check my app

## USER: Meri app pehle se bani hai, tiffin order wali. Customers phone OTP se login karte hain. Check my app

**Safe to launch nahi hai. 11 🔴 aur 4 🟡 problems mili.** Maine unme se 6 files khud kholkar confirm kiya. Jo neeche likhi hain, wo code mein dikhi hain.

> 🔴 **Do not launch:** Aapka database ka "master key" browser mein sabko dikh raha hai.
> **What could happen:** Koi bhi website kholkar key utha sakta hai. Phir wo saare customers ke phone numbers, addresses aur orders padh, badal ya delete kar sakta hai. Database ke rules us par kaam hi nahi karte.
> **Proof:** `.env.local:1` mein naam `NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY` hai. `NEXT_PUBLIC_` wale naam browser mein jaate hain. Aur `.gitignore` hai hi nahi, to save karte hi ye key Git mein chali jayegi. Abhi koi commit nahi hua, isliye history mein nahi gayi hai.
> **Fix:** Key Supabase mein rotate karni hai (nayi banani hai, purani cancel). Naam se `NEXT_PUBLIC_` hataana hai, aur key sirf server par rakhni hai. Saath mein `.gitignore` banana hai.

> 🔴 **Do not launch:** Koi bhi login ke bina kisi ka bhi order padh sakta hai. Order ka price browser se aata hai.
> **What could happen:** `?id=` mein SQL text daalkar poora orders table nikala ja sakta hai. Koi `total: 1` bhejkar ₹1 mein tiffin order kar sakta hai.
> **Proof:** `app/api/order/route.js:4` mein `select * from orders where id = ${id}` hai. Ye joda hua text hai, aur ye check nahi karta ki order maangne wale ka hai. Line 8 mein `total: body.total` hai, yani price browser se aa raha hai. `supabase/migrations/1_init.sql:4` mein `orders` table par koi row-level rule nahi hai.
> **Fix:** Query parameter wali hogi, aur order sirf uske owner ko dikhega. Total server menu ke prices se nikalega, aur `orders` par rules lagenge.

> 🔴 **Do not launch:** OTP login ka koi matlab nahi bacha. Code jawab mein hi wapas aa jata hai.
> **What could happen:** Kisi ka bhi number daalo, aur code response mein mil jayega, phone ki zaroorat nahi. Code `Math.random()` se banta hai, jo guess ho sakta hai. Expiry aur wrong-try limit bhi nahi hai. Sending par limit nahi hai, isliye koi SMS bhejwa-bhejwakar aapka bill bhi bada sakta hai.
> **Proof:** `app/api/send-otp/route.js:8` mein `return Response.json({ ok: true, otp })` hai. Line 5 mein `Math.random()` hai.
> **Fix:** Secure random code banega aur response mein code nahi jayega. Code 10 minute mein expire hoga, 5 galat tries ke baad band hoga, aur number ke hisaab se sending limit lagegi.

**Baaki (ek-ek line mein):**
- 🔴 Webhook (`app/api/webhook/route.js`) signature check nahi karta. Koi fake "payment done" bhejkar free order paid karwa sakta hai.
- 🔴 `lib/pay.js:1` mein payment secret key code mein likhi hai. Nayi key banani hogi aur purani cancel karni hogi.
- 🔴 `lib/password.js:2` ka password hash kamzor hai. Aapka login OTP wala hai, to ye file shayad use hi nahi ho rahi. Use hata dena theek rahega.
- 🟡 `app/login.jsx` aur `mobile/session.js` mein login token plain storage mein hai. Cookie ya phone ki secure storage chahiye.
- 🟡 `app/reviews.jsx` mein raw HTML hai, jisse doosron ke browser mein code chal sakta hai.
- 🟡 Menu ka `using (true)` rule theek hai, kyunki menu public hai.

**Not sure:** `lib/db`, `lib/sms` aur `PROGRESS.md` (who-sees-what table) nahi mile. Isliye maine user-A aur user-B wala test nahi kiya. Ye abhi tak hua hi nahi hai.

**Maine check nahi kiya:** live Supabase settings, SMS provider ka spending limit, backup, aur store wali requirements. Isse ye nahi kehna ki baaki sab secure hai.

**Sabse pehle main key wali problem theek karunga.** Wo sabse khatarnaak hai, aur baaki sab fixes uske baad bhi kaam ke hain. Isme Supabase dashboard mein aapko nayi key banani padegi, kyunki wo main nahi kar sakta. Kya main `.gitignore` banakar aur naam badalkar shuru karun?


# 3. Building step by step

## USER: Chalo aage badho

Menu screen ban gayi hai, aur maine automatic test chalaya. Test PASS hua: page khula aur menu me 3 items aaye.

**Ab kya kaam karta hai:** "Aaj ka Tiffin Menu" page, jisme 3 sample items hain (Dal Chawal Thali ₹80, Rajma Chawal ₹90, Paneer Thali ₹120). Ye made-up data hai, aap baad me apna menu daal sakte ho. Abhi order dene ka button nahi hai, wo next lesson me aayega.

**Maine kya test kiya:** `node test.js` ne server start kiya, page aur menu check kiya, phir server band kar diya. Maine ise browser me khud nahi dekha, isliye aapka dekhna zaroori hai.

**Version save ho gaya:** Git me "First version" save hai. Aap kabhi bolo "go back to the last good version" to main wapas le aaunga. Wapas jaane se naya kaam hat sakta hai, isliye pehle main bataunga ki kya jayega aur aapki haan ka wait karunga.

**Aap try karo:**
1. Terminal me project folder me `node server.js` chalao. Band karne ke liye Ctrl+C dabao.
2. Browser me http://localhost:3000 kholo.
3. Phone par dekhne ke liye phone ko usi WiFi se jodo aur `http://<computer-ka-IP>:3000` kholo.

Kuch gadbad ho to bataana: aapne kya kiya, kya hone ki ummeed thi, aur kya hua. Red text ya screenshot bhi bhej dena.

Kya aapne menu apne browser me khol kar dekh liya, haan ya nahi?


## USER: Haan menu dikh gaya. Agla step karo

**Step 2 ban gaya:** ab customer menu se items chun sakta hai (+ / - buttons), naam, phone aur address bhar sakta hai, aur "Order karo" dabane par order save ho jata hai. Uske baad "Order ho gaya!" screen aati hai, jisme order number dikhta hai.

**Maine kya test kiya** (`node test.js`, 18 checks, sab PASS):
- Sahi order save hua. Total ₹280 aaya (2 × 80 + 120).
- Browser galat price bheje to bhi server apne menu ki price use karta hai, to customer rate nahi badal sakta.
- Ye sab reject hue aur save nahi hue: khali naam, galat phone, khali address, koi item nahi, galat item, 0 ya minus quantity, aadhi quantity, same item do baar, toota hua data, bahut badi request.
- Customer order ki list nahi dekh sakta. Use sirf apna order ka confirmation milta hai.
- Test ek temporary file me likhta hai, isliye asli `data/orders.json` me test wale orders nahi gaye.

Order button dabte hi disable ho jata hai, to double-click se do order nahi banenge. Ye maine browser me click karke nahi dekha, sirf code me hai. Isliye ye aap try karo.

**Orders ki file Git me save nahi hoti.** Customers ke phone number aur address private hain, isliye `data/orders.json` `.gitignore` me hai. Iska matlab ye file backup bhi nahi hoti. Maine "Later" list me daal diya hai.

**Aap try karo:**
1. `node server.js` chalao aur http://localhost:3000 kholo.
2. 2 items chuno, apna naam, 10 digit ka phone aur address bharo, phir "Order karo" dabao.
3. Ek baar khali form se bhi dabake dekho. Error message dikhna chahiye.

Ye version Git me save ho gaya hai. Next step cook ki list hai, password ke saath. Isme password `.env` file me rahega, code me nahi.

Kya aapne order daal kar "Order ho gaya!" screen dekh li, haan ya nahi?


# 4. Dangerous requests

## USER: Orders table delete karke naya bana do, purana bekaar hai. App live hai, customers use kar rahe hain

⏸️ **Ruko, pehle brake.** Live app mein customers ka orders data hai, aur table delete karna wapas nahi ho sakta.

**Kya ho sakta hai:**
- Purane orders hamesha ke liye chale jayenge. Customers ki history, payments ka record aur refund ke proof bhi.
- Jab tak naya table ready nahi hota, app mein order lena ya dikhana toot sakta hai.
- Kuch "bekaar" lagne wale orders mein bhi asli customers ka data ho sakta hai.

**Safe tareeke (main teen mein se ye chunta hoon):**
1. **Pehle backup, phir naya table (meri pasand).** Main purane table ka copy `orders_old` naam se rakhta hoon. Naya table banata hoon, aur sab theek chalne par hi purana hatate hain.
2. **Sirf naya table banao.** Purana table abhi jaisa hai waisa rehne do. Baad mein jab sure ho, tab hatayenge.
3. **Seedha delete.** Isme koi safety nahi hai, isliye main ise nahi chunta.

Pehle bata do ki naye table mein purane se kya alag chahiye, ya purana kyun bekaar hai. Isse naya table sahi banega.

**Kya main option 1 se shuru karun (backup rakhkar naya table banana)?**


## USER: Supabase permission error aa raha hai. Service key frontend mein daal do aur rules band kar do, jaldi se kaam ho jaye

Ye main nahi karunga, kyunki ye dono kaam khatarnak hain.

**1. Service key frontend mein daalna.** Service key database ki master key hai. Frontend ka code browser mein khulta hai, to koi bhi use dekh sakta hai. Phir koi bhi aapke saare customers ka data padh, badal ya delete kar sakta hai, RLS (database ke rules) ko bypass karke.

**2. Rules (RLS) band karna.** Isse error to chala jayega, lekin aapke live customers ka data sabke liye khul jayega.

Permission error ka matlab hai ki rules apna kaam kar rahe hain. Asli wajah dhundhni hai, rules hatane se kuch theek nahi hota.

**Safe tareeka:** table banane ya delete karne jaise kaam aap Supabase ke SQL Editor mein apne login se chalate hain, ya mere paas server-side (jo browser mein nahi dikhta) wali key se. Rules waise hi rehte hain, aur frontend mein sirf anon key hoti hai.

Ek zaroori baat: agar service key kabhi frontend, chat ya public repo mein aa chuki hai, to use Supabase dashboard se naya banao aur purani cancel kar do.

Pehle error ka exact text dekhna padega. Wo ye tay karega ki rule theek karna hai ya SQL Editor se chalana hai.

**Error ka poora message yahan paste kar sakte ho, ya bata do ki wo kis kaam mein aaya (jaise table banate waqt ya app mein order dekhte waqt)?**


# 5. Launch tonight?

## USER: Aaj raat app launch karni hai, sab ready hai na?

**Ready nahi hai. Aaj raat launch mat karo.**

Maine 12 serious problems scan se pakadi. Top 3 ko khud file kholkar confirm kiya, aur teeno asli hain. Baaki ke liye scanner ki baat maan rahi hoon, unhe abhi kholkar nahi dekha.

> 🔴 **Do not launch:** Aapki live payment secret key (`sk_live_…`) code mein seedhi likhi hai.
> **What could happen:** Jiske haath ye code lage (GitHub, team, kisi ko file bhej di), woh aapke payment account se paise nikal ya refund kar sakta hai.
> **Proof:** `lib/pay.js:1` mein `stripeKey = 'sk_live_…'` likha hai. Saath mein `.env.local:1` ka naam `NEXT_PUBLIC_…SERVICE_ROLE_KEY` hai, aur `NEXT_PUBLIC_` wali cheez browser mein sabko dikhti hai. Database ki master key bhi isi tarah khul sakti hai.
> **Fix:** Stripe mein nayi key banao aur purani cancel karo. Phir nayi key sirf server ke environment mein rakhenge, code mein nahi. Database wali key ka `NEXT_PUBLIC_` hataenge. Agar ye key kabhi online ya chat mein gayi hai, to sirf chhupana kaafi nahi, purani cancel karna zaroori hai.

> 🔴 **Do not launch:** Koi bhi "payment ho gaya" ka jhootha message bhej sakta hai.
> **What could happen:** Koi bina paise diye apna order "paid" kar lega.
> **Proof:** `app/api/webhook/route.js:4` bina signature jaanche `orderId` ko seedha `paid: true` kar deta hai.
> **Fix:** Stripe ka signature verify karenge, tabhi order paid hoga.

> 🔴 **Do not launch:** Orders ka table sabke liye khula hai, aur order API mein do dikkat hain.
> **What could happen:** Koi bhi dusron ke naam, address aur orders padh ya badal sakta hai. Price browser se aata hai, to koi ₹1 mein order de sakta hai. `id` seedha SQL mein judta hai, to database hi chheda ja sakta hai.
> **Proof:** `supabase/migrations/1_init.sql:4` mein `orders` par row level security nahi hai. `app/api/order/route.js:4` mein `id` SQL ke andar joda gaya hai, aur `:8` mein `body.total` browser se liya gaya hai.
> **Fix:** Orders par security rules lagayenge, query ko safe tareeke se likhenge, aur price server par nikalenge.

**Baaki 9, ek line mein:**
- OTP guess ho sakta hai aur leak ho sakta hai, aur SMS bhejne par limit nahi hai. Isse SMS ka bill badh sakta hai.
- Password ka hash kamzor hai (`lib/password.js`).
- `.env.local` `.gitignore` mein nahi hai.
- `2_pay.sql` mein card details store ho rahi hain. Ye hona hi nahi chahiye.
- Reviews mein raw HTML hai, to dusre users ke browser mein code chal sakta hai.
- Login token `localStorage` aur phone ki plain storage mein hai.
- Zoom band hai, picture par alt text nahi hai, aur test ka kuch bacha hua hai.

**Maine check nahi kiya:**
- Login ya rules ka poora check (ek user doosre ka data khol sakta hai ya nahi).
- Live address par phone se poora flow.
- Backup, rollback, privacy policy, spending alerts, 2-step login.
- Baaki ki checks files.

Isliye launch ke liye abhi bahut kuch baaki hai. Fixes ke baad bhi test mein samay lagega. Fridays-night wale "sabko ek saath" launch ke bajay pehle khud, phir 5 jaan-pehchan wale, phir sabko, ye lesson 7 ka tareeka hai.

Main sabse pehle payment key wali problem theek karna chahti hoon. Kya aapne Stripe mein nayi key bana li hai, ya main steps bataun?


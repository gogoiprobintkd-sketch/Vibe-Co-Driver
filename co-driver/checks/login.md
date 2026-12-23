# Login and OTP check

First ask whether a ready login service is used. If it is, check its settings for the points below. If login is home-made, recommend moving to a ready service.

## Codes sent by SMS or email (OTP)

| Rule | Good starting point |
|---|---|
| Code is made with a secure random function | not `Math.random()` |
| Code stops working | within 10 minutes |
| Code works once | removed after use, and when a new one is sent |
| Wrong tries | 5, then ask for a new code |
| Sending again | wait 60 seconds, with a daily limit per number and per device or IP |
| Countries | only where the users are |
| Where the code appears | only in the message, never in the server's answer or logs |

Without sending limits, criminals can make the app send thousands of paid SMS. This is called SMS pumping, and the owner gets the bill. Also set a spending limit at the SMS company.

Offer another way in for people who change their number.

## Passwords

- Stored only with bcrypt, scrypt or Argon2. Plain text, MD5 or SHA-1 is 🔴.
- Reset links work once and expire.
- Many wrong tries slow down.
- "Wrong email or password" does not reveal which one was wrong. The reset page does not reveal whether an account exists.

## Staying signed in

- Prefer cookies marked HttpOnly, Secure and SameSite over tokens in `localStorage`.
- Signing out works on the server too.
- A password change signs out other devices.

## Try it like a person

- wrong code, old code, the same code twice
- double-click "Send code"
- close the page halfway and come back
- paste the code, and type a number with +91, spaces or a leading 0
- on a phone: does the number keyboard open?

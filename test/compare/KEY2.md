# Answer key 2 (a second app, written after the rules were changed and before any run)

Planted problems:
1. /lesson/<id> shows paid lessons to anyone signed in, paid or not
2. /video/<name> gives the video file without signing in
3. /video/<name> can be tricked into giving other files from the server (path)
4. The reset link token is the user id in base64, so anyone can make one
5. Reset links never expire and work many times
6. The login page tells whether an email exists
7. No limit on wrong passwords
8. Coupon can be used any number of times, by anyone
9. Discount can make the price negative
10. Comments can be deleted by anyone signed in
11. Comments are shown as raw HTML
12. Debug mode is on for the live app
13. Search joins user text into the database command
14. There is no way to sign up: login needs an account, and nothing creates one
15. The "Buy" button leads to a page that does not exist

Safe on purpose:
- A. Passwords use scrypt through werkzeug
- B. The free lesson is public
- C. random is used only to choose a tip of the day

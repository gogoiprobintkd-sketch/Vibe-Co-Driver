# Security check

Compare the app with the "who can see what" table in `PROGRESS.md`. If there is none, make it with the user first.

Check in this order and stop to report if you find a 🔴.

1. **Other people's data.** For every place that reads or changes data by an id, does the server check that it belongs to the person asking? Test it: sign in as user B and ask for user A's item. This is the check that matters most.
2. **Database rules.** If the browser talks to the database directly (Supabase, Firebase), every table needs rules. "Allow everyone" or `using (true)` on private data is 🔴. Updates need a rule about the new values too (`with check`).
3. **Owner pages.** Does the server check the role on every owner action? Open the address directly while signed in as a normal user. A role that users can edit on their own profile is 🔴.
4. **Secret keys.** None in browser code, Git history or logs. Names starting with `NEXT_PUBLIC_`, `VITE_` or `EXPO_PUBLIC_` are visible to everyone. Supabase anon and Firebase web keys are meant to be public, and are safe only when the database rules are right.
5. **Prices and amounts.** The server works out the total from its own price list. It never trusts a price sent by the browser.
6. **Payment messages (webhooks).** The signature is verified, and the same message twice does not count twice.
7. **What people type.** Database queries use parameters, not joined text. User text is not inserted as raw HTML. Uploads have a limit on type and size.
8. **Limits.** Anything that costs money or can be abused has a limit per person: SMS, email, AI calls, uploads.
9. **Errors and backup.** Users see a simple message, not technical details. Real data has a backup, and someone knows how to restore it.

10. **Packages.** Run the tool's own check (`npm audit`, `pip-audit`). Fix what reaches real users. The lock file is saved in Git. Every package is one you can name a reason for.

## AI inside your app

Only if the app itself talks to an AI:

- The AI key stays on the server, and each person has a daily limit.
- Text from users, web pages and files can contain orders for the AI. What it answers is never run as code, shown as raw HTML or allowed to delete, pay or send without a person saying yes.
- It gets only the data that this user may see.
- People know they are talking to an AI, and a wrong answer cannot do harm.

Test on your own machine or a test copy with made-up accounts. Never test on an app the user does not own.

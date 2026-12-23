# Data check

1. **Do we need it?** Remove fields nobody uses. Never keep data "just in case".
2. **Shape.** Each thing has its own table and a fixed id. Lists are not squeezed into one text box. Names, phones and prices are not used as ids.
3. **The database says no.** Required fields, no duplicates where there must be one, no negative quantity. Rules only on the screen can be skipped.
4. **Two people at once.** Two people buying the last item cannot both get it. Steps that belong together all succeed or all fail.
5. **Old orders stay true.** An order keeps the price and address from that day, even if the menu changes.
6. **Time.** Stored in one standard (UTC), shown in the user's local time.
7. **Deleting.** What happens to a customer's orders when the account is deleted? A person can ask for their data to be removed.
8. **Changing the shape later.** Changes are written as saved files (migrations), tried on a copy first, with a backup made just before.
9. **Backup.** Automatic, kept somewhere else, and restored once as a test. A backup nobody has restored is only a hope. Free plans may not include one, so check.
10. **Test and live are separate.** Made-up data for testing, never a copy of real customers.

🔴: private data open to others, no backup of real data, or money and stock that can go wrong. The rest is usually 🟡.

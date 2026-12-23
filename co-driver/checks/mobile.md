# Mobile app check

Use with the security check when the app is installed on Android or iPhone.

## Safety

1. **Anything inside the app can be read.** People can open an app file and find its keys. Secret keys belong on a server.
2. **The server decides.** Checks inside the app can be skipped, so prices, roles and limits are checked on the server.
3. **Login tokens** go in the phone's secure storage (Keychain on iPhone, Keystore on Android), not plain storage such as AsyncStorage or SharedPreferences.
4. **Only https.** No setting that allows unprotected traffic in the released app.
5. **Permissions.** Ask only for what a feature needs, at the moment it is needed. The app still works if the person says no.
6. **Links that open the app** cannot sign someone in or pay without a check.

## Feels right on a real phone

- slow internet, no internet, and coming back online
- a small phone, large text setting, dark mode
- keyboard open: can they still see the field and the button?
- the Android back button, a phone call in the middle, closing and reopening
- buttons are easy to press with a thumb

## Before the store

Store rules change. Read the current official page before promising a date or price.

- developer account, its fee and identity check. Start early, it can take days
- Google may require a test with real testers before a new personal account can publish
- privacy policy link, and honest answers about what data is collected
- if people can make an account, they can delete it from inside the app
- digital goods may have to use the store's own payment system
- the signing key is backed up safely. Losing it can block updates
- a way to make people on an old, broken version update. A store update is not instant, unlike a website

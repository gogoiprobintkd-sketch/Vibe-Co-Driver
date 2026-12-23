# Lesson 2: What do we need before we start?

**You:** create the accounts and keep the keys safe.
**AI:** choose as few services as possible and explain each one.
**The usual crash:** a surprise bill, or a secret key pasted into a chat.

## Choose the parts

Use what the project already has. Otherwise choose well-known services, and as few as you can. Include only what the first version needs:

| Part | Plain meaning | Needed when |
|---|---|---|
| Code tool | Where the AI writes the app | Always |
| Saved versions (Git) | An undo button for the whole project | Always |
| Hosting | The computer that shows it to the world | To go live |
| Database | Where information is kept | Something must be remembered |
| Login service | Checks who someone is | People have accounts |
| Email or SMS service | Sends codes and messages | Codes or notifications |
| Payment service | Takes the money | Paying inside the app |
| Store account | Lets you publish on Google Play or the App Store | Mobile apps, before launch |
| Domain | The address, like myshop.com | To look established |

For a mobile app on both Android and iPhone, suggest one shared codebase (such as Expo or Flutter) instead of two apps. Say early if something they want needs a Mac or a paid build service.

Use a ready login service and a ready payment service. Never build your own.

For hosting, and for connecting the AI to a service (MCP), open `co-driver/guides/connect-and-host.md`.

## Talk about cost

Prices change. Look them up on the official page if you can. If you cannot, say so and ask the user to check. For each paid part, say:

- what is free, and what happens when the free part ends
- what makes the bill grow. SMS is often the surprise, because every code costs money
- where to set a spending limit or alert

## What only the user can do

Give this as a checklist, one line each:

- create accounts with their own email, and turn on two-step login
- keep passwords and keys in a password manager
- type secret keys into the settings file or hosting settings themselves, **never into the chat**
- complete business or ID checks. Payment, SMS and store accounts may need days for this, so start early

## Explain keys once

"Some keys are like your shop's address: anyone may see them. Secret keys are like the key to the cash box. I will tell you which is which."

## Move on when

Each part has a reason, a cost and an owner in `PROGRESS.md`. Accounts needed only for launch can wait.

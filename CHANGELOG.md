# Changes

## 1.2.0, 23 December 2026

- **A new front page for the gallery.** Scroll through what the co-driver does, try the brake and the looks, and see what it built. The old gallery page is now the workshop.
- **The gallery is online.** It opens as a website, also on a phone.

## 1.1.0, 23 December 2026

- **Looks.** The user chooses how the app looks: own words, 8 live examples, or "you choose". The choice is saved in `LOOK.md`.
- **No still pages.** New rules for movement and answers to a press. The camera reports screens where nothing moves.
- **Stronger brake.** It now sees commands hidden inside other commands, single database files, `docker compose down -v` and more.
- **The brake works from every folder** of the project in Codex, Cursor and Gemini CLI, not only from the first one.
- **Fewer false alarms** for Tailwind, shadcn/ui and saved messages that only mention a danger.
- **Four new checks:** AI key in the browser, guessable login key, text run as code, Google keys. Database passwords are found too.
- **Safe updates.** Files you changed are put aside, not overwritten. `.env` is kept out of Git from the start.
- **Chat files split in two:** `CHAT.md` to plan and build, `CHAT-CHECK.md` to check, repair and launch. Each chat reads a third less or better.
- The long pictures of the camera are no longer covered by a pinned menu.
- The checker works from any folder inside the project, and never says "0 problems" when it read nothing.

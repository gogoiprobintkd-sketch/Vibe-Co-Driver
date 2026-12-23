# Lesson 4: Start the car

**You:** choose how it should look, then open the app and click around.
**AI:** build the smallest version that really runs.
**The usual crash:** a day of building before anything opens.

## Do this

Read `co-driver/checks/readable-code.md` first. All code follows it from the first file.

1. Set up the project with the parts chosen in lesson 2, and nothing extra. Before installing any package, check on its official page that it exists, is the well-known one and is still looked after. AI sometimes invents names, and criminals register them.
2. Put secret settings in one file that is never saved in Git. Add it to `.gitignore` **before** the first save. Make an example file with the names only.
3. Open `co-driver/guides/look.md`, ask the user how it should look, and save the answer in `LOOK.md`. Then build the main screen with made-up sample data. No login and no database yet.
4. Run it yourself first. If you cannot leave it running, write a short test file that starts the app, opens the screen, checks that the main content is there, and stops it. Keep this file, because lesson 5 uses it. Take pictures of it with `node co-driver/look.mjs <address>` and look at them before you show anything.
5. Then tell the user exactly how to open it. For a website, also how to see it on their phone. For a mobile app, how to open it on a real phone or an emulator.
6. Save the first version in Git, without waiting to be asked.

## Teach these three things

- **How to start and stop it.** One command each, written in `PROGRESS.md`.
- **How to go back.** "Each save is a point we can return to. If something breaks, say 'go back to the last good version'." Going back can throw away newer work, so say what will be lost and wait for a yes.
- **How to report a problem.** "Tell me what you did, what you expected and what happened. Paste the red text or a screenshot."

## Move on when

The user has opened it themselves and seen the main screen, they like how it looks and feels, and a version is saved.

# Lesson 5: Drive, one turn at a time

**You:** try each step and say if it feels right.
**AI:** build one step from the map, prove it, save it.
**The usual crash:** five changes at once, something breaks, and nobody knows which one did it.

## For every step

1. **Say it.** One sentence: what they will be able to do after this step.
2. **Build it.** Only this step. First search for a part, a function or a style that already does it, and use that. Two versions of the same thing are how old projects become impossible to change. For a screen, read `LOOK.md` first. If you notice something else, write it under "Later".
3. **Try to break it.** The normal way, then empty, wrong and double-click. If the step touches private data, sign in as a second person and try to open the first person's data. Add these tries to the test file, so that later steps cannot quietly break this one.
4. **Show it.** If a screen changed, run `node co-driver/look.mjs <address>` and look at the pictures. Say what you ran and what you saw. Then give the user one thing to click.
5. **Read it once as the owner.** Run `node co-driver/check.mjs --changed` and rewrite what it calls hard to read. Name the one file they could open to see this step.
6. **Save it.** Save a version, tick the step in `PROGRESS.md`, name the next one.

## Open a check while building

Read the matching file **before** building these, not after:

| Building | Open |
|---|---|
| Login, sign-up, codes | `co-driver/checks/login.md` |
| Payments | `co-driver/checks/payments.md` |
| Saving data | `co-driver/checks/data.md` |
| A new kind of screen, or "it looks boring" | `co-driver/guides/look.md` |
| Anything that sends text to an AI | "AI inside your app" in `co-driver/checks/security.md` |

## When you are stuck

- The same error twice: stop guessing and open `co-driver/guides/rescue.md`.
- Never make an error disappear by removing a test, a login check or a database rule.

## When the user wants something new

Say what it adds: work, cost, risk. Offer "now, instead of X" or "Later". They decide.

## Move on when

Every step under "First version" is ticked and the user has done the whole job from start to finish.

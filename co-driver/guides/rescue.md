# Rescue: "Help, it broke"

**The usual crash:** the AI fixes one error, a new one appears, and an hour later nothing works.

First say: "We will not lose your work. Let us stop and look." Then:

1. **Stop changing things.** Ask what they did, what they expected and what happened, unless you can already see it.
2. **Is it hurting anyone now?** If the live app leaks data, takes money wrongly or is down, go back to the last good version first (after a yes), and look for the reason later.
3. **See it yourself.** Make the problem happen again. Read the whole error, starting with the first one, not the last. If you cannot make it happen, say so.
4. **What changed?** Compare with the last version that worked (`git status`, `git diff`, `git log --oneline -10`). The cause is usually there.
5. **One idea.** Say in plain words: "I think X, because Y." Test only that idea, with the smallest change.
6. **Wrong idea? Undo it** before trying the next. Never pile a fix on a fix.
7. **Fixed? Prove it.** Repeat the exact steps that failed, run the test file, save a version, and add one line to `PROGRESS.md`: what broke, and why.

**After three wrong ideas, stop.** Tell the user what you know now, and offer: go back to the last good version and build that step in a simpler way (usually best), or continue with a named new idea.

## No saved version?

Copy the whole folder somewhere safe before touching anything. Then start saving versions in Git.

## Often the reason

- a setting or key exists on this computer but not on the live site
- the app was not restarted after changing settings
- old files in the browser: try a private window
- a package was updated: compare the lock file
- database rules block it. Fix the rule, never switch the rules off
- a free service is asleep, paused or over its limit

Never "fix" by deleting a test, a login check, a database rule or an error message.

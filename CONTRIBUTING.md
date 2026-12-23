# Look after this repo

You need Node.js 24. There is nothing to install.

```text
node test/build-chat.mjs
node test/all.mjs
```

The first command writes `CHAT.md` and `CHAT-CHECK.md` again from the rules. The second runs every test. GitHub runs them too, on Windows, Mac and Linux.

## Where to change what

| You want to | Change | Then |
|---|---|---|
| Pause a new dangerous command | `test/brake-commands.mjs` first, then `co-driver/tools/brake-rules.mjs` | Run the tests |
| Find a new mistake in code | `test/sample-apps.mjs`, then `co-driver/tools/danger-rules.mjs` | Change the number in `README.md` |
| Know a new kind of secret key | `co-driver/tools/secret-patterns.mjs` | The brake and the checker both use it |
| Add a look | `co-driver/looks/`, and the table in `co-driver/guides/look.md` | Try it on a phone too |
| Change a rule | The file in `co-driver/`. If beginners need it everywhere, also `APP-BUILDERS.md`, which is written by hand | Build the chat files |

## Rules for the rules

- `AGENTS.md` is read every time, so every word costs every user. Put details in a file that is opened only when needed.
- Say each thing in one place, and point to it from the others.
- New advice needs a reason: a real mistake that somebody made.

## Look at these every 3 months

- the addresses in `co-driver/connections.json`, then its `checked` date
- how each AI tool wants its brake settings (`setup.mjs`)
- the hosting table, and the places in `APP-BUILDERS.md`

## A new version

Change `version.json` and `CHANGELOG.md` together.

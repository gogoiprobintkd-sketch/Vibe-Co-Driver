# Readable code

The person who owns the app must be able to open any file and follow it from the first line to the last. Code that only an AI can read is not finished, even if it works.

## Write it like this

1. **Start every file with one or two plain sentences:** what this file does and who uses it.
2. **Use full words for names.** `customerPhone`, not `cp`. `order`, not `o`. This includes loops and small functions. Only `id`, `x` and `y` may be short.
3. **Name things for what they mean in the app:** `isSlotFree`, `cancelBooking`. Not `handleData`, `process2`, `temp`.
4. **One step per line.** Never put several commands on one line to save space.
5. **One job per function.** Aim for 25 lines, and never more than 50. If you need the word "and" to describe it, split it.
6. **Short files.** Aim for under 200 lines, and never more than 300. Name each file after its job.
7. **Tell the story in order.** The main thing first, small helpers below it.
8. **Give numbers a name:** `const MINUTES_A_CODE_WORKS = 10`, not a bare `600000`.
9. **Say why in comments, not what.** `// Two people may press Book at the same moment.`
10. **Choose the plain way over the clever way.** No question marks inside question marks, no long chains, no tricks. If a pattern must be cryptic, write above it what it finds, with an example.
11. **Delete what is not used.** No old code kept in comments.

## Prove it

- Run `node co-driver/check.mjs`. It lists code that is hard to read.
- Then take one function you just wrote, read only its names and comments, and say in one sentence what it does. If you cannot, rewrite it.
- When you show a finished step, name the file to open first, so the user can look.

## Example

Hard to read:

```js
const t=(c,m)=>c.reduce((a,x)=>a+(m.find(i=>i.id==x.i)?.p??0)*x.q,0)
```

Readable:

```js
// Prices come from our own menu, never from the customer's browser.
function orderTotal(cart, menu) {
  let total = 0;
  for (const line of cart) {
    const dish = menu.find(dish => dish.id === line.dishId);
    total += dish.price * line.quantity;
  }
  return total;
}
```

## In an app that already exists

Follow these rules in the parts you touch. Do not rewrite everything at once, because that can break what works. List the hardest files to read and offer to clean them one at a time, with a test before and after.

Code made by a tool (`dist`, `components/ui` from shadcn, `node_modules`, lock files) is not meant to be read. Leave it alone.

🟡 for code that is hard to read. 🔴 if it is the code for login, payments or private data, because nobody can check what they cannot read.

# UI and UX check

Open the app and use it. Do not judge screens from code alone. While the app runs, take pictures of it, then open and look at them:

```text
node co-driver/look.mjs http://localhost:3000 cart owner
```

This saves each page as a phone and as a computer show it in `co-driver/pictures/`, and lists text that is cut off, tiny buttons, screens where nothing moves, and errors. For a page behind a login, add `--cookie name=value`. It needs Chrome or Edge. If it cannot run, ask for screenshots.

Do the main job on a phone-sized screen (about 375 wide) first, then on a computer.

## Can people finish the job?

1. In 5 seconds, can a stranger say what this is and what to press?
2. One main button per screen, and it says what happens: "Place order", not "Submit".
3. Count the steps and the boxes to fill. Remove what is not needed. Do not ask for sign-up before it is useful.
4. After pressing, something visible happens at once. The button cannot be pressed twice.
5. They can go back, undo or edit without losing what they typed.
6. At the end they know it worked, and what happens next.

## The forgotten screens

- **Empty:** says what will be here and how to add the first one
- **Loading:** shows that something is happening
- **Error:** says what went wrong and what to do, in plain words, next to the problem
- **No internet, no permission, page not found**

## Can everyone use it?

- Text at least 16px for reading, and strong contrast in sunlight
- Buttons about 44px or larger, with space between them
- Zoom is allowed. Text can get larger without breaking
- Every box has a visible label, not only grey hint text
- Meaning is not shown by colour alone
- It works with a keyboard, and pictures have descriptions
- Phone fields open the number keyboard

## Is it alive, and is it theirs?

The full guide is `co-driver/guides/look.md`. Check here:

- It follows `LOOK.md`. If there is none, make it with the user first
- Every press answers at once, and changes are shown, not swapped
- The first screen has one memorable moment that belongs to this subject
- It could not belong to any other company
- It stays smooth on a cheap phone, and stands still for people who asked for less movement

## Does it look trustworthy?

- The same colours, spacing, corners and button styles everywhere
- Real text and pictures. No "lorem ipsum", dead links or made-up reviews
- Prices, delivery charges and conditions show before the last step
- Long names, big numbers and the user's language fit

🔴 is for things that stop people finishing the main job, or that mislead them about money. The rest is 🟡, also a screen that never answers or looks like every other AI page. In an app people already use, do not redesign without asking. Suggest the smallest change.

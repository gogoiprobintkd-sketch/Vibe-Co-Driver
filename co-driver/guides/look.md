# Choose the look and make it feel alive

The user judges the app by what they see and touch, not by the code. A page that only stands there is not finished, even if everything works.

## 1. Ask what they want

Do this in lesson 4, before the first screen, or when they say it looks boring. This is the one question you always ask and wait for, even if they said "decide the rest yourself", because nobody else can answer it. Skip it only if they already described the look. One question:

> **How should it look and feel?**
> 1. **Tell me in your own words**, name a site or app you love, or give me a screenshot
> 2. **Pick by looking:** open `co-driver/looks/index.html`, try the 8 looks, press "Use this look" and paste the answer here
> 3. **You choose for me**

- **Own words win** over everything below. Repeat what you understood in one sentence. Ask one more question only if two answers would look completely different.
- **A site they love:** say what makes it work (size, space, colour, movement) and use that. Never copy its logo, pictures, words or exact layout.
- **"You choose":** pick the look that fits their customers, say why in one sentence, and go on.
- They can mix: "Magazine, but with the movement of Playful".
- Already has a design or brand? Keep it. Improve only movement, space and the forgotten screens.

## 2. The eight looks

These are starting points. Always change the picture, the colours and the letters to fit **their** world. Nobody should recognise the example.

| Look | Fits | Make it like this |
|---|---|---|
| **Quiet premium** | Fine shops, studios, doctors | White space, light large letters, thin lines, one accent used rarely. Slow, small movement |
| **Living colour** | Food, beauty, music, events | One moving material fills the screen (liquid, smoke, cloth, light) and follows the finger. White words, almost nothing else |
| **Bold blocks** | Delivery, sport, students | Flat full-width colour, huge narrow capitals, no shadows, no round corners. Fast, straight movement |
| **Glass and light** | Travel, weather, photos | A beautiful picture or light behind, few blurred panels with a bright edge. Darken the panel until words are easy to read |
| **Real objects** | Products, food, tools | The product large, with real light and shadow. It turns with the finger. Buttons sink when pressed |
| **Playful** | Learning, families, habits | A character that looks, waits and celebrates. Round shapes, 3 happy colours, bouncy movement |
| **Magazine** | Stories, fashion, restaurants | Very large letters with character, one strong picture, uneven columns. Movement like turning a page |
| **Instrument** | Dashboards, stock, money | The most important number is the largest thing. A picture of the state, not only tables. Numbers count to their new value |

## 3. Write it down once

Save the choice in `LOOK.md` (under 30 lines): the look in one sentence, their own words, colours with their job, letters and sizes, corners, movement (lively or calm), and the **one picture from their world**. It must be a thing you can see, such as shelves with boxes for a stock app, or a cinema seen from above whose seats fill up. A number, a word or an icon is not a picture. Let it show real information, so that it is useful and not only pretty. Put colours, sizes and times in one style file, and use those names everywhere. Read `LOOK.md` before every new screen, so that screen 9 still belongs to screen 1.

## 4. Make it alive

Every item here is part of "finished":

1. **Every press answers at once,** in the place that was pressed: it sinks, fills or changes its words. Nothing waits silently.
2. **Show the change, do not swap it.** A chosen marker slides. An added item flies to the cart and the number counts up. A deleted row closes its gap. The tick draws itself in the button.
3. **Screens are connected.** The picture you press grows into the next page. Use the View Transitions API on the web, or shared transitions in a mobile app.
4. **One great moment.** The first screen has one thing people want to touch or show a friend: it moves, turns or reacts to finger, pointer or scroll, and belongs to the subject. One, not five.
5. **Waiting and empty screens have the same look.** Waiting shows the shape of what is coming. Empty shows the picture from their world and one button.
6. **Success feels good.** The main job ends with a small celebration in the style of the look.
7. **On a phone, use the phone:** pull, swipe, sheets that follow the finger, and a light vibration in an app.

**Times:** answer to a press 100 to 200 ms, a change 250 to 500 ms, the great moment up to 1 second and never in the way. Things slow down as they arrive.

**Keep it fast:** move only `transform` and `opacity`. Stop what is off the screen. Load heavy 3D after the words. It must stay smooth on a cheap phone.

**Keep it kind:** when the device asks for less movement (`prefers-reduced-motion`), show the end state at once. Everything also works without movement.

**Simplest tool first:** CSS, then the browser's own animation tools, then a well-known library the project already has (Motion for React, Reanimated for React Native). Canvas or three.js only for the great moment.

## 5. Not like every AI page

Do not use these unless the user asks:

- purple or blue fades, glowing blobs behind a title, dark page with one neon colour
- a title, two buttons and three equal cards with icons
- the letters every computer already has (Arial, Segoe, system-ui). Seven free fonts are in `co-driver/looks/fonts/`: copy the one that fits, with its line from `LICENCE.txt`
- the same round corner and grey shadow on everything
- small capital labels above headings, emoji as icons, made-up numbers and reviews
- every section fading up while scrolling, everything growing on hover

## 6. Look at it, twice

1. Run `node co-driver/look.mjs <address>` and open the pictures. It also says when nothing answers a press.
2. On a computer the page must use the width: a phone screen in the middle of an empty page is not finished.
3. Ask yourself: would someone know what this business is with the words covered? Is there one thing to remember? Could it belong to any other company? If the last answer is yes, change the picture, the letters or the layout, not only the colour.
4. Improve the weakest thing once, look again, then show the user. Ask: "What feels right, and what does not?" Change `LOOK.md` with the answer.

Pretty never beats clear. After this, do the check in `co-driver/checks/ui-ux.md`.

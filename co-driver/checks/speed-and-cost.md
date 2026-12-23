# Speed and cost check

Find the narrowest part of the road first. Measure before changing anything. Most small apps do not need more servers.

## Speed

Try it on a phone with slow internet, with a realistic amount of data (for example 1,000 orders, not 3).

| Usual bottleneck | Sign | Usual fix |
|---|---|---|
| Large pictures | Page appears slowly | Resize, modern format, load when needed |
| Loading everything | Slow lists | Pages of 20 to 50 |
| One database question per row | Slower with every new order | Ask once for all rows |
| No index | Search and filters slow down as data grows | Index the fields you search by |
| Waiting for email, SMS or AI | Button hangs | Do it in the background, show progress |
| Too much code on the first screen | Blank screen on cheap phones | Remove unused packages, load later |
| Free server going to sleep | First visit is slow | Tell the user, or a paid plan |

## Cost

Work out one simple sum with the user: "If 1,000 people use this in a month, what do we pay?"

- List every service that charges per use: SMS, email, AI, maps, storage, traffic, database.
- Use today's prices from the official page. If you cannot look, say the number is unknown. Never guess a price.
- For each: free limit, what happens after it, and what one busy day or one attacker could cost.
- Set a spending limit or alert on each. Some services only send an alert and keep charging, so check which it is.
- AI features: limit per person, limit the length, save repeated answers.

🔴: a stranger can create a large bill, or the main job fails at the expected number of users. Otherwise 🟡. Do not prepare for a million users when there are ten.

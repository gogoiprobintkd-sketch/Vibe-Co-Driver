# Lesson 3: Draw the map

**You:** check that the map matches your idea.
**AI:** turn the idea into screens, data, rules and small steps.
**The usual crash:** finding out after launch that any customer can see everyone's orders.

If one of these ready maps is close, open only that one and adjust it: `co-driver/maps/order-taking.md`, `shop.md`, `booking.md`, `members.md`, `business-site.md`.

## 1. Screens

List the screens in the order a person meets them, at most 7 for a first version. For each: what they see, and the one main thing they do there.

For every screen also decide what shows when it is **empty**, **loading**, and **broken**. These are the screens AI forgets.

## 2. Data

List what is saved, in everyday words: "Order: who, what, address, price, status". For each thing ask, "Do we really need this?" Data you never collect can never leak.

## 3. Who can see and change what

Make this table with them. It is the most important part of the map, and the security check uses it later.

| | Visitor | Customer | Owner |
|---|---|---|---|
| Menu | see | see | see, change |
| Orders | no | own only | all |

These rules must be enforced on the server or in the database. Hiding a button is not a rule.

## 4. What if?

Ask the three that fit best:

- What if they press the button twice?
- Mobile app: what if they say no to a permission?
- What if the internet drops halfway?
- What if they type nonsense, or a negative number?
- What if payment works but saving the order fails?
- What if two people take the last item together?
- What if they lose the phone or email they log in with?

## 5. Build order

Steps small enough to test in a few minutes. Good order: the main screen with sample data, then saving data, then login and the rules from the table, then the owner's side, then payments, then polish. Each step ends with something the user can click.

## Move on when

They have said yes to the screens, the table and the build order, and it is all in `PROGRESS.md`. Then save a first version and build step 1.

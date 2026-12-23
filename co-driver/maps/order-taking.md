# Ready map: Order taking

For: food, tiffin, flowers, small makers who deliver themselves. This is a starting point for lesson 3. Change it to fit the person, and do not ask what it already answers.

**Screens:** Menu, Order form, Order placed, Owner: today's orders

**Data:** Item: name, price, available today. Order: name, phone, address, items, price on that day, total, status, time

| | Visitor | Customer | Owner |
|---|---|---|---|
| Menu | see | see | see, change |
| Orders | no | only own confirmation | all |

**Build order:** menu with sample items; place an order; owner list behind a login; change status; edit the menu

**Usually later:** online payment, ratings, coupons, chat, delivery tracking

**Keep it simple:** No customer login. Cash or a payment link. Orders also reach the owner by a message they already read.

**What if?**

- ordering after closing time or for a day off
- an item runs out while someone is ordering
- the same order sent twice
- fake orders: limit orders per phone number

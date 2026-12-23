# Ready map: Online shop

For: selling products that are shipped. This is a starting point for lesson 3. Change it to fit the person, and do not ask what it already answers.

**Screens:** Products, Product, Cart, Checkout, Order placed, My order, Owner: orders and products

**Data:** Product: name, pictures, price, stock. Order: items with price on that day, address, payment id, status

| | Visitor | Customer | Owner |
|---|---|---|---|
| Products | see | see | see, change |
| Orders | no | own only | all |
| Stock | see if available | see if available | see, change |

**Build order:** products with sample data; cart; order without payment; owner side; payment in test mode; order emails

**Usually later:** reviews, wish list, coupons, accounts, several sizes or currencies

**Keep it simple:** Fewer than about 20 products and no developer? Say honestly that a ready shop service may be cheaper and safer than building.

**What if?**

- two people buy the last one
- payment works but the order is not saved
- return and refund
- delivery price for far places

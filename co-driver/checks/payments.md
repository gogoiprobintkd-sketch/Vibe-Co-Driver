# Payments check

Use the payment company's test mode for everything here. Turning on real payments is a brake moment.

1. **Never touch card details.** Use the payment company's own page or form. A card number or CVV in your code, database or logs is 🔴.
2. **The server sets the price** from its own list, including discounts and delivery.
3. **Paid means the payment company said so,** through a signed message (webhook) or a check from your server. A "success" page in the browser proves nothing.
4. **The same message can come twice, late or out of order.** One payment makes one order. Store the payment id and refuse repeats.
5. **Amount, currency and order** in the message match what you expected.
6. **Test keys and live keys** are separate, and live keys are only on the live server.
7. **Refunds and coupons.** Only the owner can refund. Coupons cannot be reused without limit or make the total negative.
8. **Money is stored in whole small units** (paise, cents), not decimals.

## Try these

| Do this | Should happen |
|---|---|
| Pay normally | One order, marked paid |
| Payment fails | Clear message, nothing lost, can try again |
| Close the page right after paying | The order is still marked paid |
| Press pay twice | Charged once |
| Send the same webhook twice | Nothing changes the second time |
| Change the price in the browser | The server ignores it |

## People and rules

- Show the full price before paying, and a receipt after
- Refund and cancellation rules are easy to find
- Say who to contact when money is cut but the order is missing
- Tax and invoices differ by country. Suggest asking an accountant

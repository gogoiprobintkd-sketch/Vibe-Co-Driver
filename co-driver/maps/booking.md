# Ready map: Booking

For: salons, doctors' visits, classes, rentals, rooms. This is a starting point for lesson 3. Change it to fit the person, and do not ask what it already answers.

**Screens:** Services, Choose time, Your details, Booked, Change or cancel, Owner: calendar

**Data:** Service: name, length, price. Opening hours and days off. Booking: service, start, end, name, contact, status

| | Visitor | Customer | Owner |
|---|---|---|---|
| Free times | see | see | see, change |
| Bookings | no | own only, through a private link | all |

**Build order:** services and free times with sample data; book; stop double booking; confirm and cancel; owner calendar; reminder

**Usually later:** payment in advance, several staff, calendar sync, waiting list

**Keep it simple:** No login: a private link in the confirmation is enough to change or cancel. Free times never show who booked.

**What if?**

- two people take the same time: the database must refuse the second
- time zones and clock changes
- cancelling five minutes before
- people who do not come

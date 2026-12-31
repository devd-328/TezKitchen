# Tests

What we test and why. Tick each one when it exists and passes.

## Kinds of test

| Kind | Checks | Tool |
|---|---|---|
| Rule tests | Small calculations, such as totals and the sales day | Vitest |
| API tests | Real requests against a real test database | Vitest |
| Browser tests | Full flows, including turning the internet off | Playwright |

Most tests should be API tests, because the most important rules live in the API and database. Tests use their own PostgreSQL database, never the live one.

## Must pass

### Orders and money

- [x] The total is right for several items and quantities
- [x] Online, a changed price from the browser is ignored
- [x] Offline, a different price is kept and the order is flagged
- [x] An unavailable item is refused online
- [x] A burger with a note and one without stay as separate lines
- [x] An old order keeps its price after the menu changes
- [x] The change is right, and too little cash can't be placed
- [x] The receipt shows the saved prices, and nothing else on the screen is printed

### Stock

- [x] 3 burgers using 1 bun each remove 3 buns
- [x] A deal reduces every ingredient in it
- [x] If one ingredient is short, nothing is saved and no stock changes
- [x] **Two orders for the last item at the same moment: one succeeds, one is refused**
- [x] Cancelling adds the stock back once, even if Cancel is tapped twice
- [x] The low-stock alert appears once, not on every order after that
- [x] A +20 delivery made during a sale keeps both changes

### Offline sync

- [x] **The same order sent twice is saved once, and stock drops once**
- [x] The same order sent twice at the same moment is still saved once
- [x] 10 offline orders all sync, with none lost and none repeated
- [x] An order survives a page refresh before it syncs
- [x] An offline order is accepted without enough stock, and the manager is alerted
- [x] An order synced as Collected doesn't appear in the kitchen
- [x] An order synced as Cancelled doesn't change stock
- [x] The counter page opens when the server is down, broken or too slow
- [x] Manager pages, the kitchen and the API are never saved for offline use
- [x] One bad order doesn't block the others
- [x] Orders sync after an expired login is renewed, under the original cashier

### Order status

- [x] Only the allowed steps work, such as New to Preparing
- [x] If Cancel and Preparing arrive together, only one succeeds

### Daily job

- [x] It deletes nothing unless the switch is exactly "on"
- [x] It refuses to reset when there is a real staff account
- [x] Nobody can start it without the secret
- [x] Orders placed during a reset leave the stock right

### Access

- [x] Requests without a login are refused
- [x] Every route refuses the roles that shouldn't use it
- [x] **A Lahore manager can't read or change Karachi's data**
- [x] Head office, which has no branch, is refused at every branch address
- [x] The database refuses a head office user with a branch, and anyone else without one
- [x] A live-update token can't join another branch's channel. Also checked on Supabase itself on Dec 26
- [x] The Supabase Data API can't read any table. Checked by hand on Dec 23, and a test checks that every table is locked

### Reports

- [x] Sales leave out cancelled orders
- [x] Cash and card add up to the sales
- [x] An order at 1:30 am counts toward the previous day
- [x] Orders at 4:59 am and 5:00 am land on different sales days
- [x] A late offline order counts on the day it was placed
- [x] Head office sees the same numbers as each branch's own manager
- [x] A branch without orders is still listed

## Check by hand before a demo

- [x] An order reaches the kitchen within 2 seconds on two real devices. Under 1 second on Dec 26, laptop to phone
- [ ] Turn Wi-Fi off, take orders, turn it on and watch them sync
- [ ] Someone new places a 3-item order in under 30 seconds
- [ ] The kitchen screen is readable from 2 metres
- [ ] A receipt comes out right on a real 80 mm printer

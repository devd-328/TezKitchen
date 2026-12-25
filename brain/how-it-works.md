# How it works

The exact rules are in the [PRD](../PRD.md). This file explains the hard parts.

## Placing an order

1. The cashier taps Place. The browser creates a unique ID and an order number such as A-087.
2. The browser saves the order in IndexedDB **before** sending it, so a refresh or crash can't lose it.
3. The API checks login, role, branch and item availability, and works out the price.
4. In one transaction, the database saves the order and reduces the stock.
5. The kitchen screen gets a live message.
6. The API replies with the order's ID, and the browser removes its own copy. If the order is refused, nothing was saved, so the copy goes too and the cashier can change the order.

## Offline sync

1. If no clear answer comes, the order stays in the browser, the banner shows how many are waiting, and the cashier starts the next order.
2. Every 10 seconds the browser tries again. Waiting orders are sent one at a time, oldest first, marked as offline.
3. The database allows each unique ID only once. A repeat returns the original order and changes nothing.
4. One bad order doesn't block the rest. It stays visible with its error.
5. The server saves the price the customer saw, the time the order was taken and the cashier who took it. It only checks that the cashier belongs to the branch.

**Finished before it was sent.** The cashier can mark a waiting order Collected or Cancelled, and that syncs with it. The server may already have the order from a lost reply, so the same ID now means "change that one": a cancel works only if it is still New, and puts the stock back.

The tap can also come while the order is being sent. The browser then removes its copy only if nothing changed since sending. Otherwise it keeps the order and sends the new status next.

The code is `syncOrders` in `src/lib/outbox.ts`. The storage and the request are passed in, so the tests run it against the real API without a browser.

**Never retype a waiting order.** A retyped order gets a new ID, so it is saved twice and stock drops twice.

## Opening the counter without internet

Saving orders is not enough. If the cashier refreshes the page, the browser needs the page itself.

1. While online, the counter page loads its own HTML once more, finds every script, style and font named in it, and saves them all. The HTML is saved last, so a dropped connection never leaves half a page.
2. A **service worker** (`public/sw.js`) is a small script that sits between the page and the network. When someone opens `/counter`, it asks the server first. It uses the saved page only if the server is down, broken or takes over 5 seconds.
3. The page then loads the last menu from the browser's storage, and orders wait as usual.

The page must have been opened once with internet on that device. It only works in the finished build, not with `npm run dev`, because files change without changing their names while developing.

## Selling the last item

Checking stock first and reducing it afterwards is unsafe, because two cashiers can both pass the check. The check and the change must be one statement:

```sql
UPDATE "BranchStock"
SET quantity = quantity - $1
WHERE "branchId" = $2 AND "ingredientId" = $3 AND quantity >= $1;
```

If no row changes, there wasn't enough stock and the whole order is undone. Offline orders skip the `quantity >= $1` part, because the customer already has the food.

An order uses several ingredients, so the real code first locks all their rows, always in the same order. Without that, order 1 could hold the buns and wait for the fillets while order 2 holds the fillets and waits for the buns. Neither could finish.

## When the reply gets lost

The counter sends an order, the server saves it, and the internet drops before the reply arrives. The counter can't know whether it worked.

1. The order becomes a waiting order. Nobody can change it.
2. The browser sends exactly the same order again, with the same ID.
3. If the first one was saved, the server returns it and changes nothing. If not, it saves it now.

Either way there is one order, and stock drops once.

## Three checks on every request

1. **Who are you?** The signed session cookie.
2. **Is your role allowed?** A cashier can't edit stock.
3. **Is this your branch?** The branch comes from the logged-in user, never from the request.

Hiding a button is not security. Anyone can send a request without using the screen.

## Live updates

1. The kitchen screen asks our API for a 1-hour token that contains the user's branch.
2. It uses the token to join the private channel `branch:<branchId>` on Supabase Realtime. A database rule refuses any other branch.
3. When an order is saved, the API sends a small message: `order:new` and the order ID.
4. The screen loads the order through our API, which checks role and branch as usual.

The database is the truth. A live message only makes the screen faster. If one is lost, the screen still gets the order when it reloads every 30 seconds or reconnects. While there is no live connection, it checks every 5 seconds.

**How the token works.** We made a pair of keys. The private one stays on our server and signs each token. Supabase has the public one and can check the signature, but anyone who changes the branch inside the token breaks it. The rule in the database then compares the branch in the token with the channel's name.

The code is `src/server/live.ts` (signing and sending) and `src/lib/live.ts` (listening).

## The daily job

Vercel calls `/api/daily` once a day at about 6 am in Pakistan, when the restaurant is closed. A few small queries keep the free Supabase project from being paused.

If `RESET_DEMO` is `on`, it also deletes all orders and puts back the sample stock and menu. Three things protect real data: the caller needs a secret, the switch must be exactly `on`, and one real staff account stops it. Everything happens in one transaction, and new orders wait until it is finished.

## Example order

2 Crispy Burgers (one "no mayo") and 1 Fries. Each burger uses 1 bun, 1 fillet, 20 g mayo and 15 g lettuce. Fries use 120 g potato.

| Ingredient | Before | Used | After | Low-stock level |
|---|---|---|---|---|
| Bun | 40 | 2 | 38 | 15 |
| Fillet | 22 | 2 | 20 | 20 (alert) |
| Mayo | 2,000 g | 40 g | 1,960 g | 500 g |
| Lettuce | 1,000 g | 30 g | 970 g | 300 g |
| Potato | 5,000 g | 120 g | 4,880 g | 1,000 g |

The two burgers are separate order lines because of the note. Mayo still drops by 40 g, because notes don't change stock.

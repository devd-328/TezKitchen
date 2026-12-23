# How it works

The exact rules are in the [PRD](../PRD.md). This file explains the hard parts.

## Placing an order

1. The cashier taps Place. The browser creates a unique ID and an order number such as A-087.
2. The browser saves the order in IndexedDB **before** sending it, so a refresh or crash can't lose it.
3. The API checks login, role, branch, item availability and price.
4. In one transaction, the database saves the order and reduces the stock.
5. The kitchen screen gets a live message.
6. The API replies, and the browser removes its waiting copy.

## Offline sync

1. If a request fails, the order stays in the browser and the banner shows how many are waiting.
2. When the API responds again, waiting orders are sent one at a time, oldest first.
3. The database allows each unique ID only once. A repeat returns the original order and changes nothing.
4. One bad order doesn't block the rest. It stays visible with its error.

**Never retype a waiting order.** A retyped order gets a new ID, so it is saved twice and stock drops twice.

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

1. It locks the order, so nobody can change it.
2. "Try again" sends exactly the same order with the same ID.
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

The database is the truth. A live message only makes the screen faster. If one is lost, the screen still gets the order when it reloads every 30 seconds or reconnects.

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

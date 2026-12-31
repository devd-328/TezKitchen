# Rules

How we work on the code. Business rules, such as when an order can be cancelled, are in the [PRD](../PRD.md#order-flow-and-rules).

## Never break these

1. An order and its stock change are saved in one transaction.
2. The server works out online prices. It never trusts a price from the browser, except for flagged offline orders.
3. The branch comes from the logged-in user, never from the request. Only `GET /reports/branches` reads across branches, and it changes nothing.
4. Every API route checks login, role and branch.
5. A waiting order is deleted from the browser only after the server confirms it.
6. Passwords are hashed. Passwords, keys and database links never go into the code, Git, logs or this folder.
7. The browser uses Supabase only to listen for live messages.

The reasons are in [security.md](security.md).

## Code

- TypeScript in strict mode. No `any` without a comment saying why.
- Check all input on the server.
- Money is whole rupees and stock is whole units. No decimals.
- Store times in UTC. Convert to Pakistan time only when showing them or working out the sales day.
- Write the simplest thing that works. Ask before adding a new package.
- Comments explain why, not what.

## Tests

- The full list is in [tests.md](tests.md).
- Any change to orders, stock, prices, sync or permissions needs a test.
- Fixing a bug starts with a test that fails because of it.
- Tests use their own database, never the live one.

## Git

- `main` always works. New work goes on a branch.
- Small commits that each do one thing, such as "Add stock check to order placement".
- Database changes go through Prisma migrations, never by hand in the Supabase dashboard.

## A feature is done when

- [ ] It meets its "Done when" line in the PRD
- [ ] Its tests pass
- [ ] Loading, empty, error and offline states work
- [ ] It works on a tablet-sized screen
- [ ] [changelog.md](changelog.md) and [tasks.md](tasks.md) are updated

# TezKitchen

TezKitchen is a web app for fast food restaurants with more than one branch. The cashier enters an order, the kitchen sees it, and the stock goes down on its own. If the internet drops, the counter keeps taking orders and sends them later.

It is a portfolio project with an invented restaurant and made-up data.

[![Watch the demo: an order placed at the counter appears on the kitchen phone](docs/demo.png)](https://tez-kitchen.vercel.app/demo.mp4)

**[Watch the demo](https://tez-kitchen.vercel.app/demo.mp4)** (102 seconds, no sound). It shows an order going from the counter to the kitchen, the change and receipt, orders taken without internet, and the manager pages. At [tez-kitchen.vercel.app](https://tez-kitchen.vercel.app) you can run a small pretend branch without a login.

![The counter screen with a burger order, a note that says "No onions", and the change from Rs 2,000](docs/counter.png)

| Kitchen | Manager |
|---|---|
| ![Kitchen tickets, oldest first, with waiting times and notes in English and Urdu](docs/kitchen.png) | ![Sales today with cash and card totals, a chart of sales by hour, low stock, best sellers and flagged orders](docs/manager.png) |

**Status:** all features work, and the app is live at [tez-kitchen.vercel.app](https://tez-kitchen.vercel.app). See the [build plan](brain/plan.md).

## What it does

- **Counter:** build an order with notes in English or Urdu, take cash or card, see the change, print a receipt, cancel an order, and work without internet.
- **Kitchen:** see orders oldest first with their waiting time, and move them to Preparing and Ready with one tap.
- **Manager:** see sales by day and hour, cash and card totals, best sellers and low stock, enter deliveries, and take an item off the menu.
- **Head office:** compare sales, payments, orders and low stock of all branches on one page.
- Everyone else sees only their own branch and the screens for their role.

## How an order travels

```mermaid
sequenceDiagram
    participant C as Counter
    participant S as Storage in the browser
    participant A as API
    participant D as PostgreSQL
    participant K as Kitchen
    C->>S: Save the order with its own ID
    C->>A: Send the order
    A->>D: In one transaction, save the order and reduce the stock
    A-->>C: Saved, with the same ID
    C->>S: Remove the copy
    A-->>K: Live message: there is a new order
    K->>A: Load the open orders
    A-->>K: The new order
    Note over C,A: No answer? The copy stays, and is sent again with the same ID.
    Note over A,D: The database allows each ID once, so nothing is saved twice.
```

## The hard parts

| Problem | Answer |
|---|---|
| Two cashiers sell the last bun at the same moment | The stock check and the change are one database statement, so only one order gets it |
| The internet drops after an order is sent, before the answer arrives | The order is sent again with the same ID, and the server returns the first one |
| The cashier cancels while the kitchen taps Start | The update works only if the order is still New, so the first one wins and the other person is told |
| The cashier refreshes the page with no internet | A service worker opens the copy that the counter page saved of itself |
| A delivery is entered while orders come in | The change is sent as +20, never as a new total |

[How it works](brain/how-it-works.md) explains the stock and offline parts step by step.

## Built with

TypeScript, Next.js and React for the screens, Express for the API, PostgreSQL with Prisma, IndexedDB and a service worker for offline orders. Tests use Vitest and Playwright.

## Run it

You need [Node.js 24](https://nodejs.org) and [PostgreSQL 17](https://www.postgresql.org/download/).

1. Create two empty databases. The app saves times in UTC, so set that as well:

   ```sql
   CREATE DATABASE tezkitchen;
   ALTER DATABASE tezkitchen SET timezone TO 'UTC';
   CREATE DATABASE tezkitchen_test;
   ```

2. Install the packages with `npm install`.
3. Copy `.env.example` to `.env`. Check the user and password in both database links, choose a `SEED_PASSWORD`, and make a `SESSION_SECRET` with the command written above it. The Supabase values can stay empty.
4. Create the tables with `npm run db:deploy`.
5. Add the sample data with `npm run db:seed`.
6. Start the app with `npm run dev` and open http://localhost:3000.

Log in with the password you chose:

| Email | Opens |
|---|---|
| `sana@tezkitchen.example` | The counter |
| `imran@tezkitchen.example` | The kitchen |
| `bilal@tezkitchen.example` | The manager pages |
| `zara@tezkitchen.example` | The head office page |

Use a separate browser window in private mode for each person, because one browser holds one login. To open the counter without internet, run the finished version: `npm run build`, then `npm start`.

### Instant updates (optional)

Without this, screens check for changes every few seconds. With a free [Supabase](https://supabase.com) project they update at once:

1. Use the Supabase database links in `.env`, and run `npm run db:deploy` again. It adds the rule for live channels.
2. Fill in `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY` from **Project Settings > API Keys**.
3. Make a signing key. This command adds it to `.env` and shows it once:

   ```sh
   node -e "const c=require('crypto'),k=JSON.stringify({...c.generateKeyPairSync('ec',{namedCurve:'P-256'}).privateKey.export({format:'jwk'}),kid:c.randomUUID()});require('fs').appendFileSync('.env','\nSUPABASE_SIGNING_KEY=\''+k+'\'\n');console.log(k)"
   ```

4. In **Project Settings > JWT Keys**, create a standby key by importing it, then rotate to it.

### The daily job on Vercel (optional)

Free Supabase projects are paused when nobody uses them. A job visits the database once a day. It needs a `CRON_SECRET` in the Vercel settings. If `RESET_DEMO` is `on` there as well, it also deletes all orders and restores the sample stock and menu each night.

## Run the tests

| Command | What it checks |
|---|---|
| `npm test` | Rules and the API, against a real PostgreSQL |
| `npm run build`, then `npm run test:browser` | The full flows in Google Chrome, including the network going off |

Both wipe and rebuild `tezkitchen_test`, and never touch `tezkitchen`. GitHub runs them on every pull request.

## More

- [Product requirements](PRD.md)
- [Decisions and why](brain/decisions.md)
- [Security](brain/security.md)

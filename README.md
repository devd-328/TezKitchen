# TezKitchen
TezKitchen is a web app for fast food restaurants with more than one branch. The cashier enters an order, the kitchen sees it straight away, and the stock goes down on its own.

**Status:** in progress. The counter, the kitchen screen and the manager pages work, also when the internet drops at the counter. It is not online yet. See the [build plan](brain/plan.md).

## Run it

You need Node.js 24 and PostgreSQL 17 with two empty databases, `tezkitchen` and `tezkitchen_test`.

1. Install the packages: `npm install`
2. Copy `.env.example` to `.env` and fill it in
3. Create the tables: `npm run db:deploy`
4. Add the sample data: `npm run db:seed`
5. Start the app: `npm run dev`, then open http://localhost:3000

Log in as `sana@tezkitchen.example` (cashier), `imran@tezkitchen.example` (kitchen) or `bilal@tezkitchen.example` (manager), with the password you put in `SEED_PASSWORD`.

Run the tests with `npm test`. The browser tests need Google Chrome and a finished build: `npm run build`, then `npm run test:browser`. Both wipe and rebuild `tezkitchen_test` only.

## More

- [Product requirements](PRD.md)
- [How the hard parts work](brain/how-it-works.md)
- [Decisions and why](brain/decisions.md)

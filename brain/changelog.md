# Changelog

What changed in the app, for someone using it. Work notes go in [updates.md](updates.md).

Group changes under Added, Changed, Fixed or Removed. Newest version first.

## Unreleased

### Added

- The landing page links to Dev's LinkedIn, for people who want a login.
- Links to the site show a picture of an order at the counter and in the kitchen when they are shared.
- The main address shows a landing page with the demo video and a small branch that visitors can run themselves. Before, people without a login only saw the login form.
- Log in with email and password. After 5 wrong tries, that email has to wait 15 minutes.
- The login page has a burger that puts itself together as you fill in the form.
- Each role opens its own screen. The kitchen and manager screens are still empty.
- A new device asks which counter it is and remembers the answer.
- The counter screen shows the branch's menu by category, with unavailable items greyed out.
- Tap items to build an order, change quantities and add a note for the kitchen in English or Urdu.
- Place an order with cash or card. It gets a number such as A-014, and stock goes down.
- Type the cash received to see the change. An order can't be placed while the cash is too little.
- Print a receipt after an order, with or without internet.
- If there isn't enough stock, the order is refused and the cashier sees which ingredient is short.
- If the internet drops, orders are saved on the device and sent by themselves later, never twice. A banner shows how many are waiting, and Open orders lists them.
- The counter page opens and refreshes without internet, with the last saved menu.
- Managers see the day's sales, order count, best sellers and offline orders with a wrong price, for today or any earlier day.
- Managers see how much of the day's sales was cash and how much was card.
- Head office staff compare the sales, payments, orders and low stock of all branches on one page. They can't change anything.
- A chart shows the day's sales by hour, from 12 pm to 3 am.
- Managers can turn a menu item off, and the counters stop selling it within 30 seconds.
- Managers have a stock page. They enter deliveries and waste, and see which ingredients are low.
- An order that is still waiting can be marked collected or cancelled. The kitchen never gets it, and a cancelled one doesn't change stock.
- New orders and menu changes appear on every screen at once. If the live connection drops, screens check every 5 seconds.
- The kitchen screen shows orders oldest first, with notes, waiting time and a Late warning. One tap starts an order, the next marks it ready.
- Open orders on the counter lets the cashier hand over a Ready order or cancel a New one, which puts its stock back.

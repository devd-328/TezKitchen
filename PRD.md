# TezKitchen PRD

Version 5 · Updated Jan 2, 2027 · Dev Das

## Overview

TezKitchen is a web app for fast food restaurants in Pakistan with more than one branch. The cashier enters an order, the kitchen sees it straight away, and the stock goes down on its own.

It solves three problems:

- Orders get lost or mixed up when they are called out or passed on paper.
- Branches run out of ingredients because nobody sees stock falling during the day.
- Work stops when the internet drops, because the counter can't save orders.

This is a portfolio project. It uses an invented restaurant and made-up data.

## Goals and scope

Version 1 is successful when all of these work in a live demo:

- An order shows on the kitchen screen within 2 seconds when the internet is working and the app is awake.
- Every saved order reduces the right ingredients by the right amount.
- 10 orders taken offline all sync later, with none lost and none saved twice.
- A manager can see today's sales and low stock without asking anyone.

**Not in version 1:** online card payments, a customer app, home delivery, supplier orders, staff attendance, tax reports, paid add-ons (such as extra cheese), deals where the customer can swap items, stock change history. Payment is only recorded, not processed.

**Version 1.1** makes the counter a complete point of sale: cash change (C9), a printed receipt (C10), and cash and card totals (M6). It needs no database change. Still left out: shifts and counting the cash drawer, refunds, discounts, and official tax invoices.

**Version 1.2** adds a head office page that compares all branches (H1 to H3). It is view only. Still left out: opening one branch's full day, changing stock or the menu from head office, date ranges, exports, and adding branches.

**Version 1.3** adds a landing page (P1), so someone without a login can see what the app does. Still left out: prices, a sign-up form and a contact form.

## Users and roles

Each user belongs to one branch and only sees that branch's data. Head office is the one exception: it belongs to no branch and sees a summary of all of them.

| Role | What they need | What they can do |
|---|---|---|
| Cashier | Take orders quickly without mistakes | Place orders, cancel new orders, mark orders collected |
| Kitchen staff | Know what to cook next | See live orders, mark them Preparing or Ready |
| Manager | Know how the branch is doing | See reports, edit stock, change item availability, do everything a cashier can |
| Head office | Know which branch needs attention | Compare all branches for a day. Can't change anything |

## Features

All features are needed for version 1, except M4, which can wait if time runs short. C9, C10 and M6 belong to version 1.1, H1 to H3 to version 1.2, and P1 to version 1.3.

### Landing page

| ID | Requirement | Done when |
|---|---|---|
| P1 | Show visitors what the app does | Without a login, the main address explains the app, plays the demo video and lets visitors run a pretend branch: place orders, cook them, watch the stock and switch the internet off. Nothing they do reaches the server. Someone who is logged in goes straight to their own screen |

### Login

| ID | Requirement | Done when |
|---|---|---|
| L1 | Users log in with email and password | A wrong password shows an error and gives no access |
| L2 | Each role opens its own screen | A cashier who opens the manager link is blocked, and the API refuses the request too |
| L3 | Choose the counter on a new device | The device remembers its counter code (such as A) and uses it in order numbers |

### Counter screen

| ID | Requirement | Done when |
|---|---|---|
| C1 | Show menu items by category | Items marked unavailable can't be added |
| C2 | Build an order | Cashier can add, remove and change quantity, and the total updates |
| C3 | Place the order | An order number appears and the cart clears |
| C4 | Cancel an order | Works only while the status is New, and the stock is added back |
| C5 | Take orders offline | A banner shows "Offline" and the number of orders waiting to sync |
| C6 | Add a note to an item | "No onions" is saved with that item, and one plain burger and one with a note stay as separate lines |
| C7 | Finish an offline order | Cashier can mark a waiting order Collected or Cancelled, and that status syncs with it |
| C8 | Sell simple deals | A deal is one menu item with one price, and selling it reduces the stock for everything in it |
| C9 | Work out the change | Cashier can type the cash received and sees the change. An amount below the total can't be placed. The field can stay empty |
| C10 | Print a receipt | After an order is placed, one button prints it with the branch, order number, time, cashier, items, total, payment and change. It works offline |

### Kitchen screen

| ID | Requirement | Done when |
|---|---|---|
| K1 | Show new orders live | The order appears without refreshing the page |
| K2 | Show oldest orders first | Each card shows order number, items, notes and waiting time. Notes stand out from the item name |
| K3 | Update the status | One tap moves an order from New to Preparing, then to Ready |
| K4 | Recover after a lost connection | Missed orders load when the screen reconnects |

### Stock

| ID | Requirement | Done when |
|---|---|---|
| S1 | Reduce stock on each order | 3 burgers using 1 bun each remove 3 buns |
| S2 | Warn about low stock | One alert shows when quantity falls to the low-stock level, not one for every order after that |
| S3 | Update stock by hand | Manager enters a change such as +20 or -3, and sales made at the same moment are not overwritten |

### Manager page

| ID | Requirement | Done when |
|---|---|---|
| M1 | Show today's sales | Total sales and order count match the saved orders, without cancelled ones |
| M2 | Show best sellers | Top 5 items by quantity for a chosen date |
| M3 | Change item availability | The counter screen updates for that branch |
| M4 | Show sales by hour | A simple bar chart shows the busy hours, in order from 12 pm to 3 am |
| M5 | Show flagged orders | Offline orders whose price didn't match the menu are listed |
| M6 | Split sales by payment | Cash and card sales for the chosen day add up to the total sales |

### Head office page

| ID | Requirement | Done when |
|---|---|---|
| H1 | Compare all branches | Sales, cash, card, orders and flagged orders of each branch match its own manager page for the same sales day |
| H2 | See low stock everywhere | Each branch lists what is low now, whichever day is chosen |
| H3 | Look only | Head office is refused at every address that belongs to one branch, and can't change anything |

## Order flow and rules

```text
Online:   New → Preparing → Ready → Collected
           └→ Cancelled

Offline:  Waiting in the browser → syncs as New, Collected or Cancelled
```

- An order can only be cancelled while it is New.
- A status changes only if the order is still in the expected status. If the cashier cancels and the kitchen taps Preparing at the same moment, the first one wins and the other person sees a message.
- An offline order that syncs as New goes to the kitchen. One that syncs as Collected or Cancelled does not.

### Stock rules

- The order and the stock change are saved in one database transaction. If one fails, both are undone.
- Stock is checked and reduced in the same database update, so two cashiers can't both sell the last bun.
- An online order is refused if there isn't enough stock, and the cashier sees which item is short.
- An offline order is always accepted when it syncs, because the customer has already paid. If stock goes below zero, the manager gets an alert.
- An offline order that syncs as Cancelled does not change stock.
- Notes do not change stock. "No onions" still uses onions in the stock count.
- A deal is a normal menu item whose recipe covers everything in it. A drink choice goes in the note.
- Stock is counted in whole grams, millilitres or pieces, never decimals.

### Price rules

- For online orders, the server works out the price. It ignores any price sent by the browser.
- An offline order keeps the price the customer was shown. If it differs from the current menu, the order is saved and flagged for the manager.

### Payment rules

- The cash received is only a help for the cashier. It is not saved with the order.
- After an online order, the change and the receipt use the server's prices, because those are what was saved.
- The receipt is not a tax invoice.

### Offline rules

- The browser gives each order a unique ID. If the same order is sent twice, the server returns the first one and saves nothing new.
- The counter saves every order in the browser before sending it. If the request fails or times out, it sends the order again later with the same ID.
- The app decides it is offline when requests to the API fail, not from the browser's online setting.
- A cancelled offline order is synced as Cancelled, never just deleted, because the server may already have received it. If the server's copy is already past New, the cancel is refused and the cashier is told.
- Order numbers are made at the counter with a counter code, such as A-014, so they also work offline. Each code is used by one device. Numbers restart each sales day.
- The unique ID identifies an order, not the order number. A repeated number never causes an order to be lost.
- If the login has expired, waiting orders stay in the browser until someone logs in. They are saved under the cashier who took them, after the server checks that the cashier belongs to that branch.
- An order is removed from the browser only after the server confirms it.
- The cashier must have logged in and loaded the menu before the internet drops.

**Known limit:** the kitchen screen can't show an offline order until it syncs. Until then, staff use the order summary on the counter screen, including the notes.

### Money and time rules

- Prices are whole Pakistani rupees, shown as "Rs 1,250".
- Times are stored in UTC and shown in Pakistan time (`Asia/Karachi`).
- Reports use `placedAt`, not the time the order synced.
- If a device clock is ahead and `placedAt` is in the future, the server uses the sync time.
- The restaurant is open from 12 pm (noon) to 3 am. The app does not block orders outside these hours.
- A sales day runs from 5 am to 5 am, so orders after midnight count with that night's sales.

## Quality requirements

- **Speed:** normal API requests finish in under 500 ms with sample data, once the app is awake.
- **Security:** passwords are hashed, all input is checked on the server, and the API and live connection check role and branch. Notes are limited to 100 characters and shown as plain text.
- **Ease of use:** a new cashier can place a 3-item order in under 30 seconds. Buttons are big enough for a tablet.
- **Testing:** automated tests cover order totals, stock changes, cancelling, duplicate orders, role access, two orders for the last item, and sales-day boundaries.

## Languages

| Language | Used for |
|---|---|
| TypeScript | All app code: screens, API, sample data and tests |
| SQL | The database. Prisma writes most of it; the stock update is written by hand so the check and the change happen together |
| HTML and CSS | Page structure and styling, inside the Next.js app |

The screens are in English. Order notes can be typed in English or Urdu.

## Technical design

| Part | Choice | Why |
|---|---|---|
| Frontend | Next.js (React) | One app holds the counter, kitchen and manager screens |
| Backend | Node.js with Express, on Vercel Functions | Keeps a separate API without a server to manage |
| Live updates | Supabase Realtime (Broadcast) | Supabase holds the connections, so Vercel's function time limit doesn't matter and no extra service is needed |
| Database | PostgreSQL (Supabase) with Prisma | Supports transactions, and has a dashboard for viewing the data. Vercel does not run the database itself |
| Offline storage | IndexedDB and a service worker | Keeps the app, menu and waiting orders in the browser |
| Hosting | Vercel | Frontend and backend. Render is not used |

### What Vercel hosting changes

- The kitchen screen reloads open orders every 30 seconds and whenever it reconnects, in case a live message is missed. The database is the truth; live messages only make it faster.
- Nothing important is kept in the server's memory, because the next request may reach a different instance.
- The live message is sent after the order is saved but before the API replies, because work after the reply may not finish. If sending it fails, the order still counts as placed.
- The API and database both run in Mumbai (Vercel `bom1`, Supabase `ap-south-1`), the closest region both offer. Vercel uses Washington, D.C. unless this is changed.

### How Supabase is used

- Supabase provides the PostgreSQL database and the live messages. Login and permissions stay in the Express API.
- The browser connects to Supabase only to receive live messages. All data goes through our API. Supabase's own Data API is turned off, so tables can't be read around the role and branch checks.
- Each branch has one private channel, `branch:<branchId>`. Public channels are turned off.
- To join, the browser asks our API for a token that lasts 1 hour and contains the user's branch. A database rule lets it join only that branch's channel. The browser gets a new token before the old one expires.
- Only the API can send messages. Browsers can only listen.
- A message says what changed, such as `order:new` and the order ID, and nothing else. The screen then loads the details through the API, which checks role and branch.
- The app connects through the transaction pooler (port 6543), which suits serverless functions. Database migrations use port 5432.
- Free projects pause after about a week of low activity. A Vercel cron job runs a few small queries once a day to keep the project active. This usually works but is not guaranteed, so watch for Supabase's warning email. A paused project can be restored from the dashboard for up to a year.

### Free plan limits (checked Dec 23, 2026)

| Service | Limit to watch |
|---|---|
| Vercel Hobby | 4 CPU-hours, 360 GB-hours of memory and 1 million function calls a month. Going over can pause the feature for up to 30 days |
| Supabase Free | 500 MB database, 5 GB data transfer a month, 2 active projects. Live updates: 200 connections at once and 2 million messages a month. Pauses after about a week of low activity |

Open kitchen screens call the API every 30 seconds, so close them after a demo. The screen also stops reloading while its tab is hidden, and reloads as soon as it is shown again.

## Data model

| Table | Main fields |
|---|---|
| Branch | id, name, city |
| Counter | id, branchId, code |
| User | id, name, email, passwordHash, role, branchId (empty only for head office) |
| MenuItem | id, name, category, price, position, contents |
| BranchMenuItem | branchId, menuItemId, isAvailable |
| Order | id, clientOrderId (unique), orderNumber, branchId, counterId, cashierId, status, paymentType, total, isOffline, priceFlagged, placedAt, syncedAt |
| OrderItem | id, orderId, menuItemId, quantity, unitPrice, note |
| Ingredient | id, name, unit |
| Recipe | menuItemId, ingredientId, quantityNeeded |
| BranchStock | branchId, ingredientId, quantity, lowStockLevel |

`unitPrice` is saved with each order item, so old bills stay correct when the menu price changes.

`position` is the order on the menu screen. `contents` is the short text on a deal, such as "Crispy Burger, Fries, Soft Drink".


## Main API routes

| Route | Use | Who |
|---|---|---|
| POST /auth/login | Log in | Everyone |
| GET /counters | List the branch's counters | Cashier, manager |
| GET /menu | Get the branch menu | Cashier, manager |
| PATCH /menu/:id/availability | Turn an item on or off | Manager |
| POST /orders | Place or sync an order | Cashier, manager |
| GET /orders | List orders by status, date or flag | All roles |
| PATCH /orders/:id/status | Move or cancel an order | All roles, within their allowed steps |
| GET /stock | See stock and alerts | Manager |
| PATCH /stock/:ingredientId | Add or remove stock | Manager |
| GET /reports/daily | Sales, best sellers and sales by hour | Manager |
| GET /reports/branches | Compare all branches for a day | Head office |
| GET /realtime/token | Get a token for the branch's live channel | All roles |

Live events are `order:new`, `order:updated` and `menu:updated`. The manager pages reload on each of them, so a low-stock alert needs no event of its own. Head office gets no live channel, because each one belongs to a branch. Its page reloads every 30 seconds.

## Four-week plan

| Week | Work | Finished when |
|---|---|---|
| 1 | Live-update test on Vercel, database, sample data, login, menu | A test message goes from one device to another on the live Vercel link, each role can log in, and the menu loads from the database |
| 2 | Ordering with notes and stock changes, live kitchen screen | An order moves from New to Collected on two devices, and stock is correct |
| 3 | Offline orders, stock page, manager page | 10 offline orders sync without duplicates |
| 4 | Testing, final deployment, README, demo video | The live link works and a 2-minute video shows the full flow |

Sample data: 2 branches in Pakistan, 2 counters per branch, 10 menu items (2 of them deals), one cashier, kitchen and manager login for each branch, and one head office login.

If week 3 runs late, drop M4 first. Keep offline orders, because they make the project stand out.

## Risks

| Risk | Plan |
|---|---|
| Supabase Realtime doesn't accept our own login tokens, or is too slow | Test it in week 1. If it fails, the kitchen screen asks for orders every 2 seconds instead |
| Offline sync takes longer than expected | Add the unique order ID in week 1, so only the browser part is left |
| Supabase pauses the database and the live link breaks | Daily cron job, and check the site before sending anyone the link |
| First visit is slow because the app is asleep | Open the site before a demo |
| Free limits run out | Close idle kitchen screens and check usage each week |
| Too many extra features | Finish everything in this document before adding anything new |

## Decided

- Hosting is on Vercel only, not Render.
- The language is TypeScript, and the screens are in English.
- Late offline orders can sync as Collected, so the kitchen doesn't cook them again.
- Each order item can have a note.
- Simple deals are in version 1, stored as normal menu items.
- The restaurant is in Pakistan and prices are in Pakistani rupees.
- Opening hours are 12 pm to 3 am, and the sales day runs from 5 am to 5 am.
- Supabase provides the database and live updates (Realtime). Socket.IO and Redis are not used.

## Still to decide

- [ ] Is payment only cash or card, or also mobile wallet (JazzCash, Easypaisa)?
- [ ] What is the start date? Starting on Dec 23, 2026 means finishing on Jan 20, 2027.
- [ ] Is the name TezKitchen free on GitHub and Google?

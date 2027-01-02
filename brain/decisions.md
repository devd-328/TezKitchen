# Decisions

Newest first. When a decision is reversed, mark the old one "Replaced" instead of deleting it.

| Date | Decision | Why | What we gave up |
|---|---|---|---|
| Jan 2, 2027 | Visitors run a pretend branch that lives in the page, instead of getting a guest login | They can try it at once, and can't leave a mess in the database or see another visitor's orders | It is a copy of the rules, not the real app. It shares the menu, recipes, cart rules and order numbers, but the stock check is its own |
| Jan 2, 2027 | The landing page is at the main address, not a separate one | The link people already have shows it | Staff who are logged out need one more tap to log in, unless they bookmark the login page |
| Dec 31, 2026 | Head office has no branch, instead of a pretend branch called "Head office" | A pretend branch would show up in reports, stock and counters | The branch of a user can now be empty, so the server and the database both check it |
| Dec 31, 2026 | The head office page reloads every 30 seconds and has no live messages | Each live channel is locked to one branch, and a summary doesn't need that rule loosened | A new order can take 30 seconds to appear there |
| Dec 29, 2026 | The browser prints the receipt, not a printer package | It works with any printer the device knows, and without internet | The cashier sees the browser's print window each time, and the cash drawer can't be opened |
| Dec 29, 2026 | The cash received is not saved | The total and the payment type are enough for the reports, and the database stays the same | A dispute about the change can't be looked up later |
| Dec 29, 2026 | A receipt can be printed only until the next order starts | It covers the normal case without a new screen | No reprint later. That would be a button in Open orders |
| Dec 29, 2026 | The demo password is not shown on the site. Dev sends it to people | Only invited people can change the data, so the nightly reset is less urgent | A recruiter who finds the link alone can watch the video but not log in |
| Dec 29, 2026 | The demo video has captions and no voice | It is understood without sound, which is how most people see it on GitHub and LinkedIn | It doesn't show Dev explaining the project. A version with Dev's own voice would be stronger for interviews |
| Dec 28, 2026 | The daily job uses Vercel's Schedules | Vercel now calls cron jobs deprecated. Schedules keeps a history of every run and can be started by hand | It is still in beta |
| Dec 28, 2026 | Supabase's root certificate is kept as text in the code | It is public, and this way it can't be missing from a deployment. A test warns a year before it runs out in 2031 | It must be replaced by hand when Supabase changes it |
| Dec 26, 2026 | The nightly reset does not add sample orders | Dev wants the demo to start empty | The sales page shows Rs 0 until someone places an order |
| Dec 26, 2026 | The nightly job can reset the demo, but only if `RESET_DEMO` is exactly `on` | Visitors may leave a mess, and Dev may want to keep real data later. Off is the safe default | Until it is switched on, someone has to clean up by hand |
| Dec 26, 2026 | The reset refuses to run if any staff email is not a sample one | A real account means real data, whatever the switch says | Nothing important |
| Dec 26, 2026 | Vercel's cron jobs, not its newer Schedules | Schedules is still in beta | Replaced on Dec 28 |
| Dec 26, 2026 | The app runs in Dublin, and the database stays in Ireland | An order needs about 11 trips to the database and one to the user. The many short ones matter most | People in Pakistan are further from the app than with Mumbai |
| Dec 26, 2026 | About 100 lines of our own for live messages, not Supabase's library | The browser's WebSocket does the work, and we need only "something changed, load again" | We must handle lost connections ourselves. If that goes wrong, screens still check by themselves |
| Dec 26, 2026 | The message is sent before the API replies, and may take 2 seconds at most | On Vercel, work after the reply may never finish | If Supabase hangs, placing an order takes 2 seconds longer |
| Dec 26, 2026 | No separate message for low stock | The manager pages load again on every order, so the alert appears with it | A few more requests while a manager page is open |
| Dec 26, 2026 | Playwright for browser tests, using the Chrome that is already installed | It can cut the network and open one browser per person, which the main flows need. Nothing extra to download | One more package. Only Chrome is tested, not Safari |
| Dec 26, 2026 | Only two browser tests, for the two full flows | They are slow. The rules themselves are covered by the much faster API tests | A mistake on a smaller screen part may be missed |
| Dec 25, 2026 | The day's total and its hours come from the same list of orders | The bars can never disagree with the total | All orders of that day are read. That is fine for hundreds, not for a whole chain |
| Dec 25, 2026 | A flagged order is listed on the day it was taken and the day it arrived | An order from late last night can arrive after the manager has looked at that day | The same order can appear on two days |
| Dec 25, 2026 | One date control changes the whole Today page, not only best sellers | The PRD asks for it only there, but one date that means the same everywhere is easier to understand | Nothing important |
| Dec 25, 2026 | A low-stock alert is worked out from the stock, not saved as an event | It can't appear twice, can't be missed, and disappears by itself after a delivery | There is no history of past alerts |
| Dec 25, 2026 | A stock change is sent as +20, never as the new total | A total typed by the manager would erase sales made in the meantime | Sending the same change twice adds it twice, so after a lost reply the page asks the manager to check first |
| Dec 25, 2026 | A hand-written service worker of about 40 lines, without a package | It handles one page. Reading it is quicker than learning a library | More work if other pages must open offline later |
| Dec 25, 2026 | The page saves itself, and the service worker only reads | The worker can't save a manager page by mistake. The page and its files also always come from the same version | The counter page is loaded twice each time it opens |
| Dec 25, 2026 | The saved page is used after waiting 5 seconds for the server | A cashier can't wait for a connection that hangs | On a very slow connection the page may be slightly old |
| Dec 25, 2026 | Truck-art scallops and flower replaced by a thin line and a plain circle | Dev wants a more professional, minimal look | Some local character. The drawn food, paper ticket and Urdu name stay |
| Dec 25, 2026 | An offline order marked Collected closes the server's copy even if the kitchen hasn't finished it | The customer already has the food, so cooking it again would be waste | The order skips the usual steps. Only an order that was already cancelled can't be closed this way |
| Dec 25, 2026 | An order the server never saved can't be deleted from the counter screen | The PRD says an order leaves the browser only after the server confirms it, and a delete button could hide a sale | A rare refused order stays on screen (I-16) |
| Dec 25, 2026 | An order without an answer becomes a waiting order, and the counter moves on | The next customer doesn't wait for the internet. The same ID makes resending safe | An order whose refusal got lost is accepted as an offline order, even if stock is short |
| Dec 25, 2026 | Only a 400 or 409 answer counts as a refusal. Anything else means "try again later" | With any other answer we can't be sure what happened, so deleting the order could lose it | An order that always causes a server error is retried until someone looks |
| Dec 25, 2026 | An order leaves the browser only if the answer contains its own ID | A Wi-Fi login page can answer "OK" in place of our server | Nothing important |
| Dec 25, 2026 | One sender at a time across all tabs, using the browser's Web Locks | A second tab could resend an order still being placed, and skip its stock check | A second tab may wait a few seconds |
| Dec 25, 2026 | Finish the features first and settle the database region later | Speed from this computer doesn't stop the work | Moving later means copying or recreating the data |
| Dec 25, 2026 | The old status is part of the update that sets the new one | If Cancel and Start preparing arrive together, the database lets only one through | The other person sees a message and must look again |
| Dec 25, 2026 | Asking for a status the order already has counts as success | A double tap or a lost reply is not a mistake | Two people doing the same step both see it work |
| Dec 25, 2026 | Screens reload every 5 seconds until live messages work | It needs nothing from Vercel or Supabase, and also covers a lost connection | More requests, and up to 5 seconds of delay |
| Dec 23, 2026 | Row level security on every table, with no policies | Supabase's Data API was on by default and could reach the staff table. This keeps it shut even if that switch is on | Every new table needs one extra line. A test checks it |
| Dec 23, 2026 | Stock rows are locked in a fixed order before they are reduced | Two orders can't each hold an ingredient the other needs | One extra query per order |
| Dec 23, 2026 | An order without an answer is locked and sent again with the same ID | It may already be saved. Editing it and sending a new one could charge the customer twice | Replaced on Dec 25 by waiting orders |
| Dec 23, 2026 | The sales day is the UTC date | Pakistan is 5 hours ahead all year, so 5 am there is midnight UTC | It would need changing for a country with clock changes |
| Dec 23, 2026 | Express runs inside the Next.js project, behind one `/api` route | One address and one deployment, so there is no CORS and the login cookie just works | Scaling or deploying the API separately |
| Dec 23, 2026 | Role and branch are read from the database on every request, not from the cookie | Removing someone or changing their role works straight away | One small extra query per request |
| Dec 23, 2026 | Login tries are counted before the password is checked | Guesses sent at the same moment can't slip past the limit | Someone could lock a cashier out on purpose for 15 minutes |
| Dec 23, 2026 | Tests use a real PostgreSQL, rebuilt from the migrations each run | Locks and unique rules only behave correctly in the real database | Tests take about 15 seconds instead of 1 |
| Dec 23, 2026 | Payment is cash or card for now | It matches the mockup. Mobile wallet is still open in the PRD and can be added with a small migration | Nothing important |
| Dec 23, 2026 | Supabase Realtime for live updates | No extra service, and Vercel's 5-minute connection limit doesn't apply | Showing Socket.IO skills. We must sign our own channel tokens |
| Dec 23, 2026 | Live messages carry only an event name and an ID | The API stays the only way to read data, so role checks can't be skipped | One extra API request for each message |
| Dec 23, 2026 | Supabase for the database | Dev's choice. Easy dashboard, Mumbai region, and live updates in the same service | Neon, which wakes up by itself. Supabase pauses quiet free projects, so a daily cron job is needed |
| Dec 23, 2026 | Supabase Data API turned off | Every request must pass our role and branch checks | Reading tables straight from the browser |
| Dec 23, 2026 | Open 12 pm to 3 am, sales day 5 am to 5 am | One night's sales stay in one report | The simpler midnight cutoff |
| Dec 23, 2026 | A deal is a normal menu item | Needs no new tables, and stock still works | Swapping items inside a deal |
| Dec 23, 2026 | Stock in whole grams, millilitres or pieces | Decimals can cause rounding errors that build up | Nothing important |
| Dec 23, 2026 | Notes on order items | Real orders need them ("no onions") | Paid add-ons, left out of version 1 |
| Dec 23, 2026 | Late offline orders can sync as Collected | Stops the kitchen cooking the same food twice | Nothing important |
| Dec 23, 2026 | Stock is built together with ordering in week 2 | They share one transaction, so the order code is written once | A lighter week 2 |
| Dec 23, 2026 | TypeScript | Catches mistakes between the screens and API, and helps with job applications | A little setup time |
| Dec 23, 2026 | Vercel only, not Render | Avoids Render's free-plan time limits | A server that stays running, so live updates need extra work |

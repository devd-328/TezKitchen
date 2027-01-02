# Updates

A short note for each work session: what was done, what was learned and what is next. Newest first. Changes to the app itself go in [changelog.md](changelog.md).

## Jan 2, 2027: landing page, step 31

**Done**
- A landing page at the main address. The receipt of one order is at the top. Below it visitors cook that order, take new ones and switch the internet off. Then come the hard cases and the demo video
- 185 automated tests and 6 browser tests pass
- It is live, and was tried there in Chrome at laptop and phone size

**Learned**
- A visitor without a login cookie never reaches the database, so the page opens even when the database is asleep

**Not done**
- No way to ask for a login yet. Dev has to choose the address
- No preview picture for shared links
- Not checked in Safari or on a real phone

## Dec 31, 2026: version 1.2, steps 28 to 30

**Done**
- A head office role, a report that compares all branches, and its page
- It is live: the migrations ran, and Dev logged in as head office on the live site
- 185 automated tests and 4 browser tests pass
- The first nightly reset ran on the live site at 6 am. The three old orders are gone

**Learned**
- Prisma leaves out a filter whose value is undefined. For a user without a branch, a branch filter could then return every branch. The check sits in one place, so a new address can't forget it
- PostgreSQL can't use a new role in the same transaction that adds it, so the rule about it has its own migration

**Not done**
- Only tried with two branches, not with 150

## Dec 30, 2026: ready to share

**Done**
- A new 102-second demo video and new counter and manager pictures. They show the change, the receipt, and cash and card totals. The kitchen picture stayed, because that screen did not change
- The GitHub page has topics, so people can find the project
- The nightly reset is switched on in the Vercel settings, so every visitor finds a clean demo

**Learned**
- The receipt in the video is the app's own print layout, captured in Chrome and placed over the counter. It is not a photo of paper

**Not done**
- The first nightly reset has not run yet. Check on Dec 31 after 6 am that the old orders are gone
- The four checks in [tests.md](tests.md) still need a person

## Dec 29, 2026: version 1.1, steps 24 to 26

**Done**
- Cash received and change, a printed receipt, and cash and card totals. The database did not change
- 179 automated tests and 3 browser tests pass

**Learned**
- The server works out online prices, so the change must follow the total it saved, not the one on the screen. The receipt does the same
- A receipt placed next to the app in the page can be printed alone with a few lines of CSS

**Not done**
- The receipt is not tested on a real receipt printer
- The demo video and the pictures in the README still show version 1

**Next**
- Shifts and counting the cash drawer would be the next step for the point of sale

## Dec 29, 2026: step 23, the last one

**Done**
- An 84-second demo video, recorded from the finished build on the test database. The live message in it is passed on by a small local stand-in for Supabase. On the live site it takes under 1 second as well (Dec 26)
- All 23 steps of the plan are done

**Not done**
- Safari and a real tablet are still not checked. Safari's engine doesn't start on Dev's computer
- Three checks need a person: real Wi-Fi turned off, someone new placing an order in 30 seconds, and reading the kitchen screen from 2 metres

**Next**
- Before sharing the link: decide how visitors get the password, and switch on the nightly reset

## Dec 28, 2026: step 22 finished

**Done**
- The app checks Supabase's certificate. The live site and this computer have different login keys
- 177 automated tests and 3 browser tests pass

**Learned**
- A setting changed in Vercel does nothing until the next deployment. A check in between gave a wrong "all fine": the key was refused only because the live site still had the older one. Checking again after the deployment showed it

- The daily job moved from Vercel's cron jobs, which are deprecated, to Schedules

- Dev started the job from Vercel's Schedules page, and it answered 200

**Next**
- Step 23: the demo video

## Dec 26, 2026: step 7 finished

**Done**
- Dev added the signing key, the settings and the daily job's secret, and turned off the Data API and public channels
- Checked against the real Supabase: only the own branch can be heard. On the live site an order reached a phone in under 1 second
- The daily job answered on the live site and deleted nothing

- First part of step 22: tests for every address, role and branch, and for nasty input. They found one bug, which is fixed

**Learned**
- A list of routes in a test goes out of date. Reading them from Express doesn't
- The live site accepted a login signed on this computer, because both have the same key. Only trying it showed that

**Next**
- The rest of step 22

## Dec 26, 2026: step 21, the daily job

**Done**
- A job that runs once a day at about 6 am in Pakistan. It keeps Supabase awake, and resets the demo if that is switched on
- Weakening the switch and the staff check on purpose made the tests fail

**Not done**
- It has not run on Vercel yet. It needs `CRON_SECRET` in the settings

**Next**
- Dev adds the settings for steps 7 and 21. Then both can be checked on the live site

## Dec 26, 2026: step 7, live messages

**Done**
- The site is live at tez-kitchen.vercel.app, runs in Dublin and uses the Supabase database
- Live messages: signing tokens, sending after each change, and listening on every screen. The database rule is on Supabase
- 145 automated tests and 3 browser tests pass

**Learned**
- Settings that start with `NEXT_PUBLIC_` are copied into the app while it is built. The tests would then have used the real Supabase, so the names were changed
- Supabase accepts a signing key made by us, which was the biggest unknown of the project

**Not done**
- The signing key is not in Supabase and Vercel yet, so the live site still checks every 5 seconds

**Next**
- Dev adds the key. Then test with two devices, and close step 7

## Dec 26, 2026: step 20 and the README

**Done**
- Two browser tests cover the full flows, and run on every pull request
- Breaking the kitchen refresh and the saved page on purpose made them fail
- Rewrote the README with screenshots, a diagram and setup steps, and followed those steps in a fresh copy. Everything worked

**Learned**
- The first page after starting the server took 13 seconds on this computer, and about 2 after that. The tests now wait until a real page answers

**Not done**
- Safari and a real tablet are still not checked

**Next**
- Everything left waits for the Vercel account: steps 7, 21 and 22, and the video of step 23

## Dec 25, 2026: steps 16 to 19

**Done**
- The manager's three pages: Today (sales, chart, best sellers, flagged orders), Stock and Menu. Weeks 1 to 3 are built, except the live-update test
- 137 automated tests pass. Every page was checked in the finished build with a headless browser, on the test database

**Learned**
- A test for the sales chart was 5 hours off on this computer. The local database ran on Pakistan time, and Prisma expects UTC. Supabase was fine
- Showing "Saved" at the top of a long table is useless for the rows below. The message belongs in the row

**Not done**
- Nothing is instant yet: stock and sales refresh every 30 seconds, the kitchen every 5. Live messages need step 7
- Not checked on a real tablet

**Next**
- Step 20: browser tests. Steps 7, 21 and 22 wait for the Vercel account

## Dec 25, 2026: step 15

**Done**
- The counter page and the last menu open with no internet
- 105 automated tests pass. The finished build was also checked in a headless browser with the server switched off: open, refresh, take an order, and sync it when the server came back
- Logging out removes the saved page

**Learned**
- A service worker only sees files loaded after it starts, so on a first visit it would miss the ones already loaded. Letting the page save itself avoids that

**Not done**
- Not checked on a real tablet or in Safari

**Next**
- Step 16: stock page and low-stock alerts

## Dec 25, 2026: plainer headers and the login page

**Done**
- Drew a burger for the login page that builds itself as the form is filled in. Checked in a browser at 1920, 1280, 1024 and 390 px wide. Saved logins filled in by the browser were not checked
- Replaced the truck-art border under every header and the flower on the login page. The mockup still shows the old look
- Checked the counter and the counter choice in a browser at 1280 and 390 px. The kitchen and manager pages use the same header and were not opened

**Learned**
- A "1 Issue" badge on the login page came from a browser extension that changes the email box, not from our code
- The burger needs no JavaScript. The stylesheet asks whether the fields are valid (`:has(input:invalid)`)

## Dec 25, 2026: step 14

**Done**
- A waiting order can be marked Collected or Cancelled, and that syncs with it
- 100 automated tests pass. Two mistakes made on purpose were both caught
- Checked in a browser with the connection cut: collected, cancelled, left as New, and a cancel refused because the kitchen had started. The samples were removed and stock was the same as before

**Learned**
- The first version said a refused cancel "could not be saved", which was wrong: the order was saved, only the cancel was refused. The browser check showed it, the tests didn't

**Not done**
- Real Wi-Fi was not turned off

**Next**
- Step 15: open the counter with no internet

## Dec 25, 2026: step 13

**Done**
- Orders are saved in the browser before they are sent, and sync by themselves
- 90 automated tests pass. Breaking the sync and the price flag on purpose made 5 of them fail
- Checked in a browser on the Supabase database: 10 orders with the connection cut, a lost reply and then a refresh, a Wi-Fi login page answering for the server, an expired login, and two tabs. Each order was saved once. The samples were removed and stock was the same as before

**Learned**
- A successful answer is not proof on its own. The browser checks that it contains the order's own ID
- Two tabs share the same waiting orders, so only one may send at a time
- 10 waiting orders took about 22 seconds to send, because each needs about 2 seconds to reach Ireland

**Not done**
- Real Wi-Fi was not turned off. The connection was cut inside the page
- The page itself can't be opened without internet yet. That is step 15

**Next**
- Step 14: mark a waiting order Collected or Cancelled

## Dec 25, 2026: steps 10, 11 and 12

**Done**
- Order status steps and cancelling, open orders on the counter, and the kitchen screen
- 70 automated tests pass. Removing the race check on purpose made 3 of them fail
- Checked in a browser: an order from another session reached the kitchen without refreshing, went to Ready, and was collected. A cancelled order put its stock back

**Learned**
- Mumbai answers in about 60 ms from here and Ireland in about 153 ms. Placing an order makes about 11 trips, which is why it feels slow
- A slow older reload could bring back an old status, so only the newest answer is used

**Not done**
- Instant messages to the kitchen, which need step 7. Orders can take 5 seconds to appear, and the target is 2
- Not checked on a real tablet or TV

**Next**
- Step 13: save orders in the browser first, then sync them

## Dec 23, 2026: Supabase, steps 8 and 9

**Done**
- Created the tables and sample data on Supabase, and locked the tables against direct access
- Built steps 8 and 9: building an order, and placing it with stock in one transaction
- 59 automated tests pass. Two were checked by breaking the code on purpose, and both failed as they should

**Learned**
- Supabase's Data API is on by default. Without row level security, the public key could have read the staff table
- A `?` in a database password breaks the link. It has to be written as `%3F`
- The dev server keeps its old database connection when `.env` changes. Restart it, or it quietly uses the old database

**Not done**
- The Supabase project is in Ireland, not Mumbai, so orders take 1.7 seconds from here. See I-12
- The Data API is still switched on in the dashboard

**Next**
- Settle the region, then step 10: order status and cancelling

## Dec 23, 2026: week 1 build

**Done**
- Wrote [plan.md](plan.md) and opened one GitHub issue for each of its 23 steps
- Built steps 1 to 6: project setup, database, sample data, login, role screens and the menu
- 26 automated tests pass on a real PostgreSQL

**Learned**
- Counting a login try after checking the password lets guesses sent at the same moment through. It has to be counted first
- Next.js reloads server files on every edit, so the database client is kept in one shared place

**Not done**
- Step 7, the live-update test, needs the Vercel and Supabase accounts. It is still the biggest unknown
- The kitchen and manager screens only have a header

**Next**
- Step 8: build an order

## Dec 23, 2026: planning

**Done**
- Updated the PRD with hosting, database, languages, opening hours, notes and deals
- Chose Supabase Realtime for live updates
- Researched how large fast food chains use technology
- Created the brain folder, including the test plan and security file
- Made a clickable mockup of the main screens, linked in [design.md](design.md)
- Redesigned the mockup around paper tickets and truck art, and checked it from phone to TV size

**Learned**
- Vercel functions stop after a time limit, which makes Socket.IO harder to run there
- Supabase pauses quiet free projects, and its Data API must be turned off

**Next**
- Review the mockup, then create the accounts and start week 1

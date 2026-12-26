# Issues

Risks, untested ideas and things blocking us. Broken features go in [bugs.md](bugs.md). Product choices still open are in the [PRD](../PRD.md#still-to-decide).

## Open

| ID | Issue | Why it matters | Next step |
|---|---|---|---|
| I-2 | Supabase may still pause the project despite the daily job | The portfolio link would break | Watch for the warning email, and test the link before sharing it |
| I-4 | Clearing browser data deletes orders that haven't synced | Those orders are lost | Warn before logging out with waiting orders. Clearing data by hand can't be prevented |
| I-8 | If demo logins are public, any visitor can change the data or type rude notes | The next visitor, maybe a recruiter, sees a mess until the next morning | The nightly reset is built. Switch it on before sharing the link |
| I-21 | After a reset the manager's sales page is empty until someone places an order | A visitor sees Rs 0 and no chart | Decide in step 22 whether the reset should add some sample orders |
| I-9 | Nothing stops two devices from choosing the same counter. The mockup shows "In use on another device" | Two orders could get the same number that day | Decide before the final deployment. No order is lost, because the unique ID tells them apart |
| I-10 | `npm audit` shows 4 high warnings, all from a MySQL driver inside Prisma's command line tool | The app uses PostgreSQL and never loads that driver, but the security checklist asks for a clean audit | Checked in step 22: the code is not in the deployed app. Update when Prisma's database client reaches version 8 like its command line tool |
| I-22 | The live site and Dev's computer use the same login key | Someone with the computer's `.env` could make a valid login for the live site | Dev puts a new `SESSION_SECRET` in Vercel |
| I-13 | The connection to Supabase is encrypted, but the app does not check the server's certificate | Someone able to intercept the connection could pretend to be the database | Add Supabase's certificate before the final deployment |
| I-15 | Tests need a local PostgreSQL. Docker needs more memory than this computer has free, so a temporary one is used | It can disappear after a restart, and then tests can't run on this computer. They still run on GitHub | Install PostgreSQL 17 on this computer |
| I-16 | An order the server refuses for good stays on the counter screen, with no way to remove it | It should only happen if the counter or cashier was moved to another branch, but the banner would never go away | Leave it until it really happens. Then give the manager a way to close it |
| I-18 | A flagged order shows the menu price now, not the price when the order arrived | After another price change the difference shown is not the original one | Save the menu total with the order if managers need the exact difference |
| I-19 | The database must run on UTC. On a computer set to Pakistan time, PostgreSQL would save order times 5 hours off | Orders could land on the wrong sales day | Supabase runs on UTC (checked on Dec 25), and the tests set it. Set it too if a local database is ever used for development |
| I-20 | Tests, a local app and the live site could mix up live messages, because they may use the same Supabase project | A pretend order could appear on a real screen for a moment | Tests use a pretend address. A local app shares the live database on purpose for now |

## Closed

| ID | Issue | Result |
|---|---|---|
| I-1 | Supabase Realtime was untested with our own login tokens | It works. Dev saw an order on a phone in under 1 second on the live site |
| I-12 | The database is in Ireland, not Mumbai, which made orders slow from Pakistan | The app now runs in Dublin next to it. A login check on the live site takes about 0.5 seconds |
| I-6 | Vercel and Supabase accounts were not created | Both exist. The site is live at tez-kitchen.vercel.app |
| I-17 | If the internet dropped while the page was open, no message showed until the first order | The counter now asks for the menu every 30 seconds, and shows a message when that fails |
| I-5 | Opening the counter screen with no internet was untested in Next.js | It works. Checked with the server switched off |
| I-14 | An order that was sent but not answered was lost if the page was refreshed | Every order is saved in the browser before it is sent |
| I-7 | Limiting failed logins can't rely on server memory | Tries are counted in the database, in one statement. A test sends 8 at once and only 5 get through |
| I-3 | Order numbers could restart if browser data is cleared | The server sends the last number of each counter for that sales day, and the browser carries on from it |
| I-11 | The database for development runs outside the project | Development uses Supabase. Tests are now I-15 |

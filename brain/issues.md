# Issues

Risks, untested ideas and things blocking us. Broken features go in [bugs.md](bugs.md). Product choices still open are in the [PRD](../PRD.md#still-to-decide).

## Open

| ID | Issue | Why it matters | Next step |
|---|---|---|---|
| I-1 | Supabase Realtime is untested with our own login tokens | Live kitchen updates depend on it | Test in week 1. Backup: check for orders every 2 seconds |
| I-2 | Supabase may still pause the project despite the daily job | The portfolio link would break | Watch for the warning email, and test the link before sharing it |
| I-3 | If browser data is cleared, order numbers restart and may repeat that day | Two orders could both be called A-014. No order is lost, but staff could mix them up | At login, continue from the last number the server has. Decide in week 2 |
| I-4 | Clearing browser data deletes orders that haven't synced | Those orders are lost | Warn before logging out with waiting orders. Clearing data by hand can't be prevented |
| I-5 | Opening the counter screen with no internet is untested in Next.js | The cashier must be able to refresh the page while offline | Test early in week 3 |
| I-6 | Vercel and Supabase accounts are not created | Blocks the live-update test | Dev creates them |
| I-7 | Limiting failed logins can't rely on server memory, because Vercel functions don't share it | Someone could keep guessing passwords | Count failed logins in the database. Build it with login in week 1 |
| I-8 | If demo logins are public, any visitor can change the data or type rude notes | The next visitor, maybe a recruiter, sees a mess | Decide before going live. Suggested: the daily job also resets the sample data |

## Closed

| ID | Issue | Result |
|---|---|---|

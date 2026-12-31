# Security

What we protect and how. A control below is only a plan until it is ticked.

## What we protect

- **Staff accounts:** passwords and sessions
- **Orders, sales and stock:** nobody should change them or see another branch's
- **Secret keys:** the database link and Supabase keys

We don't store customer names, phone numbers or card details, so they can't leak.

## Attacks and answers

| What someone might try | How we stop it |
|---|---|
| Change a price in the browser | The server works out online prices. Offline prices are checked and flagged |
| Pretend to be offline to skip the stock and price checks | We can't fully stop this. The order is marked offline and linked to the cashier, and price differences are flagged |
| Send an offline order under a colleague's name | We can't fully stop this either. Whoever is logged in sends the waiting orders of everyone, so the server only checks that the named cashier belongs to the branch |
| Ask for another branch's data | The branch comes from the login, never from the request |
| Get every branch's data through a user without a branch | Prisma skips a filter without a value, so `currentUser` refuses anyone without a branch. Only one view-only address reads across branches, and only for head office |
| Open the manager page as a cashier | The API checks the role on every route |
| Read tables through Supabase directly | Every table has row level security with no policies, so the public key reads nothing. The Data API should be turned off as well |
| Listen to another branch's live messages | Private channels, a 1-hour token and a database rule. Messages contain only an event name and an ID |
| Put code in an order note | Notes are limited to 100 characters and always shown as plain text |
| Send harmful database commands | Prisma and parameters only. Never build SQL by joining text |
| Steal the login from the page | The session cookie can't be read by page scripts and is only sent over HTTPS |
| Trick a logged-in user's browser into sending a request | `SameSite` cookie, and the API refuses requests from other sites |
| Read the counter page saved on a shared tablet | It holds only the cashier's name, ID and branch, and logging out removes it. If nobody logs out, it stays, so that orders can still be taken |
| Call the daily job to delete the orders | It needs a secret that only Vercel sends, a switch that is off by default, and no real staff accounts |
| Pretend to be the database, to catch its password | The app checks Supabase's certificate before it sends the password |
| Guess passwords | 5 tries per email, then a 15-minute wait. Counted in the database |

## Checklist

### Login

- [x] Passwords hashed with a slow method made for passwords (`scrypt`, built into Node.js)
- [x] The same error for a wrong email and a wrong password
- [x] Session cookie set to `HttpOnly`, `Secure` and `SameSite=Lax`
- [x] Sessions end after 12 hours (starting value)
- [x] Failed logins are limited

### API

- [x] Every route checks login, role and branch. A test reads the addresses out of Express, so a new one can't be forgotten
- [x] All input is checked for type, length and range. A test sends 23 kinds of nasty input to every field
- [x] Error messages don't show database details
- [x] The daily job's route needs a secret. Without one in the settings it is closed

### Supabase

- [x] Data API turned off (Dec 26, checked from outside)
- [x] Public Realtime channels turned off (Dec 26, checked from outside)
- [x] The database rule allows listening only, and only to the user's own branch
- [x] The secret key is used only on the server. None of our secrets is in the browser's files (checked on Dec 26)

### Before going live

- [x] `.env` is not in Git, and never was. No secret value is anywhere in the history (checked on Dec 26)
- [x] Live keys are different from the ones used while building. The live site refuses a login made with this computer's key (checked on Dec 28). The Supabase keys are shared on purpose, because there is one project
- [x] `npm audit` shows no serious problems in the live app. Its 4 warnings are about Prisma's command line tool, and none of that code is in the deployed files (checked on Dec 26). See I-10
- [x] Manager pages and reports aren't saved in the offline cache. A test checks the list of pages the service worker must not touch

## Secrets

| Secret | Where it lives | Can the browser see it? |
|---|---|---|
| Database link | `.env` and Vercel settings | Never |
| Supabase secret key | `.env` and Vercel settings | Never |
| Key that signs live-update tokens | `.env` and Vercel settings | Never |
| Session signing key | `.env` and Vercel settings | Never |
| Daily job's secret | Vercel settings | Never |
| Supabase URL and publishable key | `.env` and Vercel settings | Yes, they are made to be public |

The browser gets the Supabase URL and publishable key from our API after login, together with its token.

In Next.js, any setting whose name starts with `NEXT_PUBLIC_` is sent to the browser. Never use that prefix for a secret.

**If a secret leaks:** replace it in Supabase or Vercel straight away. Deleting it from Git is not enough, because the old version stays in the history.

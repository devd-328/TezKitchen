# Security

What we protect and how. Nothing is built yet, so every control below is a plan until it is ticked.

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
| Ask for another branch's data | The branch comes from the login, never from the request |
| Open the manager page as a cashier | The API checks the role on every route |
| Read tables through Supabase directly | The Data API is off. Only our API has the database link |
| Listen to another branch's live messages | Private channels, a 1-hour token and a database rule. Messages contain only an event name and an ID |
| Put code in an order note | Notes are limited to 100 characters and always shown as plain text |
| Send harmful database commands | Prisma and parameters only. Never build SQL by joining text |
| Steal the login from the page | The session cookie can't be read by page scripts and is only sent over HTTPS |
| Trick a logged-in user's browser into sending a request | `SameSite` cookie, and the API refuses requests from other sites |
| Guess passwords | Limit failed logins. See I-7 in [issues.md](issues.md) |

## Checklist

### Login

- [ ] Passwords hashed with a slow method made for passwords (`scrypt`, built into Node.js)
- [ ] The same error for a wrong email and a wrong password
- [ ] Session cookie set to `HttpOnly`, `Secure` and `SameSite=Lax`
- [ ] Sessions end after 12 hours (starting value)
- [ ] Failed logins are limited

### API

- [ ] Every route checks login, role and branch
- [ ] All input is checked for type, length and range
- [ ] Error messages don't show database details
- [ ] The daily job's route needs a secret

### Supabase

- [ ] Data API turned off
- [ ] Public Realtime channels turned off
- [ ] The database rule allows listening only, and only to the user's own branch
- [ ] The secret key is used only on the server

### Before going live

- [ ] `.env` is not in Git, and never was
- [ ] Live keys are different from the ones used while building
- [ ] `npm audit` shows no serious problems
- [ ] Manager pages and reports aren't saved in the offline cache

## Secrets

| Secret | Where it lives | Can the browser see it? |
|---|---|---|
| Database link | `.env` and Vercel settings | Never |
| Supabase secret key | `.env` and Vercel settings | Never |
| Key that signs live-update tokens | `.env` and Vercel settings | Never |
| Session signing key | `.env` and Vercel settings | Never |
| Supabase URL and publishable key | `.env` and Vercel settings | Yes, they are made to be public |

In Next.js, any setting whose name starts with `NEXT_PUBLIC_` is sent to the browser. Never use that prefix for a secret.

**If a secret leaks:** replace it in Supabase or Vercel straight away. Deleting it from Git is not enough, because the old version stays in the history.

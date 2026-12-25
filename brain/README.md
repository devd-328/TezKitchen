# TezKitchen brain

Start here. This folder keeps what you need to remember between work sessions.

## Status

**Updated:** Dec 26, 2026
**Stage:** weeks 1 to 3 are built, ahead of the dates, except the live-update test. An order goes from the counter to the kitchen and back to Collected, and stock follows it. Managers see sales, stock and the menu. Without internet the counter still opens, takes orders and syncs them later. The app runs on a local machine with the database on Supabase. It is live at tez-kitchen.vercel.app, in Dublin.
**Next:** finish step 7 in [plan.md](plan.md): the signing key has to be added to Supabase and Vercel. Step 21 needs `CRON_SECRET` in Vercel. Then step 22.

## Files

| File | What it holds | Update it when |
|---|---|---|
| [../PRD.md](../PRD.md) | What we are building: features, business rules, data model | A feature or business rule changes |
| [plan.md](plan.md) | The build steps in order, with the issue, pull request and proof for each | A step starts, finishes or is blocked |
| [tasks.md](tasks.md) | The work for each week, as a checklist | A task is finished or added |
| [design.md](design.md) | Colours, text sizes and screen layouts | A design choice changes |
| [rules.md](rules.md) | How we write, test and save code | We agree on a new rule |
| [tests.md](tests.md) | What must be tested, as a checklist | A test is written or a rule changes |
| [security.md](security.md) | What we protect, how, and where secrets live | A control is built or a risk is found |
| [how-it-works.md](how-it-works.md) | The hard parts explained step by step | A flow changes |
| [decisions.md](decisions.md) | What was chosen, and why | A choice is made or reversed |
| [issues.md](issues.md) | Risks, untested ideas and blockers | One appears or is settled |
| [bugs.md](bugs.md) | Things that were built and don't work | A bug is found or fixed |
| [changelog.md](changelog.md) | What changed in the app | A feature is added, changed or fixed |
| [updates.md](updates.md) | A short note for each work session | A work session ends |
| [interview.md](interview.md) | Interview practice. Private: ignored by Git | You learn something worth saying in an interview |

If the PRD and a brain file disagree, the PRD is right. Fix the brain file.

**Never put passwords, API keys or database links in this folder.** They go in `.env`, which Git ignores.

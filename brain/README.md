# TezKitchen brain

Start here. This folder keeps what you need to remember between work sessions.

## Status

**Updated:** Dec 31, 2026
**Stage:** versions 1 and 1.1 are finished and live at [tez-kitchen.vercel.app](https://tez-kitchen.vercel.app). Version 1.2, the head office page, is built. All 30 steps in [plan.md](plan.md) are done.
**Next:** run the version 1.2 migrations on the live database and add the head office login there. Three checks in [tests.md](tests.md) need a person.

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

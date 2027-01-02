# Build plan

The order we build in, and the proof that each step works. [tasks.md](tasks.md) is the short weekly checklist; this file is the detailed record.

Up to step 23, step numbers match the [GitHub issues](https://github.com/devd-328/TezKitchen/issues): step 9 is issue #9. Later steps link their issue.

## How to use this file

1. Take the first step that is not done and not blocked.
2. Read its issue. The "Done when" list there is the target. The [PRD](../PRD.md) wins if they disagree.
3. Work on a branch named after the step, such as `step-9-place-order`.
4. Open a pull request that says `Closes #9`. Merge it only when the checks pass.
5. Fill in the step's row below, then update [tasks.md](tasks.md), [changelog.md](changelog.md) and [updates.md](updates.md).

## Keeping the record true

- **Done means proven.** A step is Done only when its pull request is merged and the Proof column names a test or a check someone actually ran.
- **Write what happened, not what was planned.** If part of a step is missing, say so and keep it open.
- **Look, don't remember.** Before relying on a file, route or setting named in this folder, open the code and check it still exists.
- **Not tested is a valid answer.** Write "not tested" instead of guessing.
- Bugs go in [bugs.md](bugs.md) and choices go in [decisions.md](decisions.md) on the day they happen.

Status is one of: To do, In progress, Done, Blocked.

## Week 1: foundation

| Step | What | Needs | Status | Pull request | Proof |
|---|---|---|---|---|---|
| 1 | Project setup, tests and CI | | Done | [25](https://github.com/devd-328/TezKitchen/pull/25) | `tests/app.test.ts`, and CI passed on the pull request |
| 2 | Database tables and first migration | 1 | Done | [26](https://github.com/devd-328/TezKitchen/pull/26) | Migration applied to a new PostgreSQL 17. `tests/database.test.ts` checks the unique order ID |
| 3 | Sample data | 2 | Done | [27](https://github.com/devd-328/TezKitchen/pull/27) | `tests/database.test.ts`: counts, running it twice, deal recipes |
| 4 | Login API (L1) | 3 | Done | [28](https://github.com/devd-328/TezKitchen/pull/28) | `tests/auth.test.ts`. The Secure cookie flag was checked by hand in production mode |
| 5 | Login screen, counter choice, role screens (L1, L2, L3) | 4 | Done | [29](https://github.com/devd-328/TezKitchen/pull/29) | Checked by hand in a browser with all three roles, including blocked links and logging out. No browser test until step 20 |
| 6 | Menu by category (C1) | 5 | Done | [30](https://github.com/devd-328/TezKitchen/pull/30) | `tests/menu.test.ts`, and checked by hand at 1280, 800 and 390 px. Tapping items into an order is step 8 |
| 7 | Live-update test on Vercel | 1, accounts | Done | [33](https://github.com/devd-328/TezKitchen/pull/33) (table lockdown), [55](https://github.com/devd-328/TezKitchen/pull/55) (Dublin), [56](https://github.com/devd-328/TezKitchen/pull/56) (live messages) | `tests/live.test.ts` and `tests/browser/live.spec.ts` with a pretend Supabase. On the real Supabase: own branch heard in about 0.3 seconds, another branch, a forged token, no token and public channels refused, Data API closed. On the live site Dev saw an order on a phone in under 1 second |

## Week 2: ordering and kitchen

| Step | What | Needs | Status | Pull request | Proof |
|---|---|---|---|---|---|
| 8 | Build an order (C2, C6, C8) | 6 | Done | [34](https://github.com/devd-328/TezKitchen/pull/34) | `tests/cart.test.ts`, and checked by hand at 1280 and 390 px |
| 9 | Place an order and reduce stock (C3, S1) | 8 | Done | [35](https://github.com/devd-328/TezKitchen/pull/35) | `tests/orders.test.ts`, which failed as it should when the safety code was removed. One order placed by hand on Supabase |
| 10 | Status steps and cancelling (C4, K3) | 9 | Done | [37](https://github.com/devd-328/TezKitchen/pull/37) | `tests/order-status.test.ts`, which failed as it should when the race check was removed |
| 11 | Open orders view (C4) | 10 | Done | [38](https://github.com/devd-328/TezKitchen/pull/38) | `tests/order-status.test.ts` for the list, and the screen checked by hand at 1280 and 390 px |
| 12 | Live kitchen screen (K1 to K4) | 7, 10 | Done | [39](https://github.com/devd-328/TezKitchen/pull/39) | Checked by hand at 1280 and 390 px, with an order from another session and a cut connection. Live messages were added in step 7. Checked on a phone, not on a real tablet or TV |

If step 7 is still blocked, build step 12 with reloading only. Live messages are added on top later, because the database is the truth and messages only make it faster.

## Week 3: offline and manager

| Step | What | Needs | Status | Pull request | Proof |
|---|---|---|---|---|---|
| 13 | Save and sync offline orders (C5) | 9 | Done | [41](https://github.com/devd-328/TezKitchen/pull/41) | `tests/offline.test.ts`, which failed as it should when orders were removed before the server confirmed them. Browser storage was checked by hand: 10 orders with the connection cut inside the page, a refresh in the middle, and two tabs. Not checked with real Wi-Fi turned off |
| 14 | Finish a waiting order (C7) | 13 | Done | [43](https://github.com/devd-328/TezKitchen/pull/43) | `tests/offline.test.ts`, which failed as it should when a cancelled order took stock and when a started order could be cancelled. Checked by hand with the connection cut inside the page |
| 15 | Open the counter with no internet | 13 | Done | [47](https://github.com/devd-328/TezKitchen/pull/47) | `tests/offline-page.test.ts`, and the finished build checked in a headless browser with the server switched off. Not checked on a real tablet or in Safari |
| 16 | Stock page and alerts (S2, S3) | 9 | Done. The page refreshes every 30 seconds. Instant alerts are part of step 7 | [49](https://github.com/devd-328/TezKitchen/pull/49) | `tests/stock.test.ts`, and the finished build checked in a headless browser at 1280 and 390 px |
| 17 | Sales, best sellers, flagged orders (M1, M2, M5) | 9, 13 | Done | [50](https://github.com/devd-328/TezKitchen/pull/50) | `tests/reports.test.ts`, and the finished build checked in a headless browser at 1280 and 390 px with 86 pretend orders |
| 18 | Turn menu items on and off (M3) | 6 | Done. Open counters follow within 30 seconds. Instant updates are part of step 7 | [51](https://github.com/devd-328/TezKitchen/pull/51) | `tests/menu.test.ts`, and an open counter followed a change in a headless browser |
| 19 | Sales by hour (M4). Drop first if late | 17 | Done | [52](https://github.com/devd-328/TezKitchen/pull/52) | `tests/reports.test.ts`, and the chart checked in a headless browser at 1280 and 390 px |

## Week 4: finish

| Step | What | Needs | Status | Pull request | Proof |
|---|---|---|---|---|---|
| 20 | Browser tests for the full flows | 12, 13 | Done | [53](https://github.com/devd-328/TezKitchen/pull/53) | `tests/browser/flows.spec.ts` passes here and on GitHub. Both tests failed as they should when the kitchen refresh and the saved page were switched off |
| 21 | Daily job | 7 | Done | [57](https://github.com/devd-328/TezKitchen/pull/57), [63](https://github.com/devd-328/TezKitchen/pull/63) | `tests/daily.test.ts`, which failed as it should when the switch and the staff check were weakened. Started from Vercel's Schedules page on Dec 28, it answered 200. The first run at 6 am by the clock has not been looked at yet |
| 22 | Final deployment and security checklist | all above | Done | [59](https://github.com/devd-328/TezKitchen/pull/59), [61](https://github.com/devd-328/TezKitchen/pull/61) | `tests/access.test.ts`, `tests/certificate.test.ts`. On the live site: an order from laptop to phone, the database is reached with the certificate check, and a login made with this computer's key is refused |
| 23 | README, diagram and demo video | 22 | Done | [54](https://github.com/devd-328/TezKitchen/pull/54), [65](https://github.com/devd-328/TezKitchen/pull/65) | The setup steps were followed in a fresh copy with a new database. The video is `public/demo.mp4`, played from the live site because GitHub does not play it, 84 seconds, recorded from the finished build with made-up data |

## Version 1.1: point of sale

| Step | What | Needs | Status | Pull request | Proof |
|---|---|---|---|---|---|
| 24 | Cash received and change (C9), [issue 67](https://github.com/devd-328/TezKitchen/issues/67) | 9 | Done | [71](https://github.com/devd-328/TezKitchen/pull/71) | `tests/cart.test.ts` and `tests/browser/flows.spec.ts`. The screen was checked in a headless browser at 1280, 800 and 390 px |
| 25 | Print a receipt (C10), [issue 68](https://github.com/devd-328/TezKitchen/issues/68) | 24 | Done | [72](https://github.com/devd-328/TezKitchen/pull/72) | `tests/browser/flows.spec.ts` reads what would be on the paper, online and offline, and `tests/orders.test.ts` checks the saved prices. Saved as a PDF at 80 mm and looked at. Not tested on a real receipt printer |
| 26 | Cash and card totals (M6), [issue 69](https://github.com/devd-328/TezKitchen/issues/69) | 17 | Done | [73](https://github.com/devd-328/TezKitchen/pull/73) | `tests/reports.test.ts`, and the page checked in a headless browser at 1280 and 390 px |
| 27 | New demo video and pictures, [issue 75](https://github.com/devd-328/TezKitchen/issues/75) | 26 | Done | [76](https://github.com/devd-328/TezKitchen/pull/76) | The video was recorded from the finished build and its new scenes were checked in still frames. `RESET_DEMO` is `on` in the Vercel settings since Dec 30. The first reset ran on Dec 31: the old orders are gone from the live database |

## Version 1.2: head office

| Step | What | Needs | Status | Pull request | Proof |
|---|---|---|---|---|---|
| 28 | Head office role and login (H3), [issue 78](https://github.com/devd-328/TezKitchen/issues/78) | 5 | Done | [81](https://github.com/devd-328/TezKitchen/pull/81) | `tests/access.test.ts` tries the role on every address, and `tests/database.test.ts` checks that only this role has no branch |
| 29 | Report that compares all branches (H1, H2), [issue 79](https://github.com/devd-328/TezKitchen/issues/79) | 28 | Done | [82](https://github.com/devd-328/TezKitchen/pull/82) | `tests/reports.test.ts` compares each branch with its own manager report. Two mistakes were made on purpose, and the tests caught both |
| 30 | Head office page, [issue 80](https://github.com/devd-328/TezKitchen/issues/80) | 29 | Done | [83](https://github.com/devd-328/TezKitchen/pull/83) | `tests/browser/head-office.spec.ts`, and the page checked in a headless browser at 1280, 800 and 390 px. The live database has the migrations and the login since Dec 31 |

## Version 1.3: landing page

| Step | What | Needs | Status | Pull request | Proof |
|---|---|---|---|---|---|
| 31 | Landing page (P1), [issue 85](https://github.com/devd-328/TezKitchen/issues/85) | 27 | Done | [86](https://github.com/devd-328/TezKitchen/pull/86) | `tests/browser/landing.spec.ts` covers both login cases and plays the pretend branch, online and offline. The finished build was checked in a headless browser at 1280, 800 and 390 px, with the video playing. On the live site since Jan 2, checked there at 1280 and 390 px |

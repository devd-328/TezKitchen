# Tasks

From the four-week plan in the [PRD](../PRD.md#four-week-plan). The detailed steps are in [plan.md](plan.md). Codes such as C1 are PRD features. Dates assume a start on Dec 23, 2026.

## Week 1: foundation (Dec 23 to 29)

- [ ] Create the Supabase account and project in Mumbai (Dev). Created on Dec 23, but in Ireland. See I-12 in [issues.md](issues.md)
- [ ] Create the Vercel account (Dev)
- [x] Set up the project and Git
- [ ] Live-update test on a real Vercel link
- [x] Database tables, including the unique order ID
- [x] Sample data
- [x] Login, roles and counter choice (L1, L2, L3)
- [x] Menu by category (C1)

## Week 2: ordering and kitchen (Dec 30 to Jan 5)

- [x] Build an order, with notes and deals (C2, C6, C8)
- [x] Place an order and reduce stock in one transaction (C3, S1)
- [x] Cancel an order (C4)
- [x] Kitchen screen and status buttons (K1, K2, K3, K4). It reloads every 5 seconds until live messages work

## Week 3: offline and manager (Jan 6 to 12)

- [x] Offline orders and sync (C5)
- [x] Finish a waiting order as Collected or Cancelled (C7)
- [x] Open the counter with no internet
- [x] Low-stock alerts and stock updates (S2, S3)
- [x] Sales, best sellers and flagged orders (M1, M2, M5)
- [x] Menu availability (M3)
- [x] Sales by hour (M4)

## Week 4: finish (Jan 13 to 20)

- [x] Browser tests for the two full flows
- [ ] Fill any gaps in the tests
- [ ] Daily job that keeps Supabase awake
- [ ] Final deployment and a full run-through on two devices
- [x] README with setup steps and a diagram
- [ ] 2-minute demo video

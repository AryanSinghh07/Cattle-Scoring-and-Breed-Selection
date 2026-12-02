# 15 · Timeline

> **Status:** first version, built from the git history and the 65 merged pull requests (PRs) up to commit `5a6459f`. Each later knowledge-base update adds a batch entry at the bottom.

A **pull request (PR)** is a proposed change. It is checked by the tests, then merged into the main code. The numbers below (`#5`, `#6` …) are PR numbers on GitHub.

## Phase 1 · v1, the first website (9 Oct 2025 – 11 Jul 2026)

- **9 Oct 2025:** first commit ("Initial commit", `e8c6a06`). The v1 website was uploaded the same day.
- 38 commits in this phase, made directly (no PRs yet): a Vite + React website with an embedded photo analyzer where the user clicked the body points by hand, breed pages, health pages and a photo guide, hosted on Netlify.
- **11 Jul 2026:** last v1 change (`0e9ca9c`). Saved as release **v1.0.0**.

## Phase 2 · v2, the AI, API and database (27 Nov 2026)

All on one day; release **v2.0.0** published the same day.

| PRs | What changed |
|---|---|
| #5, #6 | AI setup: find the animal, place the body points automatically, measure, BCS v2 scoring |
| #7 | Kaggle notebook to train the breed classifier |
| #8, #10, #23 | Lint fixes; CI checks every PR; API tests added to CI |
| #18, #19 | FastAPI service: analyse a photo, re-score after a point is dragged |
| #20, #21, #22 | Supabase schema and security rules; save analyses and animal history; reviewer queue |
| #25 | Breed model published to Hugging Face and loaded from there |
| #27 | README for v2 |

## Phase 3 · v3, the new website (28 Nov – 1 Dec 2026)

| Date | PRs | What changed |
|---|---|---|
| 28 Nov | #40, #41, #43 | v3 web app set up (Next.js, English/Hindi, installable); sign-in; desktop layout |
| 28 Nov | #44, #45, #47, #48 | Breed on the whole photo with a cow/buffalo choice; analyze flow with draggable points; my animals and history; clean error when the database is slow |
| 28 Nov | #49, #50, #52 | Feed calculator (data, API, page, saved plans); security self-check works on real data |
| 29 Nov | #53, #54 | Reminders with calendar alarms; suggested vaccination, deworming and breeding schedules |
| 30 Nov | #55 | API hosted on Modal, image on GitHub Container Registry |
| 30 Nov | #56, #58, #60, #61 | Breed guide, logo and icons, health help, photo guide, FAQ and About |
| 30 Nov – 1 Dec | #62, #63, #64 | Support questions (tickets), admin screen, reviewer screen |
| 1 Dec | #65 | Phone notifications (web push) |
| 1 Dec | #66, #70, #73, #83 | Browser tests in CI with a fake backend; live site check every 6 hours; fixes to both |
| 1 Dec | #74 | Live camera with an on-screen guide |
| 1 Dec | #75, #76, #81, #84, #85 | Small fixes: reminder default, wording, robots.txt and sitemap, language links, faster breed photos |
| 1 Dec | #88, #93, #91 | Photos for all buffalo breeds; a credited example cow photo |
| 1 Dec | #90 | README rewritten for v3 |
| **1 Dec** | **#77** | **Launch: the live site switches from v1 to v3** |

## Phase 4 · launch phone test and polishing (1–2 Dec 2026)

The owner tested the live site on a phone. Each problem found became an issue and a PR.

| PRs | What changed |
|---|---|
| #97, #98 | Reminders: "coming soon" note removed; done message, undo and history |
| #103 | Photos in help questions |
| #104, #105, #106 | Account: My farm summary, username and address; forgot/change password and change email; delete account with 30-day recovery |
| #108, #110 | FAQ and README updated |
| #112 | Install app button |
| #114, #116 | Notifications fixed: pg_net turned on; sent every minute with high urgency (they were 2–10 minutes late) |
| #118 | Bigger pages on wide screens; the phone bottom bar always visible |
| #120 | Old v1 code removed from `main` (kept in release v1.0.0) |
| #122, #124, #126 | Package description; weekly encrypted database backup; GitHub Actions updated to Node.js 24 versions |

Also on 1–2 Dec (not PRs): release **v3.0.0** published, live site check turned on, `main` protected (a PR and 4 passing checks are needed to merge).

## Knowledge-base batches

| KB version | Date | PRs covered | Notes |
|---|---|---|---|
| v0 (in progress) | 2 Dec 2026 | #5 – #126 (first full run) | Setup, overview, tech stack summary, this timeline |

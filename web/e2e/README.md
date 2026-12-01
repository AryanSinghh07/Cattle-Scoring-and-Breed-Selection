# End-to-end tests (Playwright)

These browser tests cover the main flows at **desktop (1366 px)** and **phone
(Pixel 7)** sizes:

- the home page, in English and Hindi
- the breed guide, health help, photo guide, FAQ and About
- analysing a photo
- signing in, including a wrong password
- saving a result to an animal
- adding and ticking off a reminder
- raising a question and seeing the team's reply

The tests run in CI on every pull request (the `e2e` job).

## No secrets, no real data

`e2e/build.mjs` builds the site with Supabase and the API pointing at fake
hosts. `e2e/fake-backend.ts` then answers every request to those hosts from
inside the test:

- **Supabase:** sign-in plus a small in-memory database with the
  PostgREST-style filters the site uses.
- **The API:** analyze, recompute, save and animals.

Each test starts with its own empty fake database.

The analyze answers in `e2e/fixtures/` are **real** responses from the local
API for `public/images/example-cow.jpg`. If the API's response format changes,
record them again:

```bash
# with the API running on :8000
# POST the photo to /analyze (field "side", marker_cm=20), save the JSON as fixtures/analyze.json,
# then POST its side points to /recompute and save that as fixtures/recompute.json
```

Any browser console error or page error fails the test.

## Run locally

```bash
cd web
npx playwright install chromium   # once
npm run test:e2e                  # builds for the fake backend, then runs the tests
PW_CHANNEL=msedge npm run test:e2e   # or use the installed Edge/Chrome instead of downloading Chromium
npx playwright test --ui          # interactive mode (after one build)
```

`npm run test:e2e` replaces the `.next` build with the test build. Run
`npm run build` again before `next start` with real settings.

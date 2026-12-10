# Demo data and school feature tests (bst_demo_school_14)

## One command (what Gain runs)

```bat
cd /d F:\project_workspace\bst-school-demo && cmd /c "set NEXT_PUBLIC_TENANT_ID=bst_demo_school_14&& set E2E_TENANT_ID=bst_demo_school_14&& set E2E_EXPECTED_TENANT=bst_demo_school_14&& set TEST_BASE_URL=http://localhost:3005&& node TestSprite\tools\generate-route-inventory.js & node TestSprite\sanity-tests\run-inventory-smoke-crawl.js --kind=public & node TestSprite\tools\write-consolidated-coverage-report.js"
```

1. `generate-route-inventory.js` lists every page under `src/app`.
2. `run-inventory-smoke-crawl.js --kind=public` loads every public route (smoke), then,
   because the tenant id contains "school", loads the demo seed and runs the
   **school feature suite** (`run-school-feature-tests.js`). Add `--no-features` to skip it,
   `--no-seed` to skip reloading the seed.
3. `write-consolidated-coverage-report.js` merges both into
   `TestSprite/reports/coverage-global-latest.html`.

Needs: site on :3005, backend on :8080, Docker container `adwiise_agent_db-postgresql-1`.

## Demo data

`bst_demo_school_14_seed.sql` adds rows for this tenant only (no schema changes), all marked `[Demo]`:

| What | Rows |
| --- | --- |
| Home news ticker (`news_flash`) | 3 headlines |
| `[Demo] Annual Day 2027` (TICKETED, HYBRID: Stripe + manual) | event 45 days out |
| Ticket types Adult / Student / Family pass | 3 |
| Manual payment methods Zelle + Cash | 2 |
| `[Demo] Parent-teacher meeting` (free, registration required, 2 guests) | event 30 days out |

Re-running is safe (it refreshes the same rows and keeps the events in the future).

```bat
npm run test:seed:bst          :: load / refresh
npm run test:seed:bst:remove   :: delete only the [Demo] rows
npm run test:school:features   :: feature suite on its own (--only=news,events to narrow)
```

## What the feature suite checks (about 80 checks)

- Layout: header/nav/footer, every footer link opens the right page, mobile menu, unknown URL handling.
- Home: upcoming events, facilities/departments/staff teasers, principal's message, news ticker.
- Content pages: About, Principal's message, Academics, `/pages/[slug]` (and a missing slug).
- Departments, facilities, activities: list, **every** detail page, unknown slug, search, page 2.
- Department faculty list, staff directory and its three filtered pages.
- Achievements, admissions fees + Pay buttons, fee checkout API (400 / Razorpay order / NTT 501).
- News: list, story page, search hit, search miss, page 2.
- Events: upcoming + past lists, search, past detail, missing id, Buy tickets link, ticket types,
  Stripe checkout page, manual checkout payee details, Register link + form.
- Gallery (list, album, page 2, search miss), videos, downloads (list + detail).
- Contact form: consent required, bad email, successful send (request intercepted, set
  `E2E_SEND_CONTACT=1` to really send), friendly error on failure.
- SEO: title, og:image, robots.txt and sitemap.

Expected values come from the local DB, so the checks follow whatever data the tenant has.
A check is "skip" (not fail) when its data or a local key is missing, with the reason in the report.

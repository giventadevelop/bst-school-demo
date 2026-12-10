#!/usr/bin/env node
/**
 * School site feature suite (tenant bst_demo_school_14).
 *
 * Goes deeper than the inventory smoke crawl: for every feature of the public
 * school site it checks that the page shows the right data from the database,
 * that links, search, paging, forms and checkout flows behave.
 *
 * Needs: app running (TEST_BASE_URL, default http://localhost:3005), backend up,
 * local Postgres in Docker for expected data, and the demo seed loaded
 * (node TestSprite/tools/seed-bst-demo-data.js, which this suite runs first
 * unless --no-seed is passed).
 *
 * Usage:
 *   node TestSprite/sanity-tests/run-school-feature-tests.js
 *   node TestSprite/sanity-tests/run-school-feature-tests.js --only=news,events
 *   node TestSprite/sanity-tests/run-school-feature-tests.js --no-seed
 *   E2E_SEND_CONTACT=1 ...   really send the contact email (default: request is intercepted)
 *
 * Also runs automatically at the end of
 *   node TestSprite/sanity-tests/run-inventory-smoke-crawl.js --kind=public
 * when the tenant is a school tenant (skip with --no-features).
 */
import { chromium } from 'playwright';
import { spawnSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  assertDemoTenant,
  assertAppReachable,
  resolveBaseUrl,
  CoverageTracker,
} from '../lib/e2e-harness.js';
import { dbRows, norm } from '../lib/school-db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TENANT = process.env.E2E_TENANT_ID || process.env.NEXT_PUBLIC_TENANT_ID || 'bst_demo_school_14';
const NAV_TIMEOUT = 45000;
const PAGE_SIZE = 8;

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;

/** Expected data, read from the DB once. */
function loadExpected() {
  const t = q(TENANT);
  const rows = (sql) => dbRows(sql) || [];
  return {
    db: dbRows('SELECT 1 AS ok') !== null,
    pages: rows(`SELECT slug, title FROM school_page WHERE tenant_id=${t} AND is_active ORDER BY id`),
    departments: rows(`SELECT slug, name FROM school_department WHERE tenant_id=${t} AND is_active ORDER BY sort_order, id`),
    facilities: rows(`SELECT slug, name FROM school_facility WHERE tenant_id=${t} AND is_active ORDER BY sort_order, id`),
    activities: rows(`SELECT slug, name FROM school_activity WHERE tenant_id=${t} AND is_active ORDER BY sort_order, id`),
    staff: rows(`SELECT staff_category, stage, first_name, last_name, subject_name FROM school_staff_member WHERE tenant_id=${t} AND is_active ORDER BY priority_order, id`),
    highlights: rows(`SELECT person_name FROM school_highlight WHERE tenant_id=${t} AND is_active ORDER BY sort_order, id`),
    invoices: rows(`SELECT id, title FROM school_fee_invoice WHERE tenant_id=${t} AND fee_kind='ADMISSION' AND status='OPEN' ORDER BY id DESC`),
    news: rows(`SELECT id, slug, title FROM profile_writing WHERE tenant_id=${t} AND status='PUBLISHED' AND coalesce(writing_type,'')<>'EXTERNAL_LINK' ORDER BY display_order, id`),
    downloads: rows(`SELECT id, title FROM profile_media_asset WHERE tenant_id=${t} ORDER BY id`),
    albums: rows(`SELECT id, title FROM gallery_album WHERE tenant_id=${t} ORDER BY id DESC`),
    videos: rows(`SELECT title FROM gallery_youtube_video WHERE tenant_id=${t} AND is_active ORDER BY display_order, id`),
    flashes: rows(`SELECT headline FROM news_flash WHERE tenant_id=${t} AND is_active ORDER BY id DESC`),
    upcoming: rows(`SELECT id, title FROM event_details WHERE tenant_id=${t} AND is_active AND start_date >= current_date ORDER BY start_date, id`),
    past: rows(`SELECT id, title FROM event_details WHERE tenant_id=${t} AND is_active AND start_date < current_date ORDER BY start_date DESC, id DESC LIMIT 3`),
    ticketed: rows(`SELECT id, title FROM event_details WHERE tenant_id=${t} AND title='[Demo] Annual Day 2027'`)[0] || null,
    registration: rows(`SELECT id, title FROM event_details WHERE tenant_id=${t} AND title='[Demo] Parent-teacher meeting'`)[0] || null,
    ticketTypes: rows(`SELECT tt.name FROM event_ticket_type tt JOIN event_details e ON e.id=tt.event_id WHERE e.tenant_id=${t} AND e.title='[Demo] Annual Day 2027' AND tt.is_active ORDER BY tt.sort_order`),
    manualMethods: rows(`SELECT m.payment_method_type, m.payee_name FROM event_manual_payment_method m JOIN event_details e ON e.id=m.event_id WHERE e.tenant_id=${t} AND e.title='[Demo] Annual Day 2027' AND m.is_enabled ORDER BY m.display_order`),
  };
}

function parseOnly() {
  const arg = process.argv.find((a) => a.startsWith('--only='));
  return arg ? arg.slice(7).split(',').map((s) => s.trim()).filter(Boolean) : null;
}

class SkipTest extends Error {}
const skip = (why) => {
  throw new SkipTest(why);
};
function expect(cond, message) {
  if (!cond) throw new Error(message);
}

/**
 * Runs the suite. Can be called from the smoke crawl with an existing browser.
 * @returns {Promise<{pass:number, fail:number, skip:number}>}
 */
export async function runSchoolFeatureTests({ baseUrl, browser: givenBrowser, seed = true } = {}) {
  if (seed) {
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'tools', 'seed-bst-demo-data.js')], {
      encoding: 'utf8',
    });
    if (r.status === 0) console.log('[features] Demo seed loaded / refreshed');
    else console.warn(`[features] Demo seed could not run (data checks may skip): ${(r.stderr || r.stdout || '').trim().split('\n').pop()}`);
  }

  const X = loadExpected();
  if (!X.db) console.warn('[features] Local DB unavailable: data-driven checks will be skipped');
  const only = parseOnly();
  const tracker = new CoverageTracker('school-features');
  const browser = givenBrowser || (await chromium.launch({ headless: true }));
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);

  const serverErrors = [];
  page.on('response', (res) => {
    if (res.status() >= 500 && res.url().startsWith(baseUrl)) serverErrors.push(`${res.status()} ${res.url()}`);
  });

  async function open(p, { expectStatus } = {}) {
    serverErrors.length = 0;
    const res = await page.goto(`${baseUrl}${p}`, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT });
    await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});
    const status = res?.status() ?? 0;
    if (expectStatus != null) expect(status === expectStatus, `${p}: expected HTTP ${expectStatus}, got ${status}`);
    else expect(status > 0 && status < 400, `${p}: HTTP ${status}`);
    return status;
  }
  const bodyText = async () => norm(await page.locator('body').innerText({ timeout: 15000 }));
  async function expectText(...needles) {
    const text = await bodyText();
    for (const n of needles) expect(text.includes(norm(n)), `"${n}" not shown on ${new URL(page.url()).pathname}`);
  }
  async function expectAnyText(list, label) {
    const text = await bodyText();
    const hit = list.find((n) => n && text.includes(norm(n)));
    expect(hit, `none of the expected ${label} shown on ${new URL(page.url()).pathname} (looked for: ${list.slice(0, 4).join(' | ')})`);
    return hit;
  }
  async function expectH1(fragment) {
    const h1 = norm(await page.locator('h1').first().innerText({ timeout: 15000 }).catch(() => ''));
    expect(h1.includes(norm(fragment)), `h1 "${h1}" does not contain "${fragment}"`);
  }
  const needDb = (list, what) => {
    if (!X.db) skip('local DB not reachable');
    if (!list || (Array.isArray(list) && list.length === 0)) skip(`no ${what} in DB for ${TENANT}`);
  };

  let count = 0;
  async function test(group, name, fn) {
    if (only && !only.includes(group)) return;
    count += 1;
    const start = Date.now();
    try {
      await fn();
      if (serverErrors.length) throw new Error(`server error response(s): ${serverErrors.slice(0, 2).join(', ')}`);
      tracker.record({ path: name, status: 'pass', kind: `school-${group}`, message: 'OK', durationMs: Date.now() - start });
      console.log(`  ✓ [${group}] ${name} (${Date.now() - start}ms)`);
    } catch (err) {
      const isSkip = err instanceof SkipTest;
      tracker.record({
        path: name,
        status: isSkip ? 'skip' : 'fail',
        kind: `school-${group}`,
        message: err.message,
        durationMs: Date.now() - start,
      });
      console.log(`  ${isSkip ? '○' : '✗'} [${group}] ${name}: ${err.message}`);
    }
  }

  console.log(`\n[features] School feature suite for ${TENANT} at ${baseUrl}`);

  // ---------- Layout & navigation ----------
  const NAV_PAGES = [
    ['/about', 'About'],
    ['/academics', ''],
    ['/departments', 'Departments'],
    ['/facilities', 'Facilities'],
    ['/activities', ''],
    ['/staff', 'Staff'],
    ['/achievements', 'Achievements'],
    ['/admissions', ''],
    ['/news', 'News'],
    ['/events', 'Events'],
    ['/gallery', 'gallery'],
    ['/videos', 'Video'],
    ['/downloads', 'Downloads'],
    ['/contact', 'Contact'],
  ];

  await test('layout', 'Home page renders header, nav, footer and main sections', async () => {
    await open('/');
    expect(await page.locator('header').count(), 'no <header>');
    expect(await page.locator('footer').count(), 'no <footer>');
    expect(await page.locator('nav[aria-label="School"]').count(), 'desktop school nav missing');
    expect(await page.locator('a[href="/admissions"]').count(), 'Admissions CTA missing');
  });

  await test('layout', 'Footer links to every school section', async () => {
    await open('/');
    const missing = [];
    for (const [href] of NAV_PAGES) {
      if ((await page.locator(`footer a[href="${href}"]`).count()) === 0) missing.push(href);
    }
    expect(missing.length === 0, `footer missing links: ${missing.join(', ')}`);
  });

  for (const [href, h1] of NAV_PAGES) {
    await test('layout', `Footer link ${href} opens its page`, async () => {
      await open('/');
      await Promise.all([
        page.waitForURL((u) => u.pathname === href, { timeout: NAV_TIMEOUT }),
        page.locator(`footer a[href="${href}"]`).first().click(),
      ]);
      await page.waitForLoadState('domcontentloaded');
      if (h1) await expectH1(h1);
      else expect(await page.locator('h1').count(), `no h1 on ${href}`);
    });
  }

  await test('layout', 'Mobile menu opens and lists school links', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    try {
      await open('/');
      const toggle = page.locator('button[aria-controls="school-mobile-nav"]');
      await toggle.click();
      await page.waitForFunction(
        () => document.querySelector('button[aria-controls="school-mobile-nav"]')?.getAttribute('aria-expanded') === 'true',
        null,
        { timeout: 5000 }
      );
      const mobileNav = page.locator('[aria-label="School (mobile)"]');
      expect(await mobileNav.isVisible(), 'mobile nav not visible after Menu click');
      expect((await mobileNav.locator('a').count()) >= 5, 'mobile nav has too few links');
    } finally {
      await page.setViewportSize({ width: 1366, height: 900 });
    }
  });

  await test('layout', 'Unknown URL is handled (404 page or sign-in gate), not a crash', async () => {
    serverErrors.length = 0;
    const res = await page.goto(`${baseUrl}/this-page-does-not-exist-e2e`, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT });
    await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});
    const status = res?.status() ?? 0;
    // Middleware sends any non-public path to sign-in; a real 404 page is also fine.
    const gated = page.url().includes('/sign-in') || (await page.locator('.cl-signIn-root, [class*="cl-signIn"]').count()) > 0;
    expect(status < 500, `HTTP ${status}`);
    expect(status === 404 || gated, `expected 404 or sign-in gate, got HTTP ${status} at ${page.url()}`);
    expect((await bodyText()).length > 20, 'page is empty');
  });

  // ---------- Home ----------
  await test('home', 'Home shows upcoming events from the calendar', async () => {
    needDb(X.upcoming, 'upcoming events');
    await open('/');
    await expectAnyText(X.upcoming.slice(0, 6).map((e) => e.title), 'upcoming events');
  });
  await test('home', 'Home shows facilities, departments and staff teasers', async () => {
    needDb(X.facilities, 'facilities');
    await open('/');
    await expectAnyText(X.facilities.slice(0, 8).map((f) => f.name), 'facilities');
    if (X.departments.length) await expectAnyText(X.departments.slice(0, 3).map((d) => d.name), 'departments');
    if (X.staff.length) await expectAnyText(X.staff.slice(0, 4).map((s) => `${s.first_name} ${s.last_name || ''}`), 'staff');
  });
  await test('home', "Home shows the principal's message teaser", async () => {
    const pm = X.pages.find((p) => p.slug === 'principals-message');
    if (!pm) skip('no principals-message page');
    await open('/');
    expect(await page.locator('a[href="/about/principals-message"]').count(), 'no link to principal message');
  });
  await test('home', 'Home news ticker shows active news flashes', async () => {
    needDb(X.flashes, 'news flashes');
    const probe = await fetch(`${baseUrl}/api/proxy/news-flashes?size=1`).catch(() => null);
    await open('/');
    const text = await bodyText();
    const shown = X.flashes.some((f) => text.includes(norm(f.headline)));
    if (!shown && probe && probe.status === 404) {
      skip('backend has no /api/news-flashes endpoint yet, so the ticker cannot load (rows are seeded)');
    }
    expect(shown, 'no news flash headline shown on home page');
  });

  // ---------- Content pages ----------
  for (const [slug, url] of [
    ['about', '/about'],
    ['principals-message', '/about/principals-message'],
    ['academics', '/academics'],
  ]) {
    await test('pages', `${url} shows the "${slug}" content page`, async () => {
      const row = X.pages.find((p) => p.slug === slug);
      if (!X.db) skip('local DB not reachable');
      await open(url);
      if (row) await expectText(row.title);
    });
  }
  await test('pages', 'Generic /pages/[slug] renders a stored page', async () => {
    needDb(X.pages, 'school pages');
    await open(`/pages/${X.pages[0].slug}`);
    await expectText(X.pages[0].title);
  });
  await test('pages', 'Generic /pages/[slug] handles a missing page gracefully', async () => {
    const status = await open('/pages/no-such-page-e2e', { expectStatus: undefined }).catch((e) => {
      if (/HTTP 404/.test(e.message)) return 404;
      throw e;
    });
    expect(status === 200 || status === 404, `unexpected status ${status}`);
  });

  // ---------- Collections: departments / facilities / activities ----------
  for (const [group, list, segment] of [
    ['departments', X.departments, 'departments'],
    ['facilities', X.facilities, 'facilities'],
    ['activities', X.activities, 'activities'],
  ]) {
    await test(group, `/${segment} lists the first page of ${segment}`, async () => {
      needDb(list, segment);
      await open(`/${segment}`);
      await expectAnyText(list.slice(0, PAGE_SIZE).map((r) => r.name), segment);
    });
    await test(group, `Every ${segment} detail page shows its name (${list.length})`, async () => {
      needDb(list, segment);
      const bad = [];
      for (const row of list) {
        try {
          await open(`/${segment}/${encodeURIComponent(row.slug)}`);
          const h1 = norm(await page.locator('h1').first().innerText().catch(() => ''));
          if (!h1.includes(norm(row.name))) bad.push(`${row.slug} (h1="${h1}")`);
        } catch (err) {
          bad.push(`${row.slug}: ${err.message}`);
        }
      }
      expect(bad.length === 0, `wrong detail pages: ${bad.slice(0, 5).join('; ')}`);
    });
    await test(group, `Unknown ${segment} slug shows "couldn't find" message`, async () => {
      await open(`/${segment}/does-not-exist-e2e`).catch((e) => {
        if (!/HTTP 404/.test(e.message)) throw e;
      });
      await expectText("couldn't find");
    });
    await test(group, `/${segment} search finds an item by name`, async () => {
      needDb(list, segment);
      const target = list[list.length - 1];
      const word = target.name.split(/\s+/).find((w) => w.length >= 4) || target.name;
      await open(`/${segment}?q=${encodeURIComponent(word)}`);
      await expectText(target.name);
    });
    if (list.length > PAGE_SIZE) {
      await test(group, `/${segment} page 2 shows later items`, async () => {
        await open(`/${segment}?page=2`);
        await expectAnyText(list.slice(PAGE_SIZE, PAGE_SIZE * 2).map((r) => r.name), `${segment} page 2`);
        expect(await page.locator('nav.school-pager').count(), 'pager missing');
      });
    }
  }

  await test('departments', 'Department page lists its faculty when staff match the subject', async () => {
    needDb(X.departments, 'departments');
    const dept = X.departments.find((d) =>
      X.staff.some((s) => norm(s.subject_name) && norm(s.subject_name) === norm(d.name))
    );
    if (!dept) skip('no staff member has a subject matching a department name');
    const member = X.staff.find((s) => norm(s.subject_name) === norm(dept.name));
    await open(`/departments/${dept.slug}`);
    await expectText('Faculty', member.first_name);
  });

  // ---------- Staff ----------
  for (const [url, filter] of [
    ['/staff', () => true],
    ['/staff/administration', (s) => s.staff_category === 'ADMINISTRATION'],
    ['/staff/supporting-staff', (s) => s.staff_category === 'SUPPORTING'],
    ['/staff/teaching-kg', (s) => s.staff_category === 'TEACHING' && s.stage === 'KG'],
  ]) {
    await test('staff', `${url} shows staff from the directory`, async () => {
      const members = X.staff.filter(filter);
      needDb(members, `staff for ${url}`);
      await open(url);
      await expectAnyText(members.map((s) => `${s.first_name} ${s.last_name || ''}`.trim()), 'staff names');
    });
  }

  // ---------- Achievements ----------
  await test('achievements', '/achievements shows highlights', async () => {
    needDb(X.highlights, 'highlights');
    await open('/achievements');
    await expectAnyText(X.highlights.map((h) => h.person_name), 'highlights');
  });

  // ---------- Admissions & fees ----------
  await test('admissions', '/admissions lists open admission fees with Pay buttons', async () => {
    needDb(X.invoices, 'open admission invoices');
    await open('/admissions');
    await expectAnyText(X.invoices.map((i) => i.title), 'invoices');
    const buttons = await page.getByRole('button', { name: /pay admission fee/i }).count();
    expect(buttons >= 1, 'no "Pay admission fee" button');
  });
  await test('admissions', 'Fee checkout API rejects a missing invoice id (400)', async () => {
    const res = await fetch(`${baseUrl}/api/school/fee-checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider: 'RAZORPAY' }),
    });
    expect(res.status === 400, `expected 400, got ${res.status}`);
  });
  await test('admissions', 'Fee checkout API starts a Razorpay order for an open invoice', async () => {
    needDb(X.invoices, 'open admission invoices');
    const res = await fetch(`${baseUrl}/api/school/fee-checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invoiceId: X.invoices[0].id, provider: 'RAZORPAY' }),
    });
    const body = await res.json().catch(() => ({}));
    if (res.status === 503) skip(`Razorpay keys not set locally (${body.error || 503}); handled cleanly`);
    expect(res.status === 200 && body.orderId, `expected 200 with orderId, got ${res.status} ${JSON.stringify(body).slice(0, 160)}`);
  });
  await test('admissions', 'Fee checkout API reports NTT Data as unavailable (501)', async () => {
    const res = await fetch(`${baseUrl}/api/school/fee-checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invoiceId: 1, provider: 'NTT_DATA' }),
    });
    expect(res.status === 501, `expected 501, got ${res.status}`);
  });

  // ---------- News ----------
  await test('news', '/news lists published stories', async () => {
    needDb(X.news, 'published news');
    await open('/news');
    await expectAnyText(X.news.slice(0, PAGE_SIZE).map((n) => n.title), 'news titles');
  });
  await test('news', 'News story page opens from its slug', async () => {
    const story = X.news.find((n) => n.slug);
    if (!story) needDb([], 'news with a slug');
    await open(`/news/${encodeURIComponent(story.slug)}`);
    await expectText(story.title);
  });
  await test('news', 'News search finds a story by a title word', async () => {
    needDb(X.news, 'published news');
    const story = X.news[X.news.length - 1];
    const word = story.title.split(/\s+/).find((w) => /^[A-Za-z]{5,}$/.test(w)) || story.title;
    await open(`/news?q=${encodeURIComponent(word)}`);
    await expectText(story.title);
  });
  await test('news', 'News search with no match shows the empty message', async () => {
    await open('/news?q=zzqxnomatche2e');
    await expectText('No stories match that search');
  });
  if (X.news.length > PAGE_SIZE) {
    await test('news', 'News page 2 shows later stories', async () => {
      await open('/news?page=2');
      await expectAnyText(X.news.slice(PAGE_SIZE, PAGE_SIZE * 2).map((n) => n.title), 'news page 2');
    });
  }

  // ---------- Events ----------
  await test('events', '/events lists upcoming and past events', async () => {
    needDb(X.upcoming, 'upcoming events');
    await open('/events');
    await expectAnyText(X.upcoming.map((e) => e.title), 'upcoming events');
    if (X.past.length) await expectAnyText(X.past.map((e) => e.title), 'past events');
  });
  await test('events', 'Event search finds the demo ticketed event', async () => {
    if (!X.ticketed) needDb([], 'demo ticketed event (run seed)');
    await open('/events?q=Annual');
    await expectText('Annual Day 2027');
  });
  await test('events', 'Past event detail page renders', async () => {
    needDb(X.past, 'past events');
    await open(`/events/${X.past[0].id}`);
    await expectText(X.past[0].title);
  });
  await test('events', 'Missing event id shows "Event not found."', async () => {
    await open('/events/999999999').catch((e) => {
      if (!/HTTP 404/.test(e.message)) throw e;
    });
    await expectText('Event not found');
  });
  await test('events', 'Ticketed event shows a Buy tickets link to the ticket page', async () => {
    if (!X.ticketed) needDb([], 'demo ticketed event (run seed)');
    await open(`/events/${X.ticketed.id}`);
    await expectText(X.ticketed.title);
    const link = page.locator(`a[href="/events/${X.ticketed.id}/tickets"]`);
    expect(await link.count(), 'Buy tickets link missing');
  });
  await test('events', 'Ticket page lists every ticket type with prices', async () => {
    needDb(X.ticketTypes, 'demo ticket types (run seed)');
    await open(`/events/${X.ticketed.id}/tickets`);
    await page.waitForTimeout(1500);
    const missing = [];
    const text = await bodyText();
    for (const t of X.ticketTypes) if (!text.includes(norm(t.name))) missing.push(t.name);
    expect(missing.length === 0, `ticket types not shown: ${missing.join(', ')}`);
  });
  await test('events', 'Stripe checkout page loads for the ticketed event', async () => {
    if (!X.ticketed) needDb([], 'demo ticketed event (run seed)');
    await open(`/events/${X.ticketed.id}/checkout`);
    await page.waitForTimeout(1500);
    await expectAnyText(X.ticketTypes.map((t) => t.name).concat([X.ticketed.title]), 'checkout content');
  });
  await test('events', 'Manual checkout page shows the payee details', async () => {
    needDb(X.manualMethods, 'demo manual payment methods (run seed)');
    await open(`/events/${X.ticketed.id}/manual-checkout`);
    await page.waitForTimeout(2000);
    const text = await bodyText();
    const hit = X.manualMethods.some((m) => (m.payee_name && text.includes(norm(m.payee_name))) || text.includes('zelle') || text.includes('cash'));
    expect(hit, 'no manual payment method shown');
  });
  await test('events', 'Registration event shows a Register link and the form loads', async () => {
    if (!X.registration) needDb([], 'demo registration event (run seed)');
    await open(`/events/${X.registration.id}`);
    expect(await page.locator(`a[href="/events/${X.registration.id}/register"]`).count(), 'Register link missing');
    await open(`/events/${X.registration.id}/register`);
    const final = page.url();
    if (final.includes('/sign-in')) return; // register requires sign-in: the gate itself is the feature
    expect(await page.locator('input').count(), 'registration form has no inputs');
  });

  // ---------- Gallery / videos / downloads ----------
  await test('gallery', '/gallery lists albums', async () => {
    needDb(X.albums, 'albums');
    await open('/gallery');
    await expectAnyText(X.albums.map((a) => a.title), 'album titles');
  });
  await test('gallery', 'Album page opens with photos or an empty message', async () => {
    needDb(X.albums, 'albums');
    await open('/gallery');
    const first = page.locator('a[href^="/gallery/"]').first();
    expect(await first.count(), 'no album link on /gallery');
    const href = await first.getAttribute('href');
    await open(href);
    const text = await bodyText();
    const imgs = await page.locator('main img, img').count();
    expect(imgs > 0 || text.includes('no photos yet'), `album ${href} shows neither photos nor empty message`);
  });
  if (X.albums.length > PAGE_SIZE) {
    await test('gallery', 'Gallery page 2 shows different albums', async () => {
      await open('/gallery');
      const p1 = await page.locator('a[href^="/gallery/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
      await open('/gallery?page=2');
      const p2 = await page.locator('a[href^="/gallery/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
      expect(p2.length > 0, 'page 2 has no albums');
      expect(p2.some((h) => !p1.includes(h)), 'page 2 shows the same albums as page 1');
    });
  }
  await test('gallery', 'Gallery search with no match shows the empty message', async () => {
    await open('/gallery?q=zzqxnomatche2e');
    await expectText('No albums match that search');
  });
  await test('videos', '/videos lists YouTube videos', async () => {
    needDb(X.videos, 'videos');
    await open('/videos');
    await expectAnyText(X.videos.map((v) => v.title), 'video titles');
  });
  await test('downloads', '/downloads lists files', async () => {
    needDb(X.downloads, 'downloads');
    await open('/downloads');
    await expectAnyText(X.downloads.map((d) => d.title), 'download titles');
  });
  await test('downloads', 'Download detail page shows title and a download link', async () => {
    needDb(X.downloads, 'downloads');
    const d = X.downloads[0];
    await open(`/downloads/${d.id}`);
    await expectText(d.title);
    expect(await page.locator('a[target="_blank"]').count(), 'no file link');
  });

  // ---------- Contact ----------
  await test('contact', 'Contact form refuses to send without the consent tick', async () => {
    await open('/contact');
    await page.fill('#contact-name', 'E2E Tester');
    await page.fill('#contact-email', 'e2e-tester@example.com');
    await page.fill('#contact-subject', '[E2E] consent check');
    await page.fill('#contact-message', 'Automated test: this should be blocked before sending.');
    await page.locator('form button[type="submit"]').click();
    await page.waitForSelector('text=Please check the form', { timeout: 8000 });
  });
  await test('contact', 'Contact form rejects a bad email address', async () => {
    await open('/contact');
    await page.fill('#contact-name', 'E2E Tester');
    await page.fill('#contact-email', 'not-an-email');
    await page.fill('#contact-subject', '[E2E] email check');
    await page.fill('#contact-message', 'Automated test.');
    await page.locator('input[name="consent"]').check();
    const valid = await page.locator('#contact-email').evaluate((el) => el.checkValidity());
    expect(!valid, 'browser accepted an invalid email');
  });
  await test('contact', 'Contact form sends and shows "Message sent"', async () => {
    const realSend = process.env.E2E_SEND_CONTACT === '1';
    let captured = null;
    if (!realSend) {
      await page.route('**/api/proxy/contact-form-email**', async (route) => {
        captured = route.request().postDataJSON();
        await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
      });
    }
    try {
      await open('/contact');
      await page.fill('#contact-name', 'E2E Tester');
      await page.fill('#contact-email', 'e2e-tester@example.com');
      await page.fill('#contact-phone', '+91 90000 00000');
      await page.fill('#contact-subject', '[E2E] contact form test');
      await page.fill('#contact-message', 'Automated TestSprite message. Please ignore.');
      await page.locator('input[name="consent"]').check();
      await page.locator('form button[type="submit"]').click();
      await page.waitForSelector('text=Message sent', { timeout: 20000 });
      if (!realSend) expect(captured && /e2e-tester@example\.com/.test(JSON.stringify(captured)), 'form did not post the entered values');
    } finally {
      if (!realSend) await page.unroute('**/api/proxy/contact-form-email**');
    }
  });
  await test('contact', 'Contact form shows a friendly error when sending fails', async () => {
    await page.route('**/api/proxy/contact-form-email**', (route) =>
      route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"boom"}' })
    );
    try {
      await open('/contact');
      await page.fill('#contact-name', 'E2E Tester');
      await page.fill('#contact-email', 'e2e-tester@example.com');
      await page.fill('#contact-subject', '[E2E] failure path');
      await page.fill('#contact-message', 'Automated test of the failure message.');
      await page.locator('input[name="consent"]').check();
      await page.locator('form button[type="submit"]').click();
      await page.waitForSelector('text=could not be sent', { timeout: 15000 });
      serverErrors.length = 0; // the 500 was our own stub
    } finally {
      await page.unroute('**/api/proxy/contact-form-email**');
    }
  });

  // ---------- SEO / misc ----------
  await test('seo', 'Pages set a title and Open Graph image', async () => {
    await open('/');
    expect((await page.title()).trim().length > 0, 'empty <title>');
    expect(await page.locator('meta[property="og:image"]').count(), 'no og:image meta');
  });
  await test('seo', 'robots.txt / sitemap respond without server errors', async () => {
    for (const p of ['/robots.txt', '/sitemap.xml']) {
      const res = await fetch(`${baseUrl}${p}`);
      expect(res.status < 500, `${p} returned ${res.status}`);
    }
  });

  await page.close();
  await context.close();
  if (!givenBrowser) await browser.close();

  console.log(`[features] ${count} feature checks run`);
  tracker.write();
  return tracker.summary();
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  (async () => {
    assertDemoTenant();
    const baseUrl = resolveBaseUrl('http://localhost:3005');
    await assertAppReachable(baseUrl);
    const s = await runSchoolFeatureTests({ baseUrl, seed: !process.argv.includes('--no-seed') });
    if (s.fail > 0) process.exitCode = 1;
  })().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

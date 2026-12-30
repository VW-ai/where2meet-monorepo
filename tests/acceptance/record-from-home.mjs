// Acceptance: PostHog records from the first page a visitor opens, and the create page reports
// each step where a meetup can stall, so the funnel runs from the home page to a created meetup.
// Run with the app up and a PostHog key set (any value; every PostHog call is answered here):
//   NEXT_PUBLIC_POSTHOG_KEY=phc_acceptance .claude/skills/verify-where2meet/scripts/up.sh
//   node tests/acceptance/record-from-home.mjs
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.W2M_PLAYWRIGHT ?? '/tmp/verify-where2meet/tools/node_modules/playwright');
const web = `http://localhost:${process.env.W2M_WEB_PORT ?? 3001}`;
// posthog-js sends nothing from a browser that says it is automated, which is right for real bots.
// The test browser presents itself as an ordinary Chrome so the page behaves as it does for a person.
const desktopUA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
const phoneUA = desktopUA.replace('Macintosh; Intel Mac OS X 10_15_7', 'iPhone; CPU iPhone OS 18_0 like Mac OS X');
const desktop = { viewport: { width: 1280, height: 900 }, userAgent: desktopUA };
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: phoneUA };

function decode(request) {
  let body = request.postDataBuffer();
  if (!body) return [];
  if (body[0] === 0x1f && body[1] === 0x8b) body = gunzipSync(body);
  let text = body.toString('utf8');
  if (text.startsWith('data=')) text = Buffer.from(decodeURIComponent(text.slice(5)), 'base64').toString('utf8');
  const parsed = JSON.parse(text);
  const items = Array.isArray(parsed) ? parsed : (parsed.batch ?? [parsed]);
  return items;
}

/** Answers every PostHog call locally and keeps what the page sent. */
async function capturePostHog(context) {
  const sent = { events: [], snapshots: [] };
  await context.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false });
    Object.defineProperty(Navigator.prototype, 'userAgentData', { get: () => undefined });
  });
  await context.route('**/ingest/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    // Scripts and the project's remote config load as they do in production, so replay starts
    // the way it does for a real visitor. Flags are answered empty.
    if (url.pathname.startsWith('/ingest/static/') || url.pathname.startsWith('/ingest/array/')) {
      return route.continue();
    }
    if (url.pathname.startsWith('/ingest/flags')) return route.fulfill({ json: { featureFlags: {}, flags: {} } });
    if (request.method() === 'POST') {
      for (const item of decode(request)) {
        if (item.event === '$snapshot') sent.snapshots.push(item);
        else sent.events.push(item);
      }
    }
    return route.fulfill({ json: { status: 1 } });
  });
  return sent;
}

async function until(check, what, timeout = 20000) {
  const deadline = Date.now() + timeout;
  for (;;) {
    const found = check();
    if (found) return found;
    if (Date.now() > deadline) throw new Error(`timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
}

const named = (sent, name) => sent.events.filter((event) => event.event === name);

const browser = await chromium.launch();
try {
  // A phone visitor who lands on the home page and never clicks is recorded from that page.
  {
    const context = await browser.newContext(phone);
    const sent = await capturePostHog(context);
    const page = await context.newPage();
    await page.goto(`${web}/`, { waitUntil: 'load' });
    // rrweb's Meta event (type 4) carries the address of the page the recording started on.
    const meta = await until(
      () => sent.snapshots.flatMap((s) => s.properties.$snapshot_data ?? []).find((e) => e.type === 4),
      'a replay snapshot from the home page'
    );
    assert.equal(new URL(meta.data.href).pathname, '/', 'replay starts on the home page');
    await context.close();
  }

  // The create page reports suggestions shown, a Start blocked by an unpicked address, a refused
  // "use my current location", a failed create, and a created meetup.
  {
    const context = await browser.newContext(desktop);
    const sent = await capturePostHog(context);
    const page = await context.newPage();
    await page.goto(`${web}/create`, { waitUntil: 'load' });
    // Wait for PostHog to start, so the steps below are captured on this page.
    await until(() => named(sent, '$pageview').length > 0, 'the create pageview');

    const address = page.getByPlaceholder('Where are you coming from?');
    await address.fill('Union Square');
    const shown = await until(() => named(sent, 'address_suggestions')[0], 'address_suggestions');
    assert.ok(shown.properties.count > 0, 'address_suggestions says how many suggestions showed');

    await page.getByRole('button', { name: 'Start and share the link' }).click();
    const blocked = await until(() => named(sent, 'create_blocked')[0], 'create_blocked');
    assert.equal(blocked.properties.reason, 'address_not_picked');

    await address.fill('');
    await page.getByRole('button', { name: 'Use my current location' }).click();
    const located = await until(() => named(sent, 'locate_me')[0], 'locate_me');
    assert.equal(located.properties.result, 'denied', 'a refused location prompt is reported as denied');

    await page.route('**/api/events', (route) =>
      route.request().method() === 'POST' ? route.fulfill({ status: 500, json: { error: 'boom' } }) : route.continue()
    );
    await page.getByRole('button', { name: 'Start and share the link' }).click();
    await until(() => named(sent, 'create_failed')[0], 'create_failed');
    assert.equal(named(sent, 'create_event').length, 0, 'a failed create sends no create_event');

    await page.unroute('**/api/events');
    await page.getByRole('button', { name: 'Start and share the link' }).click();
    await page.waitForURL(/\/meet\/[^/]+/);
    const id = new URL(page.url()).pathname.split('/')[2];
    const created = await until(() => named(sent, 'create_event')[0], 'create_event');
    assert.equal(created.properties.event_id, id, 'create_event names the new meetup');
    await context.close();
  }
  console.log('record-from-home: pass');
} finally {
  await browser.close();
}

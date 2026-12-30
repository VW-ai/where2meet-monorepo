// Acceptance: a meetup started without a name is called after what the organizer did fill in, the
// date in that name follows a reschedule, and a name the organizer typed is left alone.
// Run with the app up (.claude/skills/verify-where2meet/scripts/up.sh):
//   node tests/acceptance/specific-default-title.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.W2M_PLAYWRIGHT ?? '/tmp/verify-where2meet/tools/node_modules/playwright');
const web = `http://localhost:${process.env.W2M_WEB_PORT ?? 3001}`;
const NEW_YORK = { viewport: { width: 1280, height: 900 }, locale: 'en-US', timezoneId: 'America/New_York' };

const browser = await chromium.launch();

/** Fills the create page, starts the meetup, and resolves to its page and the name it was given. */
async function start({ title, host, time } = {}, options = NEW_YORK) {
  const context = await browser.newContext(options);
  await context.addInitScript(() => {
    localStorage.setItem(
      'tutorial-storage',
      JSON.stringify({ state: { hasSeenOrganizerTutorial: true }, version: 0 })
    );
  });
  const page = await context.newPage();
  const query = time ? `?time=${encodeURIComponent(time)}` : '';
  await page.goto(`${web}/create${query}`, { waitUntil: 'networkidle' });
  if (title) await page.locator('.create-title').fill(title);
  if (host) await page.locator('.create-host input').fill(host);
  const created = page.waitForResponse(
    (r) => r.request().method() === 'POST' && /\/api\/events\/?$/.test(new URL(r.url()).pathname)
  );
  await page.locator('.create-start').click();
  const response = await created;
  assert.ok(response.ok(), `the server created the meetup (${response.status()})`);
  const event = await response.json();
  return { page, context, title: event.title };
}

async function titleOf(input, options) {
  const { context, title } = await start(input, options);
  await context.close();
  return title;
}

// 7 PM in New York on two days of next year.
const year = new Date().getFullYear() + 1;
const june12 = `${year}-06-12T23:00:00Z`;
const label = (iso) =>
  new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'America/New_York',
  }).format(new Date(iso));

try {
  assert.equal(await titleOf({ host: 'Deb' }), 'Deb’s meetup', 'host only');
  assert.equal(await titleOf({ host: 'Deb', time: june12 }), `Deb’s meetup · ${label(june12)}`, 'host and date');
  assert.equal(await titleOf({ time: june12 }), `Let’s meet up · ${label(june12)}`, 'date only');
  assert.equal(await titleOf(), 'Let’s meet up', 'nothing filled in');
  assert.equal(await titleOf({ title: 'Ramen', host: 'Deb', time: june12 }), 'Ramen', 'a typed name wins');

  const shanghai = { ...NEW_YORK, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' };
  assert.equal(await titleOf({ host: '小明' }, shanghai), '小明发起的见面', 'host only, in Chinese');

  // Moving the meetup moves the date in its name.
  {
    const { page, context } = await start({ host: 'Deb', time: june12 });
    await page.waitForURL('**/meet/**');
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByText('Edit Event', { exact: true }).click();
    await page.locator('#event-date').fill(`${year}-06-20`);
    const saved = page.waitForResponse((r) => r.request().method() === 'PATCH' && /\/api\/events\//.test(r.url()));
    await page.getByRole('button', { name: 'Save Changes' }).click();
    const event = await (await saved).json();
    assert.equal(event.title, `Deb’s meetup · ${label(`${year}-06-20T23:00:00Z`)}`, 'after a reschedule');
    await context.close();
  }
  console.log('specific-default-title: pass');
} finally {
  await browser.close();
}

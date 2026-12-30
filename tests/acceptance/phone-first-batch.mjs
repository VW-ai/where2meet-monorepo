// Acceptance: the first batch of phone fixes from the 2026-12-30 walkthrough of the meeting flow.
// Run with the app up and Google answered locally, so locking a place works without billed calls:
//   NODE_OPTIONS="--import $PWD/.claude/skills/verify-where2meet/scripts/google-stub.mjs" \
//     .claude/skills/verify-where2meet/scripts/up.sh
//   node tests/acceptance/phone-first-batch.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.W2M_PLAYWRIGHT ?? '/tmp/verify-where2meet/tools/node_modules/playwright');
const web = `http://localhost:${process.env.W2M_WEB_PORT ?? 3001}`;
const api = `http://localhost:${process.env.W2M_API_PORT ?? 3000}/api/events`;
const PASSWORD = `test-${Math.random().toString(36).slice(2)}A1`;
const TITLE = 'Coffee Saturday';
const LOSE = 'Sign in or you could lose this meetup';
const WHEN = 'When are you meeting?';

const browser = await chromium.launch(process.env.W2M_CHANNEL ? { channel: process.env.W2M_CHANNEL } : {});

async function call(method, path, body, token) {
  const response = await fetch(`${api}${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  assert.ok(response.ok, `${method} ${path}: ${response.status}`);
  return response.json();
}

/** A meeting with the organizer and one friend, both with a start. */
async function plan({ time = false } = {}) {
  const meetingTime = new Date(Date.now() + 3 * 86_400_000).toISOString();
  const event = await call('POST', '', {
    title: TITLE,
    mapProvider: 'google',
    ...(time && { meetingTime, meetingTimeZone: 'America/New_York' }),
  });
  const { id, participantToken: token, organizerParticipantId: me } = event;
  await call('PATCH', `/${id}/participants/${me}`, { name: 'Sam', address: 'Union Square, New York' }, token);
  await call('POST', `/${id}/participants`, { name: 'Peggy', address: 'Bryant Park, New York', travelMode: 'driving' }, token);
  return { id, storage: { [`organizer_token_${id}`]: token, [`organizer_participant_id_${id}`]: me } };
}

async function open(storage = {}, width = 390) {
  const context = await browser.newContext({
    viewport: { width, height: 700 },
    isMobile: true,
    hasTouch: true,
    timezoneId: 'America/New_York',
  });
  await context.addInitScript((items) => {
    for (const [key, value] of Object.entries(items)) {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
    }
  }, storage);
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  return page;
}

const visit = (page, id) => page.goto(`${web}/meet/${id}`, { waitUntil: 'domcontentloaded' });
const roster = (page) => page.getByRole('heading', { name: "Who's coming?" });
const slider = (page) => page.getByRole('button', { name: /^Lock in / });
const ticket = (page) => page.getByRole('dialog', { name: TITLE });
const dialogs = (page) => page.getByRole('dialog').filter({ visible: true });
const saved = (id) => call('GET', `/${id}`);

async function places(page) {
  await page.getByRole('button', { name: 'See places near everyone' }).click();
  await slider(page).waitFor();
}

/** Keyboard locking is the same action as the slide, without a gesture to simulate. */
const lock = (page) => slider(page).press('Enter');

const clipped = (locator) =>
  locator.evaluateAll((elements) =>
    elements.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent)
  );

const journeys = {
  async 'nothing wraps or is cut off on narrow phones'() {
    const { id, storage } = await plan({ time: true });
    const recents = ['Ana', 'Ben', 'Cleo'].map((name) => ({ name, address: 'Times Square, New York' }));
    for (const width of [320, 335, 390]) {
      const page = await open({ ...storage, 'w2m-recent-people': JSON.stringify(recents) }, width);
      await visit(page, id);
      const add = page.getByRole('button', { name: 'Add someone' });
      await add.waitFor();
      await page.getByRole('button', { name: /Ana/ }).waitFor();
      const lines = await add.evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el.lastChild);
        return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
      });
      assert.equal(lines, 1, `${width}px: "Add someone" is on one line`);
      assert.deepEqual(await clipped(add), [], `${width}px: "Add someone" fits its button`);
      await places(page);
      assert.deepEqual(await clipped(page.locator('.pp-slide-text')), [], `${width}px: slide text fits`);
      assert.deepEqual(await clipped(page.locator('.pp-category')), [], `${width}px: categories fit`);
      await page.context().close();
    }
  },

  async 'a travel mode is saved by the tap'() {
    const { id, storage } = await plan({ time: true });
    const page = await open(storage);
    await visit(page, id);
    const peggy = page.getByRole('button', { name: /Peggy/ }).filter({ hasText: 'Bryant Park' });
    await peggy.click();
    await page.getByRole('button', { name: 'Transit', exact: true }).click();
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await peggy.click();
    const transit = page.getByRole('button', { name: 'Transit', exact: true });
    assert.equal(await transit.getAttribute('aria-pressed'), 'true', 'Transit is still chosen');
    await page.waitForTimeout(800);
    const person = (await saved(id)).participants.find(({ name }) => name === 'Peggy');
    assert.equal(person.travelMode, 'transit', 'and saved');
  },

  async 'back goes to the people first, and never to a blank create page'() {
    const page = await open();
    await page.goto(web, { waitUntil: 'domcontentloaded' });
    await page.goto(`${web}/create`, { waitUntil: 'networkidle' });
    await page.getByRole('textbox', { name: 'Meetup name' }).fill(TITLE);
    await page.getByRole('textbox', { name: 'Your name' }).fill('Sam');
    await page.getByRole('combobox').first().fill('Times Square, New York');
    await page.getByRole('option').first().click();
    await page.getByRole('button', { name: 'Start and share the link' }).click();
    await page.waitForURL(/\/meet\/evt_/, { waitUntil: 'commit' });
    const id = page.url().match(/evt_[^/?#]+/)[0];
    await roster(page).waitFor();
    const token = await page.evaluate((key) => localStorage.getItem(key), `organizer_token_${id}`);
    await call('POST', `/${id}/participants`, { name: 'Peggy', address: 'Bryant Park, New York' }, token);
    await page.reload({ waitUntil: 'domcontentloaded' });

    await places(page);
    await page.goBack();
    await roster(page).waitFor();
    assert.match(page.url(), /\/meet\//, 'back from the places stays in the meeting');

    await page.getByRole('button', { name: 'Back to places' }).click();
    await slider(page).waitFor();
    await page.getByText('People', { exact: true }).click();
    await roster(page).waitFor();

    await page.goBack();
    await page.waitForURL((url) => !url.pathname.startsWith('/meet/'));
    assert.notEqual(new URL(page.url()).pathname, '/create', 'back from the people is not the create page');

    await page.goto(`${web}/create`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: new RegExp(TITLE) }).click();
    await page.waitForURL(new RegExp(id));
  },

  async 'signed out, locking asks for the time once, warns, and shows one full ticket'() {
    const { id, storage } = await plan();
    const page = await open(storage);
    await visit(page, id);
    await places(page);
    await lock(page);
    await page.getByRole('dialog', { name: WHEN }).getByRole('button', { name: 'Done' }).click();
    const warning = page.getByRole('dialog', { name: LOSE });
    await warning.waitFor();
    const event = await saved(id);
    assert.ok(event.publishedAt, 'the place is locked before the warning');
    assert.ok(event.meetingTime, 'with the time');
    await page.waitForTimeout(500);
    assert.equal(await dialogs(page).count(), 1, 'the warning comes alone');
    await warning.getByRole('button', { name: 'Not now' }).click();
    await ticket(page).waitFor();
    assert.equal(await dialogs(page).count(), 1, 'one ticket');
    assert.match(await ticket(page).innerText(), /WHEN\s+\S+.*\d/, 'the ticket says when');
    await ticket(page).getByRole('button', { name: 'Close' }).click();
    await page.waitForTimeout(500);
    assert.equal(await dialogs(page).count(), 0, 'and no second ticket under it');

    // Change place after a reload searches again instead of showing an empty list.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Change place' }).click();
    await page.locator('.pp-card').first().waitFor();
  },

  async 'deciding the time later still locks, and is not asked twice'() {
    const { id, storage } = await plan();
    const page = await open(storage);
    await visit(page, id);
    await places(page);
    await lock(page);
    await page.getByRole('dialog', { name: WHEN }).getByRole('button', { name: 'Decide later' }).click();
    await page.getByRole('dialog', { name: LOSE }).getByRole('button', { name: 'Not now' }).click();
    assert.match(await ticket(page).innerText(), /To be decided/, 'the ticket does not leave the time blank');
    await ticket(page).getByRole('button', { name: 'Close' }).click();
    await page.getByRole('button', { name: 'Change place' }).click();
    await lock(page);
    await page.getByRole('dialog', { name: LOSE }).waitFor();
    assert.equal(await page.getByRole('dialog', { name: WHEN }).count(), 0, 'not asked again');
  },

  async 'the time can be added from the top bar'() {
    const { id, storage } = await plan();
    const page = await open(storage);
    await visit(page, id);
    await page.getByRole('button', { name: /Add a time/ }).click();
    await page.getByRole('dialog', { name: WHEN }).getByRole('button', { name: 'Done' }).click();
    await page.getByRole('button', { name: /Add a time/ }).waitFor({ state: 'detached' });
    assert.ok((await saved(id)).meetingTime, 'the time is saved');
  },

  async 'signing up from the warning saves the meetup and then shows the ticket'() {
    const { id, storage } = await plan({ time: true });
    const page = await open(storage);
    await visit(page, id);
    await places(page);
    await lock(page);
    await page.getByRole('dialog', { name: LOSE }).getByRole('link', { name: 'Use email instead' }).click();
    await page.waitForURL(/\/auth\/signup/, { waitUntil: 'commit' });
    await page.fill('#name', 'Sam');
    await page.fill('#email', `sam-${Date.now()}@example.test`);
    await page.fill('#password', PASSWORD);
    await page.fill('#confirmPassword', PASSWORD);
    await page.locator('button[type=submit]').click();
    await page.waitForURL(/\/meet\/evt_/, { waitUntil: 'commit' });
    await ticket(page).waitFor();
    assert.equal(await dialogs(page).count(), 1, 'only the ticket');

    // Signed in, locking goes straight to the ticket.
    await ticket(page).getByRole('button', { name: 'Close' }).click();
    await page.getByRole('button', { name: 'Change place' }).click();
    await lock(page);
    await ticket(page).waitFor();
    assert.equal(await page.getByRole('dialog', { name: LOSE }).count(), 0, 'no warning when signed in');

    await page.goto(`${web}/dashboard`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: TITLE }).waitFor();
  },

  async 'a friend looking around can like by joining'() {
    const { id } = await plan({ time: true });
    const page = await open();
    await visit(page, id);
    await page.getByRole('dialog').getByRole('button', { name: 'Just look around' }).click();
    await page.getByRole('button', { name: 'See places near everyone' }).click();
    const heart = page.locator('.pp-card').first().getByRole('button', { name: /^Like / });
    const name = (await heart.getAttribute('aria-label')).replace('Like ', '');
    await heart.click();
    await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Mia');
    await page.getByRole('textbox', { name: 'Starting from' }).fill('Times Square, New York');
    await page.locator('.pp-suggestion', { hasText: 'Times Square' }).first().click();
    await page.getByRole('button', { name: `Remove like from ${name}` }).first().waitFor();
    assert.ok((await saved(id)).participants.some((person) => person.name === 'Mia'), 'Mia joined');
  },
};

try {
  const only = process.argv[2];
  const chosen = Object.entries(journeys).filter(([name]) => !only || name.includes(only));
  let failed = 0;
  for (const [name, run] of chosen) {
    try {
      await run();
      console.log(`pass  ${name}`);
    } catch (error) {
      failed += 1;
      console.error(`FAIL  ${name}\n      ${String(error.message ?? error).split('\n')[0]}`);
      const at = String(error.stack).match(/phone-first-batch\.mjs:(\d+)/);
      if (at) console.error(`      at line ${at[1]}`);
    }
    await Promise.all(browser.contexts().map((context) => context.close()));
  }
  assert.equal(failed, 0, `${failed} journey(s) failed`);
  console.log('phone-first-batch: pass');
} finally {
  await browser.close();
}

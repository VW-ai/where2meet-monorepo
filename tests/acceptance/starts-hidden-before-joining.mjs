// Acceptance: someone who has the link but has not joined sees the area each person starts
// from, never the address or the exact point. Joining shows the full starts.
// Run with the app up:  node tests/acceptance/starts-hidden-before-joining.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.W2M_PLAYWRIGHT ?? '/tmp/verify-where2meet/tools/node_modules/playwright');
const web = `http://localhost:${process.env.W2M_WEB_PORT ?? 3001}`;
const api = `http://localhost:${process.env.W2M_API_PORT ?? 3000}/api/events`;
const HOME = '350 5th Ave, New York';
const STREET = /350 (5th|Fifth)/i;

async function call(method, path, body, token) {
  const response = await fetch(`${api}${path}`, {
    method,
    headers: {
      ...(body && { 'content-type': 'application/json' }),
      ...(token && { authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  assert.ok(response.ok, `${method} ${path}: ${response.status}`);
  return response.json();
}

/** Sam organizes, and has added Peggy with her home address. */
async function plan() {
  const event = await call('POST', '', { title: 'Coffee Saturday', mapProvider: 'google' });
  const { id, participantToken: token, organizerParticipantId: me } = event;
  await call('PATCH', `/${id}/participants/${me}`, { name: 'Sam', address: 'Union Square, New York' }, token);
  const peggy = await call('POST', `/${id}/participants`, { name: 'Peggy', address: HOME, travelMode: 'driving' }, token);
  return { id, token, me, peggy };
}

const peggyIn = (event) => event.participants.find((person) => person.name === 'Peggy');
const metersBetween = (a, b) =>
  Math.hypot((a.lat - b.lat) * 111_000, (a.lng - b.lng) * 111_000 * Math.cos((a.lat * Math.PI) / 180));

const browser = await chromium.launch(process.env.W2M_CHANNEL ? { channel: process.env.W2M_CHANNEL } : {});

async function open(id, storage = {}, viewport = { width: 390, height: 780 }) {
  const phone = viewport.width < 768;
  const context = await browser.newContext({ viewport, isMobile: phone, hasTouch: phone });
  await context.addInitScript((items) => {
    for (const [key, value] of Object.entries(items)) {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
    }
  }, storage);
  const page = await context.newPage();
  page.setDefaultTimeout(45_000);
  await page.goto(`${web}/meet/${id}`, { waitUntil: 'domcontentloaded' });
  return page;
}

const journeys = {
  async 'the API gives a visitor the area only'() {
    const { id, peggy } = await plan();
    for (const token of [undefined, 'pt_not_a_real_token']) {
      const event = await call('GET', `/${id}`, undefined, token);
      const seen = peggyIn(event);
      assert.doesNotMatch(JSON.stringify(event), STREET);
      assert.notDeepEqual(seen.location, peggy.location, 'the exact point is hidden');
      const off = metersBetween(seen.location, peggy.location);
      assert.ok(off < 1_000, `the point stays in the area, ${Math.round(off)} m away`);
      assert.deepEqual(peggyIn(await call('GET', `/${id}`)).location, seen.location, 'asking again reveals nothing new');
    }
  },

  async 'the meeting circle does not give a lone person away'() {
    const event = await call('POST', '', { title: 'Coffee Saturday', mapProvider: 'google' });
    const { id, participantToken: token, organizerParticipantId: me } = event;
    const sam = await call('PATCH', `/${id}/participants/${me}`, { name: 'Sam', address: HOME }, token);
    assert.notDeepEqual((await call('GET', `/${id}/mec`)).center, sam.location);
  },

  async 'the organizer and anyone who joined get the full start from the API'() {
    const { id, token, peggy } = await plan();
    const mia = await call('POST', `/${id}/participants`, { name: 'Mia', address: 'Times Square, New York' });
    for (const member of [token, mia.participantToken]) {
      const seen = peggyIn(await call('GET', `/${id}`, undefined, member));
      assert.equal(seen.address, HOME);
      assert.deepEqual(seen.location, peggy.location);
    }
  },

  async 'on a phone, a visitor sees the area, and the address after joining'() {
    const { id } = await plan();
    const page = await open(id);
    await page.getByRole('dialog').getByRole('button', { name: 'Just look around' }).click();
    const row = page.locator('.pp-row', { hasText: 'Peggy' });
    await row.waitFor();
    const from = await row.locator('small').innerText();
    assert.doesNotMatch(from, STREET);
    assert.doesNotMatch(from, /no start/i, 'the row does not claim she has no start');
    await page.getByRole('button', { name: /^Join/ }).first().click();
    await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Mia');
    await page.getByRole('textbox', { name: 'Starting from' }).fill('Times Square, New York');
    await page.locator('.pp-suggestion', { hasText: 'Times Square' }).first().click();
    await row.getByText(HOME).waitFor();
  },

  async 'the organizer still sees every address after a reload'() {
    const { id, token, me } = await plan();
    const page = await open(id, { [`organizer_token_${id}`]: token, [`organizer_participant_id_${id}`]: me });
    const row = page.locator('.pp-row', { hasText: 'Peggy' });
    await row.getByText(HOME).waitFor();
    await page.reload();
    await row.getByText(HOME).waitFor();
  },

  async 'on a computer, a visitor never sees the street'() {
    const { id } = await plan();
    const page = await open(id, {}, { width: 1280, height: 800 });
    await page.getByRole('dialog').getByRole('button', { name: 'Just look around' }).click();
    await page.getByText('Peggy').first().waitFor();
    assert.doesNotMatch(await page.locator('body').innerText(), STREET);
  },
};

try {
  const only = process.argv[2];
  let failed = 0;
  for (const [name, run] of Object.entries(journeys)) {
    if (only && !name.includes(only)) continue;
    try {
      await run();
      console.log(`pass  ${name}`);
    } catch (error) {
      failed += 1;
      console.error(`FAIL  ${name}\n      ${String(error.message ?? error).split('\n')[0]}`);
    }
    await Promise.all(browser.contexts().map((context) => context.close()));
  }
  assert.equal(failed, 0, `${failed} journey(s) failed`);
  console.log('starts-hidden-before-joining: pass');
} finally {
  await browser.close();
}

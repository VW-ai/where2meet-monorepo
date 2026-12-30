// Acceptance: signed out, the second search blurs every place photo, and signing in from a blurred
// photo clears them and keeps both the organizer and a friend in the plan.
// Run with the app up (.claude/skills/verify-where2meet/scripts/up.sh):
//   node tests/acceptance/photos-blur-on-second-search.mjs
// Venue searches are answered here with made-up places, so nothing is billed.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.W2M_PLAYWRIGHT ?? '/tmp/verify-where2meet/tools/node_modules/playwright');
const web = `http://localhost:${process.env.W2M_WEB_PORT ?? 3001}`;
const PHOTO = `${web}/blog/images/sawada-coffee-counter-green-street-west-loop.jpg`;
const PASSWORD = `test-${Math.random().toString(36).slice(2)}A1`;
const DESKTOP = { viewport: { width: 1280, height: 900 } };
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

const venuesFor = (kind) =>
  [0, 1, 2, 3].map((i) => ({
    id: `stub-${kind}-${i}`,
    name: `${kind} place ${i}`,
    address: `${10 + i} W 40th St, New York`,
    location: { lat: 40.752 + i * 0.002, lng: -73.988 + i * 0.002 },
    types: ['cafe'],
    rating: 4.5,
    userRatingsTotal: 100,
    priceLevel: 2,
    openNow: true,
    photoUrl: `${PHOTO}?${kind}`,
  }));

const browser = await chromium.launch(process.env.W2M_CHANNEL ? { channel: process.env.W2M_CHANNEL } : {});

async function open(options, storage = {}) {
  const context = await browser.newContext(options);
  await context.addInitScript((items) => {
    const seeded = {
      'tutorial-storage': JSON.stringify({ state: { hasSeenOrganizerTutorial: true }, version: 0 }),
      ...items,
    };
    for (const [key, value] of Object.entries(seeded)) {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
    }
  }, storage);
  await context.route('**/api/venues/**', (route) => {
    const request = route.request();
    const headers = {
      'access-control-allow-origin': web,
      'access-control-allow-credentials': 'true',
      'access-control-allow-headers': 'content-type,authorization,x-session-id',
    };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (!request.url().includes('/search')) return route.fulfill({ status: 404, headers, json: {} });
    const body = request.postDataJSON();
    const kind = body.query ?? body.categories?.[0] ?? 'any';
    const venues = venuesFor(kind);
    return route.fulfill({
      headers,
      json: { venues, totalResults: venues.length, searchCenter: { lat: 40.755, lng: -73.985 } },
    });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(45_000);
  return page;
}

const locked = (page) => page.locator('[data-photo-locked]');
const photos = (page) => page.locator(`img[src^="${PHOTO}"]`);
const search = async (page, name) => {
  await page.getByRole('banner').getByRole('button', { name, exact: true }).click();
  await page.getByText(new RegExp(`^${name} place 0`, 'i')).first().waitFor();
  await page.waitForTimeout(300);
};

async function createPlan(page) {
  await page.goto(`${web}/create`, { waitUntil: 'networkidle' });
  await page.getByRole('textbox', { name: 'Meetup name' }).fill('Coffee Saturday');
  await page.getByRole('textbox', { name: 'Your name' }).fill('Sam');
  await page.getByRole('combobox').first().fill('Times Square, New York');
  await page.getByRole('option').first().click();
  await page.getByRole('button', { name: 'Start and share the link' }).click();
  await page.waitForURL(/\/meet\/evt_/, { waitUntil: 'commit' });
  await page.waitForTimeout(2500);
  await page.keyboard.press('Escape');
  return page.url().match(/evt_[^/?#]+/)[0];
}

async function joinPlan(page, id) {
  await page.goto(`${web}/meet/${id}`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('dialog').getByRole('button', { name: 'Join this plan' }).click();
  const form = page.getByRole('form', { name: 'Join the plan' });
  await form.getByRole('textbox', { name: 'Your name' }).fill('Mia');
  await form.getByRole('combobox', { name: 'Where are you coming from?' }).fill('Union Square, New York');
  await page.getByRole('listbox').getByRole('option').first().click();
  await form.getByRole('button', { name: 'Join plan' }).click();
  await form.waitFor({ state: 'detached' });
}

async function openSignIn(page) {
  await locked(page).first().click();
  const dialog = page.getByRole('dialog', { name: 'Sign in to keep looking' });
  await dialog.waitFor();
  // The dialog ignores the second tap of a double-tap, which is faster than a person choosing
  await page.waitForTimeout(500);
  return dialog;
}

async function signUpFromPhoto(page, name) {
  const dialog = await openSignIn(page);
  await dialog.getByRole('link', { name: 'Use email instead' }).click();
  await page.waitForURL(/\/auth\/signup/, { waitUntil: 'commit' });
  await page.fill('#name', name);
  await page.fill('#email', `${name.toLowerCase()}-${Date.now()}@example.test`);
  await page.fill('#password', PASSWORD);
  await page.fill('#confirmPassword', PASSWORD);
  await page.locator('button[type=submit]').click();
  await page.waitForURL(/\/meet\/evt_/, { waitUntil: 'commit' });
  await page.waitForTimeout(1500);
}

async function dashboardText(page) {
  await page.goto(`${web}/dashboard`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Coffee Saturday' }).or(page.getByText('No meetings yet')).first().waitFor();
  await page.waitForTimeout(500);
  return page.locator('main').innerText();
}

try {
  const host = await open(DESKTOP);
  const id = await createPlan(host);
  const tokens = await host.evaluate(() =>
    Object.fromEntries(Object.entries(localStorage).filter(([key]) => /^organizer_/.test(key)))
  );

  const organizer = async () => {
    // The first search is free, and two likes no longer bring up a prompt on their own.
    await search(host, 'Cafe');
    assert.equal(await locked(host).count(), 0, 'first search: photos are clear');
    for (const i of [0, 1]) {
      await host.locator('button[aria-pressed]', { hasText: `place ${i}` }).first().click();
      await host.getByRole('button', { name: 'Like', exact: true }).click();
      await host.getByRole('button', { name: /^Liked/ }).waitFor();
    }
    await host.waitForTimeout(2000);
    assert.equal(await host.getByRole('dialog', { name: /plan|Sign in/ }).count(), 0, 'no prompt by itself');

    // The same search again is not a second search.
    await search(host, 'Cafe');
    assert.equal(await locked(host).count(), 0, 'same search again: photos are clear');

    await search(host, 'Bar');
    assert.ok((await locked(host).count()) > 0, 'second search: photos blur');
    assert.equal(await locked(host).count(), await photos(host).count(), 'every place photo blurs');

    // Not now closes the dialog, leaves the blur, and leaves the rest of the page usable.
    const dialog = await openSignIn(host);
    await dialog.getByRole('button', { name: 'Not now' }).click();
    await dialog.waitFor({ state: 'detached' });
    assert.ok((await locked(host).count()) > 0, 'photos stay blurred after Not now');
    await host.locator('button[aria-pressed]', { hasText: 'place 2' }).first().click({ position: { x: 150, y: 20 } });
    await host.getByRole('button', { name: 'Sign in to see photos' }).waitFor();

    // A reload does not reset it.
    await host.reload({ waitUntil: 'domcontentloaded' });
    await search(host, 'Bar');
    assert.ok((await locked(host).count()) > 0, 'photos stay blurred after a reload');

    await signUpFromPhoto(host, 'Sam');
    await search(host, 'Bar');
    assert.equal(await locked(host).count(), 0, 'signed in: photos are clear');
    assert.ok(await host.getByRole('banner').getByText('Organizer').isVisible(), 'still the organizer');
    const dashboard = await dashboardText(host);
    assert.match(dashboard, /Coffee Saturday/, 'the plan is on the account');
    assert.doesNotMatch(dashboard, /saved yet/, 'and not offered for saving again');
  };

  const friend = async () => {
    const guest = await open(DESKTOP);
    await joinPlan(guest, id);
    await search(guest, 'Cafe');
    await search(guest, 'Bar');
    await signUpFromPhoto(guest, 'Mia');
    await search(guest, 'Bar');
    assert.equal(await locked(guest).count(), 0, 'friend signed in: photos are clear');
    assert.equal(await guest.getByRole('button', { name: /Join/ }).count(), 0, 'friend is still in the plan');
    assert.match(await dashboardText(guest), /Coffee Saturday/, "the plan is on the friend's account");
  };

  const phone = async () => {
    const page = await open(PHONE, tokens);
    await page.goto(`${web}/meet/${id}`, { waitUntil: 'domcontentloaded' });
    // The page searches by itself when the places open. That one is not the person's search.
    await page.getByRole('button', { name: 'See places near everyone' }).click();
    await photos(page).first().waitFor();
    await page.getByRole('button', { name: 'Food', exact: true }).click();
    await page.waitForTimeout(1200);
    assert.equal(await locked(page).count(), 0, 'phone: first search is clear');
    await page.getByRole('button', { name: 'Drinks', exact: true }).click();
    await page.waitForTimeout(1200);
    assert.ok((await locked(page).count()) > 0, 'phone: second search blurs');
    await page.locator('[data-current] [data-photo-locked]').first().click();
    await page.getByRole('dialog', { name: 'Sign in to keep looking' }).waitFor();
  };

  // The phone page offers places once two people have a starting point, so the friend joins first.
  const results = await Promise.allSettled([organizer(), friend().finally(phone)]);
  const failures = results.filter((result) => result.status === 'rejected').map((result) => result.reason);
  for (const failure of failures) console.error(failure.message ?? failure);
  assert.equal(failures.length, 0, `${failures.length} journey(s) failed`);
  console.log('photos-blur-on-second-search: pass');
} finally {
  await browser.close();
}

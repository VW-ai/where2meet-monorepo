// Acceptance: on a phone the create page's date picker is a bottom sheet; on a desktop it stays a popover.
// Run with the app up (.claude/skills/verify-where2meet/scripts/up.sh): node tests/acceptance/create-date-sheet.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.W2M_PLAYWRIGHT ?? '/tmp/verify-where2meet/tools/node_modules/playwright');
const web = `http://localhost:${process.env.W2M_WEB_PORT ?? 3001}`;

async function openPicker(browser, viewport, extra = {}) {
  const page = await browser.newPage({ viewport, ...extra });
  await page.goto(`${web}/create`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /Pick a date/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Choose a date and time' });
  await dialog.waitFor();
  return { page, dialog };
}

const browser = await chromium.launch();
try {
  // Phone: a sheet across the bottom of the screen, picked in one go and closed with Done.
  {
    const viewport = { width: 390, height: 844 };
    const { page, dialog } = await openPicker(browser, viewport, { isMobile: true, hasTouch: true });
    const box = await dialog.boundingBox();
    assert.ok(Math.abs(box.y + box.height - viewport.height) <= 2, 'sheet sits on the bottom edge');
    assert.ok(box.x <= 1 && box.width >= viewport.width - 2, 'sheet spans the full width');

    await dialog.getByRole('button', { name: 'Go to the Next Month' }).click();
    await dialog.getByRole('gridcell').getByRole('button').and(page.locator(':not([disabled])')).first().click();
    await dialog.getByRole('button', { name: '7:30 PM', exact: true }).click();
    assert.ok(await dialog.isVisible(), 'picking a time keeps the sheet open until Done');
    await dialog.getByRole('button', { name: 'Done' }).click();
    await dialog.waitFor({ state: 'hidden' });
    await page.getByRole('button', { name: /· 7:30 PM/ }).waitFor();
    await page.close();
  }

  // Desktop: still a popover next to the field, closed by picking a time.
  {
    const { page, dialog } = await openPicker(browser, { width: 1280, height: 900 });
    const box = await dialog.boundingBox();
    assert.ok(box.width < 700, 'desktop keeps the compact popover');
    assert.equal(await dialog.getByRole('button', { name: 'Done' }).count(), 0, 'no Done button on desktop');
    await dialog.getByRole('button', { name: 'Go to the Next Month' }).click();
    await dialog.getByRole('gridcell').getByRole('button').and(page.locator(':not([disabled])')).first().click();
    await dialog.getByRole('button', { name: '6:00 PM', exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
    await page.getByRole('button', { name: /· 6:00 PM/ }).waitFor();
    await page.close();
  }
  console.log('create-date-sheet: pass');
} finally {
  await browser.close();
}

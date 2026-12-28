import assert from 'node:assert/strict';
import path from 'node:path';
import { chromium } from '@playwright/test';

// Exercise only static output. Never fetch external embeds or touch the system clipboard.
const root = path.resolve('dist');
const origin = 'http://127.0.0.1:5483';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const file = path.resolve(
      root,
      '.' + decodeURIComponent(url.pathname),
      url.pathname.endsWith('/') ? 'index.html' : '',
    );
    if (!file.startsWith(root + path.sep)) return route.abort();
    return route.fulfill({ path: file });
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (value) => {
          window.copied = value;
        },
      },
    });
  });
  async function visit(route) {
    await page.goto(origin + route);
    await page.evaluate(() => document.fonts.ready);
  }
  const visible = (selector) => page.locator(selector).first().waitFor({ state: 'visible' });
  await visit('/404.html');
  for (const href of ['/', '/notes/']) await visible('main a[href="' + href + '"]');

  await visit('/search/?q=RoPE');
  const search = page.locator('[data-archive-search]');
  const results = page.locator('[data-search-record]:visible');
  const top = results.first();
  assert.equal(await top.getAttribute('data-id'), 'rope');
  const ids = await results.evaluateAll((items) => items.map((item) => item.dataset.id));
  assert.ok(ids.includes('attention-is-all-you-need'), 'Missing RoPE reference in body');
  assert.ok(!ids.includes('supervlad'), 'RoPE matched inside improper');
  const indexed = await page
    .locator('[data-search-record]')
    .evaluateAll((items) => items.map((item) => item.dataset.searchText).join('\n'));
  assert.doesNotMatch(indexed, /\{\{<\s*\/?(?:notice|sidenote|poem)|\$\$|\\frac\{/);
  await search.fill('RoPE 前置数学理论');
  assert.equal(new URL(page.url()).searchParams.get('q'), 'RoPE 前置数学理论');
  assert.equal(await top.getAttribute('data-id'), 'rope');
  await search.fill('前置数学理论');
  await top.locator('.search-match').click();
  await page.waitForFunction(() => {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    return target?.textContent.includes('前置数学理论');
  });
  await page.goBack();
  assert.equal(await search.inputValue(), '前置数学理论');
  await search.fill('RoPE');
  await top.locator('a').first().click();
  await page.locator('.note-jump').click();
  const last = page.locator('.note-toc:popover-open [data-toc-link]').last();
  const fragment = await last.getAttribute('href');
  await last.click();
  await page.waitForFunction(
    (hash) =>
      decodeURIComponent(location.hash) === decodeURIComponent(hash) &&
      document.getElementById(decodeURIComponent(hash.slice(1))) !== null,
    fragment,
  );
  await page.locator('.note-jump').click();
  await visible('.note-toc:popover-open [aria-current]');
  await page.keyboard.press('Escape');
  await page.locator('.note-toc').waitFor({ state: 'hidden' });

  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await visit('/photography/');
    await page.locator('.view-switch [data-view=room]').click();
    const active = page.locator('[data-chapter-panel]:not([hidden]) .plate[data-active]');
    const current = () => active.getAttribute('data-work');
    const first = await current();
    await page.keyboard.press('ArrowRight');
    const second = await current();
    assert.notEqual(first, second);
    const shared = page.url();
    assert.equal(new URL(shared).searchParams.get('work'), second);
    await page.locator('[data-share]').click();
    assert.equal(await page.evaluate(() => window.copied), shared);
    await page.reload();
    await visible('.photo-page[data-view=room]');
    assert.equal(await current(), second);
    await page.locator('[data-chapter]').nth(1).click();
    await page.goBack();
    assert.equal(await current(), second);
    await page.locator('.view-switch [data-view=wall]').click();
    assert.equal(await current(), second);
  }

  await page.setViewportSize({ width: 320, height: 720 });
  const cdp = await page.context().newCDPSession(page);
  for (const standard of [16, 20, 32]) {
    await cdp.send('Page.setFontSizes', { fontSizes: { standard } });
    await visit('/');
    assert.ok(
      await page.locator('.chapter-title').evaluateAll((titles) =>
        titles.every((title) => {
          const rect = title.getBoundingClientRect(),
            box = title.closest('a').getBoundingClientRect();
          return rect.left >= box.left - 1 && rect.right <= box.right + 1;
        }),
      ),
      'Cropped chapter title at ' + standard,
    );
    assert.ok(
      await page
        .locator('.threshold-identity h1,.threshold-footer a,.home-section h2,.writing-brief h3')
        .evaluateAll((items) =>
          items.every((item) => {
            const bounds = item.getBoundingClientRect();
            return bounds.right <= 321 && item.scrollWidth <= item.clientWidth + 1;
          }),
        ),
      'Homepage content clipped at ' + standard,
    );
    await visit('/academic/');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
    await visit('/photography/');
    assert.ok(
      await page
        .locator('.chapter-nav a,.view-switch button')
        .evaluateAll((links) => links.every((link) => link.getBoundingClientRect().right <= 321)),
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    'Archive browser audit passed: navigation, mobile contents, search, gallery state and 320px font scaling.',
  );
} finally {
  await browser.close();
}

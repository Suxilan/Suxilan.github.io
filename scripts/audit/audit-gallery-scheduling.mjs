import { chromium, webkit, devices } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const base = process.env.GALLERY_TEST_URL || 'http://127.0.0.1:4382';
for (const [name, engine] of [
  ['chromium', chromium],
  ['webkit', webkit],
]) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({ ...devices['iPhone 13'] });
    page.setDefaultTimeout(15000);
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    const requests = [];
    const failures = [];
    page.on('requestfailed', (request) => failures.push(request.url()));
    await page.route('**/images/gallery/hd/**', async (route) => {
      const url = route.request().url();
      requests.push(url);
      await gate;
      await route
        .fulfill({
          contentType: 'image/webp',
          body: await readFile('astro-public' + new URL(url).pathname),
        })
        .catch((error) => console.log(name, 'held response:', error.message));
    });
    // WebKit can defer navigation milestones behind an intercepted fetch.
    // Observe the rendered base image instead while deliberately holding HD.
    await page.goto(base + '/photography/', { waitUntil: 'commit' });
    const first = page.locator('[data-chapter-panel="Horizons"] [data-progressive]').first();
    const hd = await first.getAttribute('data-hd');
    await page.waitForFunction(() => document.querySelector('[data-base-ready]'));
    await page.waitForTimeout(200);
    assert.ok(
      requests.some((url) => url.endsWith(hd)),
      'First frame starts HD',
    );
    await page.evaluate(() =>
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }),
    );
    await page.waitForTimeout(250);
    await first.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForTimeout(250);
    assert.equal(requests.filter((url) => url.endsWith(hd)).length, 1, 'No duplicate on return');
    assert.ok(!failures.some((url) => url.endsWith(hd)), 'Wall scroll must not abort HD');
    release();
    await page
      .waitForFunction(() =>
        document
          .querySelector('[data-chapter-panel="Horizons"] [data-progressive]')
          ?.hasAttribute('data-hd-ready'),
      )
      .catch(async (error) => {
        console.log(
          name,
          { requests, failures },
          await first.evaluate((el) => ({ html: el.outerHTML.slice(-600), state: el.dataset })),
        );
        throw error;
      });
    assert.equal(await first.evaluate((el) => getComputedStyle(el, '::before').filter), 'none');
    await page.close();

    const buffer = await browser.newPage({ ...devices['iPhone 13'] });
    await buffer.goto(base + '/photography/', { waitUntil: 'domcontentloaded' });
    const ahead = buffer.locator(
      '[data-chapter-panel="Horizons"] [data-frame="7"] [data-progressive]',
    );
    const aheadUrl = await ahead.getAttribute('data-hd');
    const preload = buffer.waitForRequest((request) => request.url().endsWith(aheadUrl));
    await ahead.evaluate((el) =>
      window.scrollTo({
        top: scrollY + el.getBoundingClientRect().top - innerHeight - 150,
        behavior: 'instant',
      }),
    );
    await preload;
    assert.ok(
      await ahead.evaluate((el) => el.getBoundingClientRect().top >= innerHeight),
      'HD starts before frame enters viewport',
    );
    await buffer.close();

    const cover = await browser.newPage({ ...devices['iPhone 13'] });
    await cover.addInitScript(() => {
      HTMLImageElement.prototype.decode = () => new Promise(() => {});
    });
    await cover.goto(base + '/', { waitUntil: 'domcontentloaded' });
    await cover.locator('[data-hero][data-cover-state="ready"]').waitFor();
    await cover.locator('.threshold-preview').waitFor({ state: 'detached' });
    console.log(
      `${name}: retained Wall request, single download, ahead-of-viewport HD, no runtime LQIP blur, cover with hanging decode PASS`,
    );
  } finally {
    await browser.close();
  }
}

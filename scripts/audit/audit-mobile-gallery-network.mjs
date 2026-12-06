import { chromium, devices } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch();
try {
  for (const [name, rate, latency] of [
    ['Fast 3G', 200000, 150],
    ['Slow 3G', 50000, 400],
  ]) {
    const context = await browser.newContext({
      ...devices['iPhone 13'],
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();
    const client = await context.newCDPSession(page);
    await client.send('Network.enable');
    await client.send('Network.setCacheDisabled', { cacheDisabled: true });
    await client.send('Network.emulateNetworkConditions', {
      offline: false,
      latency,
      downloadThroughput: rate,
      uploadThroughput: rate,
    });
    await page.route('**/cdn.jsdelivr.net/**', (route) => route.abort());
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    await page.route('**/images/gallery/mobile/**', async (route) => {
      await gate;
      await route.continue();
    });
    const started = Date.now();
    await page.goto(
      new URL('/photography/', process.env.GALLERY_TEST_URL || 'http://127.0.0.1:4382').href,
      { waitUntil: 'domcontentloaded' },
    );
    await page.getByRole('button', { name: 'Room', exact: true }).click();
    const result = await page.evaluate(() => {
      const panel = document.querySelector('[data-chapter-panel="Horizons"]');
      const start = performance.now();
      for (const i of [1, 3, 2, 4]) panel.querySelector(`[data-pick="${i}"]`).click();
      const image = panel.querySelector('[data-frame="4"] .mount img');
      return {
        elapsed: performance.now() - start,
        active: panel.querySelector('.plate[data-active]').dataset.frame,
        pressed: panel.querySelector('[data-pick="4"]').getAttribute('aria-pressed'),
        pending: !image.naturalWidth,
        height: image.closest('.mount').getBoundingClientRect().height,
      };
    });
    assert.equal(result.active, '4');
    assert.equal(result.pressed, 'true');
    assert.equal(result.pending, true);
    assert.ok(result.height > 0);
    await page.waitForTimeout(180);
    assert.equal(await page.locator('.gallery-status').isVisible(), true);
    release();
    await page.waitForFunction(
      () =>
        document.querySelector('[data-chapter-panel="Horizons"] [data-frame="4"] img')
          .naturalWidth > 0,
      null,
      { timeout: 60000 },
    );
    assert.equal(
      await page
        .locator('[data-chapter-panel="Horizons"] .plate[data-active]')
        .getAttribute('data-frame'),
      '4',
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
    );
    console.log(
      JSON.stringify({
        network: name,
        ...result,
        requestedFrameVisibleAfterMs: Date.now() - started,
      }),
    );
    await context.close();
  }
} finally {
  await browser.close();
}

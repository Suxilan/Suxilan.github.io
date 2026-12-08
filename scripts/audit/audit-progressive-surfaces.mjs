import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
const origin = process.env.GALLERY_TEST_URL || 'http://127.0.0.1:4401';
const manifest = JSON.parse(await readFile('src/data/photography-delivery.json', 'utf8'));
await mkdir('artifacts/loading-review', { recursive: true });
const engines = process.argv.includes('--webkit') ? [['webkit', webkit]] : [['chromium', chromium]];
for (const [engineName, engine] of engines) {
  const browser = await engine.launch();
  try {
    for (const width of [1440, 390]) {
      for (const mode of [
        'blocked-hd',
        'normal',
        ...(engineName === 'chromium' ? ['fast-3g', 'slow-3g'] : []),
      ]) {
        const context = await browser.newContext({ viewport: { width, height: 900 } });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        const requests = new Set();
        let maxHd = 0;
        page.on('request', (r) => {
          if (
            r.resourceType() === 'fetch' &&
            (/\/hd\//.test(r.url()) || /cdn.jsdelivr.net/.test(r.url()))
          ) {
            requests.add(r);
            maxHd = Math.max(maxHd, requests.size);
          }
        });
        page.on('requestfinished', (r) => requests.delete(r));
        page.on('requestfailed', (r) => requests.delete(r));
        if (mode.endsWith('3g')) {
          const cdp = await context.newCDPSession(page);
          await cdp.send('Network.enable');
          await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
          await cdp.send('Network.emulateNetworkConditions', {
            offline: false,
            latency: mode === 'slow-3g' ? 400 : 150,
            downloadThroughput: mode === 'slow-3g' ? 50000 : 200000,
            uploadThroughput: 50000,
          });
        }
        await page.route('**/cdn.jsdelivr.net/**', async (r) => {
          if (mode !== 'normal') return r.abort();
          const asset = Object.entries(manifest).find(
            ([url]) => url.split('/').at(-2) === r.request().url().split('/').at(-2),
          )?.[1];
          if (!asset) return r.abort();
          await new Promise((resolve) => setTimeout(resolve, 500));
          await r.fulfill({
            path: 'astro-public/images/gallery/' + asset.file,
            contentType: 'image/webp',
            headers: { 'access-control-allow-origin': '*' },
          });
        });
        if (mode === 'blocked-hd') {
          await page.route('**/images/gallery/hd/**', (r) => r.abort());
          // Original full cover, not the two generated lightweight cover variants.
          await page.route(/\/_astro\/cover-mobile\.[^/]+\.webp$/, (r) =>
            r.request().url().includes('__') ? r.continue() : r.abort(),
          );
        }
        await page.goto(origin + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
        await page.waitForFunction(
          () =>
            document.querySelector('[data-hero]')?.hasAttribute('data-cover-base-ready') ||
            document.querySelector('[data-hero]')?.getAttribute('data-cover-state') === 'ready',
          null,
          { timeout: 60000 },
        );
        if (mode === 'blocked-hd') {
          await page.waitForTimeout(300);
          assert.equal(
            await page.locator('.threshold-fast').evaluate((e) => getComputedStyle(e).opacity),
            '1',
          );
        }
        if (mode === 'normal') {
          await page.waitForFunction(
            () =>
              document.querySelector('[data-hero]')?.getAttribute('data-cover-state') === 'ready',
          );
          await page.waitForTimeout(600);
          assert.equal(
            await page
              .locator('.archive-threshold__media')
              .evaluate((e) => getComputedStyle(e).opacity),
            '1',
          );
          assert.equal(await page.locator('.threshold-fast,.threshold-preview').count(), 0);
        }
        const banner = page.locator('.chapter-link').first();
        await banner.scrollIntoViewIfNeeded();
        await page.waitForFunction(
          () =>
            document
              .querySelector('.chapter-link [data-progressive]')
              ?.hasAttribute('data-base-ready'),
          null,
          { timeout: 60000 },
        );
        await page.waitForTimeout(300);
        const geometry = await banner.evaluate((e) => {
          const outer = e.getBoundingClientRect(),
            image = e.querySelector('.photo-base').getBoundingClientRect();
          return {
            difference: Math.abs(outer.height - image.height),
            opacity: getComputedStyle(e.querySelector('.photo-base')).opacity,
          };
        });
        assert.ok(geometry.difference < 2, JSON.stringify(geometry));
        assert.equal(geometry.opacity, '1');
        if (mode === 'normal')
          await page.waitForFunction(() =>
            document
              .querySelector('.chapter-link [data-progressive]')
              ?.hasAttribute('data-hd-ready'),
          );
        if (mode === 'blocked-hd')
          await banner.screenshot({
            path: `artifacts/loading-review/${engineName}-${width}-banner.png`,
          });
        requests.clear();
        maxHd = 0;
        await page.goto(origin + '/photography/', {
          waitUntil: 'domcontentloaded',
          timeout: 60000,
        });
        const panel = page.locator('[data-chapter-panel="Horizons"]');
        await page.waitForFunction(
          () => document.querySelector('[data-frame="0"] [data-base-ready]'),
          null,
          { timeout: 60000 },
        );
        await page.getByRole('button', { name: 'Room', exact: true }).click();
        const start = Date.now();
        // Dispatch consecutive clicks without waiting for download or animation.
        await panel.evaluate((el) => {
          for (const i of [1, 3, 2]) el.querySelector(`[data-pick="${i}"]`).click();
        });
        assert.equal(await panel.locator('.plate[data-active]').getAttribute('data-frame'), '2');
        const responseMs = Date.now() - start;
        await page.waitForFunction(
          () => document.querySelector('[data-frame="2"] [data-base-ready]'),
          null,
          { timeout: 60000 },
        );
        await page.waitForTimeout(350);
        assert.equal(
          await panel
            .locator('[data-frame="2"] .photo-base')
            .evaluate((e) => getComputedStyle(e).opacity),
          '1',
        );
        if (mode === 'normal')
          await page.waitForFunction(
            () => document.querySelector('[data-frame="2"] [data-hd-ready]'),
            null,
            { timeout: 30000 },
          );
        assert.ok(maxHd <= 2, `HD concurrency ${maxHd}`);
        assert.deepEqual(errors, []);
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
          false,
        );
        console.log(
          JSON.stringify({ engineName, width, mode, responseMs, maxHd, result: 'passed' }),
        );
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
}

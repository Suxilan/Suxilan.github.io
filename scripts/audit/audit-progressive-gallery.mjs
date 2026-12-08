import { chromium, webkit, devices } from 'playwright';
import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';

const base = process.env.GALLERY_TEST_URL || 'http://127.0.0.1:4382';
const manifest = JSON.parse(await readFile('src/data/photography-delivery.json', 'utf8'));
await mkdir('artifacts/progressive-gallery', { recursive: true });
for (const [engineName, engine] of process.argv.includes('--webkit')
  ? [['webkit', webkit]]
  : [['chromium', chromium]]) {
  const browser = await engine.launch();
  try {
    for (const mode of ['blocked', 'fallback', 'normal', 'slow']) {
      if (mode === 'slow' && engineName === 'webkit') continue;
      const context = await browser.newContext({
        ...devices['iPhone 13'],
        viewport: { width: 390, height: 844 },
      });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      let fallbacks = 0;
      let heldHd = false;
      let maxConcurrent = 0;
      const pending = new Set();
      page.on('request', (request) => {
        if (request.url().includes('/hd/') || request.url().includes('cdn.jsdelivr.net/gh/')) {
          pending.add(request);
          maxConcurrent = Math.max(maxConcurrent, pending.size);
        }
      });
      const finished = (request) => pending.delete(request);
      page.on('requestfinished', finished);
      page.on('requestfailed', finished);
      await page.addInitScript(() => {
        window.photoEvents = [];
        new MutationObserver((records) => {
          for (const record of records)
            if (['data-base-ready', 'data-hd-ready'].includes(record.attributeName)) {
              window.photoEvents.push({
                state: record.attributeName,
                frame: record.target.closest('.plate')?.dataset.frame,
                at: performance.now(),
              });
            }
        }).observe(document, { subtree: true, attributes: true });
      });
      if (mode === 'blocked') {
        await page.route('**/images/gallery/**', (route) => route.abort());
        await page.route('**/cdn.jsdelivr.net/**', (route) => route.abort());
      } else if (mode === 'fallback') {
        await page.route('**/images/gallery/hd/**', async (route) => {
          if (!heldHd) {
            heldHd = true;
            await new Promise((resolve) => setTimeout(resolve, 5500));
          }
          await route.abort().catch(() => {});
        });
        await page.route('**/cdn.jsdelivr.net/**', async (route) => {
          const asset = manifest[route.request().url()];
          if (!asset) return route.abort();
          fallbacks++;
          await new Promise((resolve) => setTimeout(resolve, 250));
          await route.fulfill({
            contentType: 'image/webp',
            body: await readFile(`astro-public/images/gallery/${asset.file}`),
            headers: { 'access-control-allow-origin': '*' },
          });
        });
      } else if (mode === 'slow') {
        const client = await context.newCDPSession(page);
        await client.send('Network.enable');
        await client.send('Network.setCacheDisabled', { cacheDisabled: true });
        await client.send('Network.emulateNetworkConditions', {
          offline: false,
          latency: 400,
          downloadThroughput: 50000,
          uploadThroughput: 50000,
        });
        await page.route('**/cdn.jsdelivr.net/**', (route) => route.abort());
      }
      await page.goto(new URL('/photography/', base).href, { waitUntil: 'domcontentloaded' });
      let checked = 0;
      if (mode !== 'slow') {
        for (const chapter of ['Horizons', 'Encounters', 'Footprints']) {
          await page.locator(`[data-chapter="${chapter}"]`).click();
          await page.getByRole('button', { name: 'Wall', exact: true }).click();
          const panel = page.locator(`[data-chapter-panel="${chapter}"]`);
          const count = await panel.locator('.plate').count();
          for (let i = 0; i < count; i++) {
            const photo = panel.locator(`[data-frame="${i}"] [data-progressive]`);
            await photo.scrollIntoViewIfNeeded();
            if (mode === 'blocked') {
              assert.ok(
                await photo.evaluate((el) =>
                  getComputedStyle(el, '::before').backgroundImage.includes(
                    'data:image/webp;base64,',
                  ),
                ),
              );
              assert.ok((await photo.boundingBox()).height > 50);
              await panel
                .locator(`[data-frame="${i}"] [data-photo-retry]`)
                .waitFor({ state: 'visible' });
            } else
              await photo
                .locator('.photo-hd')
                .evaluate(
                  (img) =>
                    new Promise((resolve) =>
                      img.complete && img.naturalWidth
                        ? resolve()
                        : img.addEventListener('load', resolve, { once: true }),
                    ),
                );
            checked++;
          }
          await page.getByRole('button', { name: 'Room', exact: true }).click();
          for (let i = 0; i < count; i++) {
            await panel.locator(`[data-pick="${i}"]`).click();
            assert.equal(
              await panel.locator('.plate[data-active]').getAttribute('data-frame'),
              String(i),
            );
          }
        }
      } else {
        await page.waitForFunction(
          () => document.querySelector('[data-progressive][data-base-ready]'),
          null,
          { timeout: 60000 },
        );
        await page.waitForTimeout(12000);
        const stages = await page
          .locator('[data-chapter-panel="Horizons"] [data-progressive]')
          .evaluateAll((els) =>
            els
              .filter(
                (el) =>
                  el.getBoundingClientRect().top < innerHeight &&
                  el.getBoundingClientRect().bottom > 0,
              )
              .map((el) => ({
                fast: el.hasAttribute('data-base-ready'),
                hd: el.hasAttribute('data-hd-ready'),
                retry: !el.closest('.plate').querySelector('[data-photo-retry]').hidden,
              })),
          );
        assert.ok(stages.some((stage) => stage.fast));
        assert.ok(stages.every((stage) => !stage.fast || !stage.retry));
        console.log(JSON.stringify({ engineName, mode, stages }));
      }
      const events = await page.evaluate(() => window.photoEvents);
      if (mode === 'normal') {
        const hd = events.find((e) => e.state === 'data-hd-ready');
        assert.ok(
          hd &&
            events.some(
              (e) => e.state === 'data-base-ready' && e.frame === hd.frame && e.at <= hd.at,
            ),
        );
      }
      assert.ok(maxConcurrent <= 2, `HD concurrency ${maxConcurrent}`);
      assert.deepEqual(errors, []);
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
        false,
      );
      if (mode === 'fallback') assert.ok(fallbacks >= 23);
      await page.screenshot({
        path: `artifacts/progressive-gallery/${engineName}-${mode}.png`,
        scale: 'css',
      });
      if (mode === 'blocked') {
        await page.unroute('**/images/gallery/**');
        const activePhoto = page.locator('[data-chapter-panel="Footprints"] .plate[data-active]');
        await activePhoto.locator('[data-photo-retry]').click();
        await activePhoto.locator('[data-hd-ready]').waitFor();
        assert.equal(await activePhoto.locator('[data-photo-retry]').isVisible(), false);
      }
      console.log(
        JSON.stringify({ engineName, mode, checked, fallbacks, maxConcurrent, result: 'PASS' }),
      );
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

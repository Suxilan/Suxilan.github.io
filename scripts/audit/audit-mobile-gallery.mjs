import { chromium, webkit, devices } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
await mkdir('artifacts/mobile-review', { recursive: true });
for (const [name, engine] of process.argv.includes('--webkit')
  ? [
      ['chromium', chromium],
      ['webkit', webkit],
    ]
  : [['chromium', chromium]]) {
  const b = await engine.launch();
  const c = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 } });
  const p = await c.newPage();
  await p.route('**/cdn.jsdelivr.net/**', (r) => r.abort());
  if (process.argv.includes('--webp')) {
    await p.route('**/photography/**', async (route) => {
      if (route.request().resourceType() !== 'document') return route.continue();
      const response = await route.fetch();
      const body = (await response.text()).replaceAll('image/avif', 'image/x-unsupported-test');
      await route.fulfill({ response, body });
    });
  }
  await p.addInitScript(() => {
    HTMLImageElement.prototype.decode = function () {
      return new Promise(() => {});
    };
  });
  await p.goto(
    new URL('/photography/', process.env.GALLERY_TEST_URL || 'http://127.0.0.1:4380').href,
    { waitUntil: 'domcontentloaded' },
  );
  let checked = 0;
  for (const chapter of ['Horizons', 'Encounters', 'Footprints']) {
    await p.locator(`[data-chapter="${chapter}"]`).click();
    await p.getByRole('button', { name: 'Wall', exact: true }).click();
    const panel = p.locator(`[data-chapter-panel="${chapter}"]`);
    assert.ok(
      await panel
        .locator('.filmstrip img')
        .evaluateAll((imgs) =>
          imgs.every((img) => img.src.includes('/thumb/') && img.src.endsWith('-h160-q76.webp')),
        ),
    );
    const count = await panel.locator('.plate').count();
    for (let i = 0; i < count; i++) {
      const image = panel.locator(`[data-frame="${i}"] .mount img`);
      await image.scrollIntoViewIfNeeded();
      await p.waitForFunction(
        ({ chapter, i }) =>
          document.querySelector(`[data-chapter-panel="${chapter}"] [data-frame="${i}"] .mount img`)
            ?.naturalWidth > 0,
        { chapter, i },
      );
      assert.ok(await image.evaluate((img) => img.currentSrc.includes('/images/gallery/')));
      assert.ok(await image.evaluate((img) => !img.currentSrc.includes('960-q78')));
      if (process.argv.includes('--webp'))
        assert.ok(await image.evaluate((img) => img.currentSrc.endsWith('.webp')));
    }
    await p.getByRole('button', { name: 'Room', exact: true }).click();
    for (let i = 0; i < count; i++) {
      await panel.locator(`[data-pick="${i}"]`).click();
      await p.waitForFunction(
        ({ chapter, i }) =>
          document.querySelector(`[data-chapter-panel="${chapter}"] .plate[data-active]`)?.dataset
            .frame === String(i),
        { chapter, i },
      );
      const previous = await panel.locator('[data-step="-1"]').boundingBox();
      const next = await panel.locator('[data-step="1"]').boundingBox();
      assert.ok(previous && next && previous.x < next.x);
      checked++;
    }
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    if (chapter === 'Horizons') {
      await panel.locator('[data-pick="1"]').click();
      await p.waitForTimeout(750);
      await p.screenshot({
        path: `artifacts/mobile-review/${name}-second-frame-fixed.png`,
        scale: 'css',
      });
    }
  }
  console.log(
    `${name}: PASS ${checked} Wall images and ${checked} Room frames with CDN blocked and decode hung`,
  );
  await c.close();
  await b.close();
}

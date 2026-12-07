import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

await mkdir('artifacts/home-photography-fix', { recursive: true });
const engine = process.argv.includes('--webkit') ? webkit : chromium;
const browser = await engine.launch();
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 900 } });
    await page.goto(process.env.HOME_TEST_URL || 'http://127.0.0.1:4382/', {
      waitUntil: 'domcontentloaded',
    });
    const cards = page.locator('.chapter-link');
    assert.equal(await cards.count(), 3);
    for (let i = 0; i < 3; i++) {
      const card = cards.nth(i);
      await card.scrollIntoViewIfNeeded();
      await page.waitForFunction(
        (index) => document.querySelectorAll('.chapter-link img')[index].naturalWidth > 0,
        i,
      );
      await card.hover();
      assert.equal(await card.locator('.photo-presentation').count(), 0);
      const geometry = await card.evaluate((el) => {
        const outer = el.getBoundingClientRect();
        const picture = el.querySelector('picture').getBoundingClientRect();
        const image = el.querySelector('img').getBoundingClientRect();
        const title = el.querySelector('.chapter-name').getBoundingClientRect();
        return {
          pictureWidth: picture.width,
          width: outer.width,
          pictureHeight: picture.height,
          height: outer.height,
          imageHeight: image.height,
          titleOffset: Math.abs((title.top + title.bottom - outer.top - outer.bottom) / 2),
        };
      });
      assert.ok(Math.abs(geometry.pictureWidth - geometry.width) < 1);
      assert.ok(Math.abs(geometry.pictureHeight - geometry.height) < 1);
      assert.ok(geometry.titleOffset < 2, `Title moved outside center: ${geometry.titleOffset}`);
    }
    await page.mouse.move(0, 0);
    await page.waitForTimeout(1200);
    for (const mode of ['dark', 'light']) {
      await page.evaluate((mode) => {
        document.documentElement.dataset.mode = mode;
      }, mode);
      await page.waitForTimeout(300);
      await page
        .locator('#photography')
        .screenshot({
          path: `artifacts/home-photography-fix/${process.argv.includes('--webkit') ? 'webkit' : 'chromium'}-${width}-${mode}.png`,
        });
    }
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
    );
    console.log(
      `PASS ${width}px: three loaded photographs, no progressive wrapper, centered titles, both modes`,
    );
    await page.close();
  }
} finally {
  await browser.close();
}

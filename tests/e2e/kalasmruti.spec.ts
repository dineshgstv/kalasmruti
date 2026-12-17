import { expect, test } from '@playwright/test';

const ROUTES = [
  '/',
  '/founders-vision',
  '/drama-shorts',
  '/gallery',
  '/media-coverage',
  '/contact-us',
  '/booking',
];

test.describe('Kalasmruti public pages', () => {
  test('health endpoint returns ok', async ({ request }) => {
    const res = await request.get('/api/health');
    expect(res.ok()).toBeTruthy();
    expect(await res.json()).toEqual({ ok: true, service: 'kalasmruti-web' });
  });

  for (const route of ROUTES) {
    test(`renders ${route} without horizontal overflow`, async ({ page }) => {
      await page.goto(route);
      await expect(page.locator('h1').first()).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflow).toBe(false);
    });
  }

  test('drama-shorts fits within mobile and desktop viewports without horizontal overflow', async ({
    page,
  }) => {
    await page.goto('/drama-shorts');
    const video = page.locator('video').first();
    if ((await video.count()) > 0) {
      await expect(video).toBeVisible();
      const box = await video.boundingBox();
      const viewport = page.viewportSize();
      expect(box).not.toBeNull();
      if (box && viewport) {
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
        expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1);
      }
    }
  });
});

import { expect, test } from '@playwright/test';

const ROUTES = ['/', '/founders-vision', '/gallery', '/media-coverage', '/contact-us', '/booking'];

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
});

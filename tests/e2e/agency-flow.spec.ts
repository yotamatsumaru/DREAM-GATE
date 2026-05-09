import { test, expect } from '@playwright/test';

test.describe('Agency flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'star@example.com');
    await page.fill('input[type="password"]', 'password');
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/agency/);
  });

  test('Agency dashboard renders', async ({ page }) => {
    await expect(page.locator('text=事務所').first()).toBeVisible();
  });

  test('Aspirants list / recommendation reachable', async ({ page }) => {
    await page.goto('/aspirants');
    await expect(page.locator('text=志望者').first()).toBeVisible();
  });

  test('Billing page accessible', async ({ page }) => {
    await page.goto('/agency/billing');
    await expect(page.locator('body')).toBeVisible();
  });
});

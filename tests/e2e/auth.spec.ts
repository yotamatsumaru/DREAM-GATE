import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
  test('LP renders correctly', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/DREAM GATE/);
    await expect(page.locator('text=DREAM GATE').first()).toBeVisible();
  });

  test('Login form is reachable', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
  });

  test('Signup form is reachable', async ({ page }) => {
    await page.goto('/signup');
    await expect(page.locator('input[type="email"]')).toBeVisible();
  });

  test('Login as seeded aspirant works', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'mio@example.com');
    await page.fill('input[type="password"]', 'password');
    await page.click('button[type="submit"]');

    // ダッシュボード or マイページにリダイレクトされる
    await page.waitForURL(/\/dashboard/, { timeout: 10_000 });
    await expect(page.locator('text=ダッシュボード')).toBeVisible();
  });
});

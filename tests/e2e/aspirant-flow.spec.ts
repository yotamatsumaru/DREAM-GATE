import { test, expect } from '@playwright/test';

test.describe('Aspirant flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'mio@example.com');
    await page.fill('input[type="password"]', 'password');
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/dashboard/);
  });

  test('Skills page lists categories and saves a self score', async ({ page }) => {
    await page.goto('/dashboard/skills');
    await expect(page.locator('text=スキル登録')).toBeVisible();

    // 1 件目のカテゴリで保存ボタンをクリック
    const firstSaveButton = page.locator('button:has-text("保存して再計算")').first();
    await expect(firstSaveButton).toBeVisible();
    await firstSaveButton.click();
    await expect(page.locator('text=Total Score')).toBeVisible({ timeout: 8_000 });
  });

  test('Jobs list visible to logged-in aspirant', async ({ page }) => {
    await page.goto('/jobs');
    await expect(page.locator('text=案件').first()).toBeVisible();
  });

  test('Notifications page accessible', async ({ page }) => {
    await page.goto('/notifications');
    await expect(page.locator('text=通知').first()).toBeVisible();
  });

  test('Messages page accessible', async ({ page }) => {
    await page.goto('/messages');
    await expect(page.locator('text=メッセージ').first()).toBeVisible();
  });
});

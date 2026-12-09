import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.__PLAYWRIGHT_TEST__ = true;
    });
  });

  test('should show login page by default for unauthenticated users', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/.*\/login/);
    await expect(page.locator('h2')).toContainText('Select Your Department');
  });

  test('should login as admin and redirect to admin dashboard', async ({ page }) => {
    await page.goto('/login');

    // Open Main Officer login modal
    await page.getByRole('button', { name: 'Main Officer Login' }).click();

    // Fill in mock credentials defined in AuthContext
    await page.fill('input[type="email"]', 'admin@test.com');
    await page.fill('input[type="password"]', 'test1234');

    await page.getByRole('dialog').getByRole('button', { name: 'Sign In' }).click();

    // Wait for redirect
    await expect(page).toHaveURL(/.*\/admin\/dashboard/);

    // The sidebar should be visible
    await expect(page.locator('nav').first()).toBeVisible();
    await expect(page.locator('header')).toContainText('Test Admin');
  });

  test('should show error on invalid credentials', async ({ page }) => {
    await page.goto('/login');

    await page.getByRole('button', { name: 'Main Officer Login' }).click();

    await page.fill('input[type="email"]', 'wrong@test.com');
    await page.fill('input[type="password"]', 'wrongpass');

    await page.getByRole('dialog').getByRole('button', { name: 'Sign In' }).click();

    // Expect an error toast or message
    await expect(page.getByText('Invalid credentials', { exact: false }).first()).toBeVisible();
  });

  test('should logout successfully', async ({ page }) => {
    // Inject logged in state
    await page.addInitScript(() => {
      window.__PLAYWRIGHT_MOCK_USER__ = { id: 'test', name: 'Test Admin', email: 'admin@test.com', role: 'admin' };
    });

    await page.goto('/admin/dashboard');

    // Check we are on dashboard
    await expect(page.locator('header')).toContainText('Test Admin');

    // Click Sign Out button in sidebar
    await page.getByRole('button', { name: 'Sign Out' }).first().click();

    // Verify redirected to login
    await expect(page).toHaveURL(/.*\/login/);
  });

  test('should redirect unauthenticated users away from /change-password', async ({ page }) => {
    await page.goto('/change-password');
    await expect(page).toHaveURL(/.*\/login/);
  });

  test('should block department_staff on /change-password with Access Denied', async ({ page }) => {
    await page.addInitScript(() => {
      window.__PLAYWRIGHT_MOCK_USER__ = {
        id: 'dept1',
        name: 'Road Staff',
        email: 'road@test.com',
        role: 'department_staff',
        deptCategory: 'Road',
      };
    });

    await page.goto('/change-password');
    await expect(page.getByRole('heading', { name: 'Access Denied' })).toBeVisible();
  });

  test('should show Password Management and Back button for admin on /change-password', async ({ page }) => {
    await page.addInitScript(() => {
      window.__PLAYWRIGHT_MOCK_USER__ = { id: 'test', name: 'Test Admin', email: 'admin@test.com', role: 'admin' };
    });

    await page.goto('/change-password');
    await expect(page.getByRole('heading', { name: 'Password Management' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Back' })).toBeVisible();
  });
});

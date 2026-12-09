# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: auth.spec.js >> Authentication Flow >> should show error on invalid credentials
- Location: tests\auth.spec.js:36:3

# Error details

```
Error: page.goto: net::ERR_CONNECTION_REFUSED at http://localhost:5175/login
Call log:
  - navigating to "http://localhost:5175/login", waiting until "load"

```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Authentication Flow', () => {
  4  |   test.beforeEach(async ({ page }) => {
  5  |     await page.addInitScript(() => {
  6  |       window.__PLAYWRIGHT_TEST__ = true;
  7  |     });
  8  |   });
  9  | 
  10 |   test('should show login page by default for unauthenticated users', async ({ page }) => {
  11 |     await page.goto('/');
  12 |     await expect(page).toHaveURL(/.*\/login/);
  13 |     await expect(page.locator('h2')).toContainText('Department Portal Access');
  14 |   });
  15 | 
  16 |   test('should login as admin and redirect to admin dashboard', async ({ page }) => {
  17 |     await page.goto('/login');
  18 |     
  19 |     // Open login modal
  20 |     await page.click('text=Login as Main Officer');
  21 |     
  22 |     // Fill in mock credentials defined in AuthContext
  23 |     await page.fill('input[type="email"]', 'admin@test.com');
  24 |     await page.fill('input[type="password"]', 'test1234');
  25 |     
  26 |     await page.locator('.fixed button:has-text("Login")').click();
  27 | 
  28 |     // Wait for redirect
  29 |     await expect(page).toHaveURL(/.*\/admin\/dashboard/);
  30 |     
  31 |     // The sidebar should be visible
  32 |     await expect(page.locator('nav').first()).toBeVisible();
  33 |     await expect(page.locator('header')).toContainText('Test Admin');
  34 |   });
  35 | 
  36 |   test('should show error on invalid credentials', async ({ page }) => {
> 37 |     await page.goto('/login');
     |                ^ Error: page.goto: net::ERR_CONNECTION_REFUSED at http://localhost:5175/login
  38 |     
  39 |     await page.click('text=Login as Main Officer');
  40 |     
  41 |     await page.fill('input[type="email"]', 'wrong@test.com');
  42 |     await page.fill('input[type="password"]', 'wrongpass');
  43 |     
  44 |     await page.locator('.fixed button:has-text("Login")').click();
  45 | 
  46 |     // Expect an error toast or message
  47 |     await expect(page.getByText('Invalid credentials', { exact: false }).first()).toBeVisible();
  48 |   });
  49 | 
  50 |   test('should logout successfully', async ({ page }) => {
  51 |     // Inject logged in state
  52 |     await page.addInitScript(() => {
  53 |       window.__PLAYWRIGHT_MOCK_USER__ = { id: 'test', name: 'Test Admin', email: 'admin@test.com', role: 'admin' };
  54 |     });
  55 | 
  56 |     await page.goto('/admin/dashboard');
  57 |     
  58 |     // Check we are on dashboard
  59 |     await expect(page.locator('header')).toContainText('Test Admin');
  60 | 
  61 |     // Click logout button (assuming it has text Logout or an icon we can find)
  62 |     // Looking for a button or link containing 'Logout' or similar
  63 |     const logoutBtn = page.locator('button[title="Logout"]').first();
  64 |     await logoutBtn.click();
  65 | 
  66 |     // Verify redirected to login
  67 |     await expect(page).toHaveURL(/.*\/login/);
  68 |   });
  69 | });
  70 | 
```
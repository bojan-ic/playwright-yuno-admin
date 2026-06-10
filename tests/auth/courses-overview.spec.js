import { test, expect } from '@playwright/test';

test('courses overview page is accessible after login', async ({ page }) => {
    await page.goto('/de/all/courses');
    await expect(page).toHaveURL('/de/all/courses');
    await expect(page.getByRole('heading', { name: 'Courses Overview' })).toBeVisible();
});
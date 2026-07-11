import { test, expect } from '@playwright/test';

test('challenges list page is accessible', async ({ page }) => {
    await page.goto('/de/challenges');
    await expect(page).toHaveURL('/de/challenges');
    await expect(page.getByRole('heading', { name: 'Challenges' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create New' })).toBeVisible();
    });
    
test('create challenge form is accessible', async ({ page }) => {
    await page.goto('/de/challenges');
    await page.getByRole('button', { name: 'Create New' }).click();
    await expect(page).toHaveURL('/de/challenges/create');
    await expect(page.getByLabel('Title')).toBeVisible();
    await expect(page.getByLabel('Order')).toBeVisible();
    await expect(page.getByRole('combobox')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Save' })).toBeVisible();
    });

test('admin can create a new challenge', async ({ page }) => {
    const challengeTitle = `[AUTO] Challenge ${Date.now()}`;
    await page.goto('/de/challenges');
    await page.getByRole('button', { name: 'Create New' }).click();
    await page.getByLabel('Title').fill(challengeTitle);
    await page.getByLabel('Order').fill(`${Date.now()}`);
    await page.getByRole('combobox').click();
    await page.getByText('Mythologie').click();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Challenge successfully created!')).toBeVisible();
    });

test('challenge cannot be created without a title', async ({ page }) => {
    await page.goto('/de/challenges');
    await page.getByRole('button', { name: 'Create New' }).click();
    await page.getByLabel('Order').fill(`${Date.now()}`);
    await page.getByRole('combobox').click();
    await page.getByText('Mythologie').click();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Please input title!')).toBeVisible();
    await expect(page).toHaveURL('/de/challenges/create');
    });
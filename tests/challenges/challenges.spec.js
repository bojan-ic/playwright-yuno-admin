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

test('challenge cannot be created without an order', async ({ page }) => {
    await page.goto('/de/challenges');
    await page.getByRole('button', { name: 'Create New' }).click();
    await page.getByLabel('Title').fill(`[AUTO] Challenge ${Date.now()}`);
    await page.getByRole('combobox').click();
    await page.getByText('Mythologie').click();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Please input order!')).toBeVisible();
    await expect(page).toHaveURL('/de/challenges/create');
    });

test('challenge cannot be created without a category', async ({ page }) => {
    await page.goto('/de/challenges');
    await page.getByRole('button', { name: 'Create New' }).click();
    await page.getByLabel('Title').fill(`[AUTO] Challenge ${Date.now()}`);
    await page.getByLabel('Order').fill(`7`);
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Please select a category!')).toBeVisible();
    await expect(page).toHaveURL('/de/challenges/create');
    });

test('admin can add a new level to a challenge', async ({ page }) => {
    const challengeTitle = `[AUTO] Challenge ${Date.now()}`;
    await page.goto('/de/challenges');
    await page.getByRole('button', { name: 'Create New' }).click();
    await page.getByLabel('Title').fill(challengeTitle);
    await page.getByLabel('Order').fill(`${Date.now()}`);
    await page.getByRole('combobox').click();
    await page.getByText('Mythologie').click();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Challenge successfully created!')).toBeVisible();
    await page.getByRole('tab', { name: 'Levels' }).click();
    await page.waitForLoadState('networkidle');
    await expect(page.getByText('Challenge successfully created!')).toBeHidden();
    await page.getByRole('button', { name: 'Add new level' }).click();
    const levelDialog = page.getByRole('dialog', { name: 'Create New Level' });
    // The drawer's Title input shares id="basic_title" with a hidden field on the
    // Details tab, so its <label for> resolves to the wrong element and it has no
    // accessible name. Scope to the dialog and target the id directly instead.
    const levelTitleInput = levelDialog.locator('#basic_title');
    await levelTitleInput.waitFor({ state: 'visible' });
    await levelTitleInput.fill(`[AUTO] Level ${Date.now()}`);
    await levelDialog.getByRole('textbox', { name: '* Slogan :' }).fill(`[AUTO] Slogan ${Date.now()}`);
    await levelDialog.getByRole('spinbutton', { name: '* Knowledge Points :' }).fill('10');
    await levelDialog.getByRole('button', { name: 'search Find' }).click();
    await page.getByRole('img', { name: 'object_Pantheon' }).click();
    await levelDialog.getByRole('button', { name: 'Save' }).click();
    });

test('level cannot be added without a title', async ({ page }) => {
    const challengeTitle = `[AUTO] Challenge ${Date.now()}`;
    await page.goto('/de/challenges');
    await page.getByRole('button', { name: 'Create New' }).click();
    await page.getByLabel('Title').fill(challengeTitle);
    await page.getByLabel('Order').fill(`${Date.now()}`);
    await page.getByRole('combobox').click();
    await page.getByText('Mythologie').click();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Challenge successfully created!')).toBeVisible();
    await page.getByRole('tab', { name: 'Levels' }).click();
    await page.waitForLoadState('networkidle');
    await expect(page.getByText('Challenge successfully created!')).toBeHidden();
    await page.getByRole('button', { name: 'Add new level' }).click();
    const levelDialog = page.getByRole('dialog', { name: 'Create New Level' });
    await levelDialog.getByRole('textbox', { name: '* Slogan :' }).fill(`[AUTO] Slogan ${Date.now()}`);
    await levelDialog.getByRole('spinbutton', { name: '* Knowledge Points :' }).fill('10');
    await levelDialog.getByRole('button', { name: 'search Find' }).click();
    await page.getByRole('img', { name: 'object_Pantheon' }).click();
    await levelDialog.getByRole('button', { name: 'Save' }).click();
    await expect(levelDialog.getByText('Please input title!')).toBeVisible();
    await expect(levelDialog).toBeVisible();
    });

test('level cannot be added without a slogan', async ({ page }) => {
    const challengeTitle = `[AUTO] Challenge ${Date.now()}`;
    await page.goto('/de/challenges');
    await page.getByRole('button', { name: 'Create New' }).click();
    await page.getByLabel('Title').fill(challengeTitle);
    await page.getByLabel('Order').fill(`${Date.now()}`);
    await page.getByRole('combobox').click();
    await page.getByText('Mythologie').click();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Challenge successfully created!')).toBeVisible();
    await page.getByRole('tab', { name: 'Levels' }).click();
    await page.waitForLoadState('networkidle');
    await expect(page.getByText('Challenge successfully created!')).toBeHidden();
    await page.getByRole('button', { name: 'Add new level' }).click();
    const levelDialog = page.getByRole('dialog', { name: 'Create New Level' });
    const levelTitleInput = levelDialog.locator('#basic_title');
    await levelTitleInput.waitFor({ state: 'visible' });
    await levelTitleInput.fill(`[AUTO] Level ${Date.now()}`);
    await levelDialog.getByRole('spinbutton', { name: '* Knowledge Points :' }).fill('10');
    await levelDialog.getByRole('button', { name: 'search Find' }).click();
    await page.getByRole('img', { name: 'object_Pantheon' }).click();
    await levelDialog.getByRole('button', { name: 'Save' }).click();
    await expect(levelDialog.getByText('Please input slogan!')).toBeVisible();
    await expect(levelDialog).toBeVisible();
    });

test('level cannot be added without knowledge points', async ({ page }) => {
    const challengeTitle = `[AUTO] Challenge ${Date.now()}`;
    await page.goto('/de/challenges');
    await page.getByRole('button', { name: 'Create New' }).click();
    await page.getByLabel('Title').fill(challengeTitle);
    await page.getByLabel('Order').fill(`${Date.now()}`);
    await page.getByRole('combobox').click();
    await page.getByText('Mythologie').click();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Challenge successfully created!')).toBeVisible();
    await page.getByRole('tab', { name: 'Levels' }).click();
    await page.waitForLoadState('networkidle');
    await expect(page.getByText('Challenge successfully created!')).toBeHidden();
    await page.getByRole('button', { name: 'Add new level' }).click();
    const levelDialog = page.getByRole('dialog', { name: 'Create New Level' });
    const levelTitleInput = levelDialog.locator('#basic_title');
    await levelTitleInput.waitFor({ state: 'visible' });
    await levelTitleInput.fill(`[AUTO] Level ${Date.now()}`);
    await levelDialog.getByRole('textbox', { name: '* Slogan :' }).fill(`[AUTO] Slogan ${Date.now()}`);
    await levelDialog.getByRole('button', { name: 'search Find' }).click();
    await page.getByRole('img', { name: 'object_Pantheon' }).click();
    await levelDialog.getByRole('button', { name: 'Save' }).click();
    await expect(levelDialog.getByText('Please input knowledge points!')).toBeVisible();
    await expect(levelDialog).toBeVisible();
    });

test('level cannot be added without an image', async ({ page }) => {
    const challengeTitle = `[AUTO] Challenge ${Date.now()}`;
    await page.goto('/de/challenges');
    await page.getByRole('button', { name: 'Create New' }).click();
    await page.getByLabel('Title').fill(challengeTitle);
    await page.getByLabel('Order').fill(`${Date.now()}`);
    await page.getByRole('combobox').click();
    await page.getByText('Mythologie').click();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Challenge successfully created!')).toBeVisible();
    await page.getByRole('tab', { name: 'Levels' }).click();
    await page.waitForLoadState('networkidle');
    await expect(page.getByText('Challenge successfully created!')).toBeHidden();
    await page.getByRole('button', { name: 'Add new level' }).click();
    const levelDialog = page.getByRole('dialog', { name: 'Create New Level' });
    const levelTitleInput = levelDialog.locator('#basic_title');
    await levelTitleInput.waitFor({ state: 'visible' });
    await levelTitleInput.fill(`[AUTO] Level ${Date.now()}`);
    await levelDialog.getByRole('textbox', { name: '* Slogan :' }).fill(`[AUTO] Slogan ${Date.now()}`);
    await levelDialog.getByRole('spinbutton', { name: '* Knowledge Points :' }).fill('10');
    await levelDialog.getByRole('button', { name: 'Save' }).click();
    await expect(levelDialog.getByText('Please input image!')).toBeVisible();
    await expect(levelDialog).toBeVisible();
    });

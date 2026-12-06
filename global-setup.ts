import { chromium } from '@playwright/test';
import { LoginPage } from './pages/LoginPage.js';
import dotenv from 'dotenv';
import { getRequiredEnv } from './utils/env.js';

dotenv.config({ path: new URL('.env', import.meta.url).pathname });

async function globalSetup() {
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();

  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(getRequiredEnv('ADMIN_EMAIL'), getRequiredEnv('ADMIN_PASSWORD'));

  await page.waitForURL('**/de/all/**', { timeout: 10000 });
  await context.storageState({ path: 'playwright/.auth/user.json' });
  await browser.close();
}

export default globalSetup;
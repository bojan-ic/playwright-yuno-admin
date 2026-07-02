import { chromium } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: new URL('.env', import.meta.url).pathname });

async function globalSetup() {
  const browser = await chromium.launch();
  // create a context so we can save its storageState
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto(process.env.BASE_URL);
  await page.getByLabel('Username').fill(process.env.ADMIN_EMAIL);
  await page.getByLabel('Password').fill(process.env.ADMIN_PASSWORD);
  await page.getByRole('button', { name: 'ogin' }).click();

  // wait for login to complete (adjust URL or selector to your app)
  await page.waitForURL('**/de/all/**', { timeout: 10000 });
  // or: await page.waitForSelector('text=Dashboard');

  
  // save storage from the context
  await context.storageState({ path: 'playwright/.auth/user.json' });
  
  await browser.close();
}

export default globalSetup;
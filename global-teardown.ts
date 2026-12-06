import { chromium } from '@playwright/test';
import { DuelPage } from './pages/DuelPage.js';
import dotenv from 'dotenv';

dotenv.config({ path: new URL('.env', import.meta.url).pathname });

// Removes the [AUTO] test data the suite leaves behind, using the session saved by
// global-setup. Only duel questions can be deleted from the admin UI for now - there is
// no delete flow for challenges, quests, courses, playlists or stories. Cleanup is not
// what the suite verifies, so a failure here warns instead of failing the run.
async function globalTeardown() {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({
      baseURL: process.env.BASE_URL,
      storageState: 'playwright/.auth/user.json',
    });
    const page = await context.newPage();
    const deleted = await new DuelPage(page).deleteAllAutoQuestions();
    console.log(`[teardown] deleted ${deleted} [AUTO] duel question(s)`);
  } catch (error) {
    // In TypeScript a caught error is "unknown", so we check it is a real Error first.
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`[teardown] could not delete [AUTO] duel questions: ${message}`);
  } finally {
    await browser.close();
  }
}

export default globalTeardown;

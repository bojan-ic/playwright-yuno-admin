import { test as base, expect } from '@playwright/test';
import { ChallengePage } from '../pages/ChallengePage.js';

export const test = base.extend({
  challengePage: async ({ page }, use) => {
    await use(new ChallengePage(page));
  },

  // Creates a challenge through the UI and opens the "Create New Level" dialog on it,
  // so level tests can start directly from a ready dialog instead of repeating setup.
  existingChallenge: async ({ challengePage }, use) => {
    const challenge = await challengePage.createChallenge();
    await challengePage.openLevelsTab();
    const levelDialog = await challengePage.openAddLevelDialog();
    await use({ ...challenge, levelDialog });
  },
});

export { expect };

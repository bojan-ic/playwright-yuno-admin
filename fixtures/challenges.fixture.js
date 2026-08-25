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

  // Builds on existingChallenge by creating a level through its dialog and opening the
  // level's page (default "Questions" tab), so question tests can start directly from
  // a ready "New" question button instead of repeating the challenge/level setup.
  existingLevel: async ({ page, challengePage, existingChallenge }, use) => {
    const { levelDialog } = existingChallenge;
    const level = {
      title: `[AUTO] Level ${Date.now()}`,
      slogan: `[AUTO] Slogan ${Date.now()}`,
      knowledgePoints: '10',
    };
    await challengePage.fillLevelForm(levelDialog, { ...level, selectImage: true });
    await challengePage.saveLevel(levelDialog);
    await challengePage.openLevel(level.title);
    await use({ ...existingChallenge, ...level });
  },
});

export { expect };

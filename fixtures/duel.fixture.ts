import { test as base, expect } from '@playwright/test';
import { DuelPage } from '../pages/DuelPage.js';


interface ExistingDuelQuestion {
  question: { text: string };
}

// Declares the fixtures this file adds, so TypeScript knows their names and types.
interface DuelFixtures {
  duelPage: DuelPage;
  existingDuelQuestion: ExistingDuelQuestion;
}

export const test = base.extend<DuelFixtures>({
  duelPage: async ({ page }, use) => {
    await use(new DuelPage(page));
  },

  // Creates a fully valid, publishable duel question through the UI: an image and all
  // four answers filled in, one marked correct. This is required for publish to
  // succeed (see DuelPage.attachImage), and is harmless for delete tests too. The
  // dialog is closed before use so the row is available on the list page.
  existingDuelQuestion: async ({ duelPage }, use) => {
    await duelPage.goto();
    const questionDialog = await duelPage.openCreateForm();
    const question = { text: `[AUTO] Duel question ${Date.now()}` };
    await duelPage.fillQuestionForm(questionDialog, { ...question, type: 'general', category: 'Mythologie' });
    // Attaching the image before the first save avoids racing the save request - once
    // saved, the dialog needs to finish re-rendering (see waitForAnswersReady) before
    // any further interaction with it is reliable.
    await duelPage.attachImage(questionDialog);
    await duelPage.save(questionDialog);
    await duelPage.waitForAnswersReady(questionDialog);
    await duelPage.fillAnswers(questionDialog, [
      { text: '[AUTO] Answer A', isCorrect: true },
      { text: '[AUTO] Answer B' },
      { text: '[AUTO] Answer C' },
      { text: '[AUTO] Answer D' },
    ]);
    await duelPage.save(questionDialog);
    await duelPage.closeQuestionDialog(questionDialog);
    await use({ question });
  },
});

export { expect };

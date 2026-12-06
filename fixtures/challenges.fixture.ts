import { test as base, expect } from '@playwright/test';
import type { Locator } from '@playwright/test';
import { ChallengePage } from '../pages/ChallengePage.js';


// Each interface adds to the previous one, the same way the fixtures build on each other.
interface ExistingChallenge {
  title: string;
  order: string;
  levelDialog: Locator;
}

// "title" here is the level's title (it overwrites the challenge's title).
interface ExistingLevel extends ExistingChallenge {
  slogan: string;
  knowledgePoints: string;
}

interface ExistingQuestion extends ExistingLevel {
  challengeTitle: string;
  questionDialog: Locator;
  question: { text: string };
}

// Declares the fixtures this file adds, so TypeScript knows their names and types.
interface ChallengeFixtures {
  challengePage: ChallengePage;
  existingChallenge: ExistingChallenge;
  existingLevel: ExistingLevel;
  existingQuestion: ExistingQuestion;
  publishedQuestion: ExistingQuestion;
  publishedLevel: ExistingQuestion;
}

export const test = base.extend<ChallengeFixtures>({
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

  // Builds on existingLevel by creating a fully valid (but not yet published) question:
  // an image and all four answers filled in, one marked correct. Publishing a level
  // requires at least one of its questions to already be published, so this is also
  // the base fixture for publishedQuestion/publishedLevel below. Keeps the challenge's
  // own title under challengeTitle since existingLevel's spread overwrites `title` with
  // the level's title.
  existingQuestion: async ({ challengePage, existingChallenge, existingLevel }, use) => {
    const questionDialog = await challengePage.openAddQuestionDialog();
    const question = { text: `[AUTO] Question ${Date.now()}` };
    await challengePage.fillQuestionForm(questionDialog, { text: question.text, type: 'general', selectImage: true });
    await challengePage.saveQuestion(questionDialog);
    await challengePage.fillAnswers(questionDialog, [
      { text: '[AUTO] Answer A', isCorrect: true },
      { text: '[AUTO] Answer B' },
      { text: '[AUTO] Answer C' },
      { text: '[AUTO] Answer D' },
    ]);
    await challengePage.saveQuestion(questionDialog);
    await challengePage.closeQuestionDialog(questionDialog);
    await use({ ...existingLevel, challengeTitle: existingChallenge.title, questionDialog, question });
  },

  // Publishes the question from existingQuestion, so tests can start from an
  // already-published question (e.g. to test unpublishing it, or publishing its level).
  publishedQuestion: async ({ challengePage, existingQuestion }, use) => {
    await challengePage.publishQuestion();
    await use(existingQuestion);
  },

  // Navigates back to the challenge's Levels tab and publishes the level, so tests can
  // start from an already-published level (e.g. to test unpublishing it).
  publishedLevel: async ({ challengePage, publishedQuestion }, use) => {
    await challengePage.goToChallenge(publishedQuestion.challengeTitle);
    await challengePage.openLevelsTab();
    await challengePage.publishLevel();
    await use(publishedQuestion);
  },
});

export { expect };

import { test as base, expect } from '@playwright/test';
import type { Locator } from '@playwright/test';
import { QuestPage } from '../pages/QuestPage.js';


// Each interface adds to the previous one, the same way the fixtures build on each other.
interface ExistingQuest {
  title: string;
  learningBlockDialog: Locator;
}

// "title" here is the learning block's title (it overwrites the quest's title).
interface ExistingLearningBlock extends ExistingQuest {}

interface ExistingQuestion extends ExistingLearningBlock {
  questTitle: string;
  questionDialog: Locator;
  question: { text: string };
}

// Declares the fixtures this file adds, so TypeScript knows their names and types.
interface QuestFixtures {
  questPage: QuestPage;
  existingQuest: ExistingQuest;
  existingLearningBlock: ExistingLearningBlock;
  existingQuestion: ExistingQuestion;
  publishedQuestion: ExistingQuestion;
  publishedLearningBlock: ExistingQuestion;
}

export const test = base.extend<QuestFixtures>({
  questPage: async ({ page }, use) => {
    await use(new QuestPage(page));
  },

  // Creates a quest through the UI, opens it, and opens the "Add Learning Block"
  // dialog on it, so learning block tests can start directly from a ready dialog
  // instead of repeating setup.
  existingQuest: async ({ questPage }, use) => {
    const quest = await questPage.createQuest();
    await questPage.openQuestFromOverview(quest.title);
    await questPage.openLearningBlocksTab();
    const learningBlockDialog = await questPage.openAddLearningBlockDialog();
    await use({ ...quest, learningBlockDialog });
  },

  // Builds on existingQuest by creating a learning block through its dialog and
  // opening the block's page (default "Overview" tab, with a ready "New question"
  // button), so question tests can start directly instead of repeating the quest/block
  // setup. A cover image is attached because publishing a learning block requires one
  // (see QuestPage.attachLearningBlockImage) - existingLearningBlock is the base
  // fixture for publishedLearningBlock below.
  existingLearningBlock: async ({ questPage, existingQuest }, use) => {
    const { learningBlockDialog } = existingQuest;
    const learningBlock = { title: `[AUTO] Block ${Date.now()}` };
    await questPage.fillLearningBlockForm(learningBlockDialog, learningBlock);
    await questPage.attachLearningBlockImage(learningBlockDialog);
    await questPage.saveLearningBlock(learningBlockDialog);
    await questPage.openLearningBlock(learningBlock.title);
    await use({ ...existingQuest, ...learningBlock });
  },

  // Builds on existingLearningBlock by creating a fully valid (but not yet published)
  // question: an image and all four answers filled in, one marked correct. Publishing a
  // learning block requires at least one of its questions to already be published, so
  // this is also the base fixture for publishedQuestion/publishedLearningBlock below.
  // Keeps the quest's own title under questTitle since existingLearningBlock's spread
  // overwrites `title` with the block's title.
  existingQuestion: async ({ questPage, existingQuest, existingLearningBlock }, use) => {
    const questionDialog = await questPage.openAddQuestionDialog();
    const question = { text: `[AUTO] Question ${Date.now()}` };
    await questPage.fillQuestionForm(questionDialog, { text: question.text, type: 'general' });
    await questPage.attachImage(questionDialog);
    await questPage.saveQuestion(questionDialog);
    await questPage.waitForAnswersReady(questionDialog);
    await questPage.fillAnswers(questionDialog, [
      { text: '[AUTO] Answer A', isCorrect: true },
      { text: '[AUTO] Answer B' },
      { text: '[AUTO] Answer C' },
      { text: '[AUTO] Answer D' },
    ]);
    await questPage.saveQuestion(questionDialog);
    await questPage.closeQuestionDialog(questionDialog);
    await use({ ...existingLearningBlock, questTitle: existingQuest.title, questionDialog, question });
  },

  // Publishes the question from existingQuestion, so tests can start from an
  // already-published question (e.g. to test unpublishing it, or publishing its
  // learning block).
  publishedQuestion: async ({ questPage, existingQuestion }, use) => {
    await questPage.selectRow(existingQuestion.question.text);
    await questPage.publishSelected();
    await use(existingQuestion);
  },

  // Navigates back to the quest's Learning Blocks tab and publishes the block, so
  // tests can start from an already-published learning block (e.g. to test
  // unpublishing it).
  publishedLearningBlock: async ({ questPage, publishedQuestion }, use) => {
    await questPage.openQuest(publishedQuestion.questTitle);
    await questPage.openLearningBlocksTab();
    await questPage.selectRow(publishedQuestion.title);
    await questPage.publishSelected();
    await use(publishedQuestion);
  },
});

export { expect };

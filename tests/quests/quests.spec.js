import { test, expect } from '../../fixtures/quests.fixture.js';

test('admin can create a new quest', async ({ questPage }) => {
    await questPage.createQuest();
    await expect(questPage.questCreatedMessage).toBeVisible();
    });

test('admin can add a learning block to a quest', async ({ questPage, existingQuest }) => {
    const { learningBlockDialog } = existingQuest;
    await questPage.fillLearningBlockForm(learningBlockDialog, {
        title: `[AUTO] Block ${Date.now()}`,
    });
    await questPage.saveLearningBlock(learningBlockDialog);
    await expect(questPage.learningBlockCreatedMessage).toBeVisible();
    });

test('admin can add a general question to a learning block', async ({ questPage, existingLearningBlock }) => {
    const questionDialog = await questPage.openAddQuestionDialog();
    await questPage.fillQuestionForm(questionDialog, {
        text: `[AUTO] Question ${Date.now()}`,
        type: 'general',
    });
    await questPage.saveQuestion(questionDialog);
    await expect(questPage.questionCreatedMessage).toBeVisible();
    });

test('admin can add a fillInBlanc question to a learning block', async ({ questPage, existingLearningBlock }) => {
    const questionDialog = await questPage.openAddQuestionDialog();
    await questPage.fillQuestionForm(questionDialog, {
        text: `[AUTO] The %blanc_1% is missing ${Date.now()}`,
        type: 'fillInBlanc',
    });
    await questPage.saveQuestion(questionDialog);
    await expect(questPage.questionCreatedMessage).toBeVisible();
    });

test('admin can add a yesNo question to a learning block', async ({ questPage, existingLearningBlock }) => {
    const questionDialog = await questPage.openAddQuestionDialog();
    await questPage.fillQuestionForm(questionDialog, {
        text: `[AUTO] Is this true ${Date.now()}`,
        type: 'yesNo',
    });
    await questPage.saveQuestion(questionDialog);
    await expect(questPage.questionCreatedMessage).toBeVisible();
    });

// Publishing a question requires an image even though the UI gives no indication of
// that - a known bug also present on Challenges/Duel. existingQuestion always attaches
// one for this reason.
test('admin can publish a question', async ({ questPage, existingQuestion }) => {
    await questPage.selectRow(existingQuestion.question.text);
    await questPage.publishSelected();
    await expect(questPage.questionsPublishedMessage).toBeVisible();
    });

test('admin can unpublish a question', async ({ questPage, publishedQuestion }) => {
    await questPage.selectRow(publishedQuestion.question.text);
    await questPage.unpublishSelected();
    await expect(questPage.questionsUnpublishedMessage).toBeVisible();
    });

test('admin can delete a question', async ({ questPage, existingQuestion }) => {
    const row = await questPage.selectRow(existingQuestion.question.text);
    await questPage.deleteSelected();
    await expect(questPage.questionsDeletedMessage).toBeVisible();
    await expect(row).toHaveCount(0);
    });

// Publishing a learning block requires both a cover image and at least one already
// published question - existingLearningBlock always attaches the image, and
// publishedQuestion publishes a question, for this reason.
test('admin can publish a learning block', async ({ questPage, publishedQuestion }) => {
    await questPage.openQuest(publishedQuestion.questTitle);
    await questPage.openLearningBlocksTab();
    await questPage.selectRow(publishedQuestion.title);
    await questPage.publishSelected();
    await expect(questPage.learningBlocksPublishedMessage).toBeVisible();
    });

test('admin can unpublish a learning block', async ({ questPage, publishedLearningBlock }) => {
    await questPage.selectRow(publishedLearningBlock.title);
    await questPage.unpublishSelected();
    await expect(questPage.learningBlocksUnpublishedMessage).toBeVisible();
    });

test('admin can delete a learning block', async ({ questPage, existingQuest }) => {
    const { learningBlockDialog } = existingQuest;
    const blockTitle = `[AUTO] Block ${Date.now()}`;
    await questPage.fillLearningBlockForm(learningBlockDialog, { title: blockTitle });
    await questPage.saveLearningBlock(learningBlockDialog);
    await questPage.learningBlockCreatedMessage.waitFor({ state: 'visible' });
    await questPage.selectRow(blockTitle);
    await questPage.deleteSelected();
    await expect(questPage.learningBlocksDeletedMessage).toBeVisible();
    });

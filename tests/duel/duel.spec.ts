import { test, expect } from '../../fixtures/duel.fixture.js';

test('admin can create a new general duel question', async ({ duelPage }) => {
    await duelPage.goto();
    const questionDialog = await duelPage.openCreateForm();
    await duelPage.fillQuestionForm(questionDialog, {
        text: `[AUTO] Duel question ${Date.now()}`,
        type: 'general',
        category: 'Mythologie',
    });
    await duelPage.save(questionDialog);
    await expect(duelPage.questionCreatedMessage).toBeVisible();
    });

test('admin can create a new fillInBlanc duel question', async ({ duelPage }) => {
    await duelPage.goto();
    const questionDialog = await duelPage.openCreateForm();
    await duelPage.fillQuestionForm(questionDialog, {
        text: `[AUTO] The %blanc_1% is missing ${Date.now()}`,
        type: 'fillInBlanc',
        category: 'Mythologie',
    });
    await duelPage.save(questionDialog);
    await expect(duelPage.questionCreatedMessage).toBeVisible();
    });

test('duel question cannot be created without a duel category', async ({ duelPage }) => {
    await duelPage.goto();
    const questionDialog = await duelPage.openCreateForm();
    await duelPage.fillQuestionForm(questionDialog, {
        text: `[AUTO] Duel question ${Date.now()}`,
        type: 'general',
    });
    await duelPage.save(questionDialog);
    await expect(duelPage.categoryRequiredError).toBeVisible();
    await expect(questionDialog).toBeVisible();
    });

test('admin can publish a duel question', async ({ duelPage, existingDuelQuestion }) => {
    const { question } = existingDuelQuestion;
    await duelPage.selectRow(question.text);
    await duelPage.publishSelected();
    await expect(duelPage.questionsPublishedMessage).toBeVisible();
    });

test('admin can delete a duel question', async ({ duelPage, existingDuelQuestion }) => {
    // The delete request can take well over the default timeout on staging (see
    // DuelPage.deleteSelected) - give this test more room to avoid flaking on that alone.
    test.slow();
    const { question } = existingDuelQuestion;
    const row = await duelPage.selectRow(question.text);
    await duelPage.deleteSelected();
    await expect(duelPage.questionsDeletedMessage).toBeVisible();
    await expect(row).toHaveCount(0);
    });

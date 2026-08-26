import { test, expect } from '../../fixtures/challenges.fixture.js';

test('challenges list page is accessible', async ({ page, challengePage }) => {
    await challengePage.goto();
    await expect(page).toHaveURL('/de/challenges');
    await expect(page.getByRole('heading', { name: 'Challenges' })).toBeVisible();
    await expect(challengePage.createNewButton).toBeVisible();
    });

test('create challenge form is accessible', async ({ page, challengePage }) => {
    await challengePage.goto();
    await challengePage.openCreateForm();
    await expect(page).toHaveURL('/de/challenges/create');
    await expect(challengePage.titleInput).toBeVisible();
    await expect(challengePage.orderInput).toBeVisible();
    await expect(challengePage.categoryCombobox).toBeVisible();
    await expect(challengePage.saveButton).toBeVisible();
    });

test('admin can create a new challenge', async ({ challengePage }) => {
    await challengePage.createChallenge();
    await expect(challengePage.successMessage).toBeVisible();
    });

test('challenge cannot be created without a title', async ({ page, challengePage }) => {
    await challengePage.goto();
    await challengePage.openCreateForm();
    await challengePage.fillChallengeForm({ order: `${Date.now()}`, category: 'Mythologie' });
    await challengePage.save();
    await expect(page.getByText('Please input title!')).toBeVisible();
    await expect(page).toHaveURL('/de/challenges/create');
    });

test('challenge cannot be created without an order', async ({ page, challengePage }) => {
    await challengePage.goto();
    await challengePage.openCreateForm();
    await challengePage.fillChallengeForm({ title: `[AUTO] Challenge ${Date.now()}`, category: 'Mythologie' });
    await challengePage.save();
    await expect(page.getByText('Please input order!')).toBeVisible();
    await expect(page).toHaveURL('/de/challenges/create');
    });

test('challenge cannot be created without a category', async ({ page, challengePage }) => {
    await challengePage.goto();
    await challengePage.openCreateForm();
    await challengePage.fillChallengeForm({ title: `[AUTO] Challenge ${Date.now()}`, order: '7' });
    await challengePage.save();
    await expect(page.getByText('Please select a category!')).toBeVisible();
    await expect(page).toHaveURL('/de/challenges/create');
    });

test('admin can add a new level to a challenge', async ({ challengePage, existingChallenge }) => {
    const { levelDialog } = existingChallenge;
    await challengePage.fillLevelForm(levelDialog, {
        title: `[AUTO] Level ${Date.now()}`,
        slogan: `[AUTO] Slogan ${Date.now()}`,
        knowledgePoints: '10',
        selectImage: true,
    });
    await challengePage.saveLevel(levelDialog);
    });

test('level cannot be added without a title', async ({ challengePage, existingChallenge }) => {
    const { levelDialog } = existingChallenge;
    await challengePage.fillLevelForm(levelDialog, {
        slogan: `[AUTO] Slogan ${Date.now()}`,
        knowledgePoints: '10',
        selectImage: true,
    });
    await challengePage.saveLevel(levelDialog);
    await expect(levelDialog.getByText('Please input title!')).toBeVisible();
    await expect(levelDialog).toBeVisible();
    });

test('level cannot be added without a slogan', async ({ challengePage, existingChallenge }) => {
    const { levelDialog } = existingChallenge;
    await challengePage.fillLevelForm(levelDialog, {
        title: `[AUTO] Level ${Date.now()}`,
        knowledgePoints: '10',
        selectImage: true,
    });
    await challengePage.saveLevel(levelDialog);
    await expect(levelDialog.getByText('Please input slogan!')).toBeVisible();
    await expect(levelDialog).toBeVisible();
    });

test('level cannot be added without knowledge points', async ({ challengePage, existingChallenge }) => {
    const { levelDialog } = existingChallenge;
    await challengePage.fillLevelForm(levelDialog, {
        title: `[AUTO] Level ${Date.now()}`,
        slogan: `[AUTO] Slogan ${Date.now()}`,
        selectImage: true,
    });
    await challengePage.saveLevel(levelDialog);
    await expect(levelDialog.getByText('Please input knowledge points!')).toBeVisible();
    await expect(levelDialog).toBeVisible();
    });

test('level cannot be added without an image', async ({ challengePage, existingChallenge }) => {
    const { levelDialog } = existingChallenge;
    await challengePage.fillLevelForm(levelDialog, {
        title: `[AUTO] Level ${Date.now()}`,
        slogan: `[AUTO] Slogan ${Date.now()}`,
        knowledgePoints: '10',
    });
    await challengePage.saveLevel(levelDialog);
    await expect(levelDialog.getByText('Please input image!')).toBeVisible();
    await expect(levelDialog).toBeVisible();
    });

test('admin can add a general question to a level', async ({ challengePage, existingLevel }) => {
    const questionDialog = await challengePage.openAddQuestionDialog();
    await challengePage.fillQuestionForm(questionDialog, {
        text: `[AUTO] Question ${Date.now()}`,
        type: 'general',
    });
    await challengePage.saveQuestion(questionDialog);
    await expect(challengePage.questionCreatedMessage).toBeVisible();
    });

test('admin can add a fillInBlanc question to a level', async ({ challengePage, existingLevel }) => {
    const questionDialog = await challengePage.openAddQuestionDialog();
    await challengePage.fillQuestionForm(questionDialog, {
        text: `[AUTO] The %blanc_1% is missing ${Date.now()}`,
        type: 'fillInBlanc',
    });
    await challengePage.saveQuestion(questionDialog);
    await expect(challengePage.questionCreatedMessage).toBeVisible();
    });

test('admin can add an orderItems question to a level', async ({ challengePage, existingLevel }) => {
    const questionDialog = await challengePage.openAddQuestionDialog();
    await challengePage.fillQuestionForm(questionDialog, {
        text: `[AUTO] Question ${Date.now()}`,
        type: 'orderItems',
    });
    await challengePage.saveQuestion(questionDialog);
    await expect(challengePage.questionCreatedMessage).toBeVisible();
    });

// Publishing a question requires an image even though the UI gives no indication of
// that - a known bug. existingQuestion always attaches one for this reason.
test('admin can publish a question', async ({ challengePage, existingQuestion }) => {
    await challengePage.publishQuestion();
    await expect(challengePage.questionPublishedMessage).toBeVisible();
    });

test('admin can publish a level', async ({ challengePage, publishedQuestion }) => {
    await challengePage.goToChallenge(publishedQuestion.challengeTitle);
    await challengePage.openLevelsTab();
    await challengePage.publishLevel();
    await expect(challengePage.levelPublishedMessage).toBeVisible();
    });

test('level cannot be published without questions', async ({ challengePage, existingChallenge }) => {
    const { levelDialog } = existingChallenge;
    await challengePage.fillLevelForm(levelDialog, {
        title: `[AUTO] Level ${Date.now()}`,
        slogan: `[AUTO] Slogan ${Date.now()}`,
        knowledgePoints: '10',
        selectImage: true,
    });
    await challengePage.saveLevel(levelDialog);
    await challengePage.publishLevel();
    await expect(challengePage.noQuestionsToPublishError).toBeVisible();
    });

test('admin can unpublish a level', async ({ challengePage, publishedLevel }) => {
    await challengePage.unpublishLevel();
    await expect(challengePage.levelUnpublishedMessage).toBeVisible();
    });

test('admin can delete a level', async ({ challengePage, existingChallenge }) => {
    const { levelDialog } = existingChallenge;
    await challengePage.fillLevelForm(levelDialog, {
        title: `[AUTO] Level ${Date.now()}`,
        slogan: `[AUTO] Slogan ${Date.now()}`,
        knowledgePoints: '10',
        selectImage: true,
    });
    await challengePage.saveLevel(levelDialog);
    await challengePage.deleteLevel();
    await expect(challengePage.levelDeletedMessage).toBeVisible();
    });

test('admin can unpublish a question', async ({ challengePage, publishedQuestion }) => {
    await challengePage.unpublishQuestion();
    await expect(challengePage.questionUnpublishedMessage).toBeVisible();
    });

test('admin can delete a question', async ({ challengePage, existingQuestion }) => {
    await challengePage.deleteQuestion();
    await expect(challengePage.questionsDeletedMessage).toBeVisible();
    });

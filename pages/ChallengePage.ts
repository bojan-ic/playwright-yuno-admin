import type { Page, Locator } from '@playwright/test';
import type { AnswerData } from '../utils/types.js';

// Fields of the challenge form. All are optional, so a test can fill only some.
export interface ChallengeFormData {
  title?: string;
  order?: string;
  category?: string;
}

export interface LevelFormData {
  title?: string;
  slogan?: string;
  knowledgePoints?: string;
  selectImage?: boolean;
}

export interface ChallengeQuestionFormData {
  text?: string;
  type?: string;
  selectImage?: boolean;
}

export class ChallengePage {
  page: Page;
  createNewButton: Locator;
  titleInput: Locator;
  orderInput: Locator;
  categoryCombobox: Locator;
  saveButton: Locator;
  successMessage: Locator;
  levelsTab: Locator;
  addLevelButton: Locator;
  levelDialog: Locator;
  addQuestionButton: Locator;
  questionDialog: Locator;
  questionCreatedMessage: Locator;
  publishButton: Locator;
  unpublishButton: Locator;
  deleteIconButton: Locator;
  actionsButton: Locator;
  deleteSelectedMenuItem: Locator;
  confirmOkButton: Locator;
  questionPublishedMessage: Locator;
  questionUnpublishedMessage: Locator;
  questionsDeletedMessage: Locator;
  levelPublishedMessage: Locator;
  levelUnpublishedMessage: Locator;
  levelDeletedMessage: Locator;
  noQuestionsToPublishError: Locator;

  constructor(page: Page) {
    this.page = page;
    this.createNewButton = page.getByRole('button', { name: 'Create New' });
    this.titleInput = page.getByLabel('Title');
    this.orderInput = page.getByLabel('Order');
    this.categoryCombobox = page.getByRole('combobox');
    this.saveButton = page.getByRole('button', { name: 'Save' });
    this.successMessage = page.getByText('Challenge successfully created!');
    this.levelsTab = page.getByRole('tab', { name: 'Levels' });
    this.addLevelButton = page.getByRole('button', { name: 'Add new level' });
    // The drawer's Title input shares id="basic_title" with a hidden field on the
    // Details tab, so its <label for> resolves to the wrong element and it has no
    // accessible name. Scope to the dialog and target the id directly instead.
    this.levelDialog = page.getByRole('dialog', { name: 'Create New Level' });
    this.addQuestionButton = page.getByRole('button', { name: 'New' });
    this.questionDialog = page.getByRole('dialog', { name: 'Question' });
    this.questionCreatedMessage = page.getByText('Question created!');
    // These buttons are reused as-is by both the level list (Levels tab) and the
    // question list (level page) - only one of those tables is on screen at a time.
    this.publishButton = page.getByRole('button', { name: 'Publish', exact: true });
    this.unpublishButton = page.getByRole('button', { name: 'Unpublish', exact: true });
    this.deleteIconButton = page.getByRole('button', { name: 'delete', exact: true });
    // The row-selection toolbar no longer exposes a standalone "Delete selected" button -
    // it's now a menu item inside the "Actions" dropdown.
    this.actionsButton = page.getByRole('button', { name: 'Actions' });
    this.deleteSelectedMenuItem = page.getByRole('menuitem', { name: 'Delete selected' });
    this.confirmOkButton = page.getByRole('button', { name: 'OK' });
    this.questionPublishedMessage = page.getByText('Question published!');
    this.questionUnpublishedMessage = page.getByText('Question unpublished!');
    this.questionsDeletedMessage = page.getByText('Questions successfully deleted.');
    this.levelPublishedMessage = page.getByText('Challenge level successfully published');
    this.levelUnpublishedMessage = page.getByText('Challenge level successfully unpublished');
    this.levelDeletedMessage = page.getByText('Level deleted');
    this.noQuestionsToPublishError = page.getByText('There are no questions defined in the quiz(at least one should be defined).');
  }

  async goto() {
    await this.page.goto('/de/challenges');
  }

  async openCreateForm() {
    await this.createNewButton.click();
  }

  async fillChallengeForm({ title, order, category }: ChallengeFormData = {}) {
    if (title !== undefined) await this.titleInput.fill(title);
    if (order !== undefined) await this.orderInput.fill(order);
    if (category !== undefined) {
      await this.categoryCombobox.click();
      await this.page.getByText(category).click();
    }
  }

  async save() {
    await this.saveButton.click();
  }

  async createChallenge({ title, order, category = 'Mythologie' }: ChallengeFormData = {}) {
    const challenge = {
      title: title ?? `[AUTO] Challenge ${Date.now()}`,
      order: order ?? `${Date.now()}`,
    };
    await this.goto();
    await this.openCreateForm();
    await this.fillChallengeForm({ ...challenge, category });
    await this.save();
    await this.successMessage.waitFor({ state: 'visible' });
    return challenge;
  }

  async openLevelsTab() {
    await this.levelsTab.click();
    await this.page.waitForLoadState('networkidle');
    await this.successMessage.waitFor({ state: 'hidden' });
  }

  async openAddLevelDialog() {
    await this.addLevelButton.click();
    return this.levelDialog;
  }

  // Publishing requires an image, the same undocumented requirement noted on
  // CoursePage/DuelPage/QuestPage. The "Find" button opens a "Find media" dialog nested
  // inside the enclosing dialog; scoping by role name there is unreliable, so the last
  // visible .ant-modal is used instead.
  async attachImage(dialog: Locator) {
    const findMediaModal = this.page.locator('.ant-modal:visible').last();
    await dialog.getByRole('button', { name: 'search Find' }).click();
    await findMediaModal.waitFor({ state: 'visible' });
    await this.page.waitForLoadState('networkidle');
    // The media grid keeps re-rendering cards as thumbnails finish loading, which can
    // detach an already-located "Use" element mid-click - retry against a fresh locator.
    for (let attempt = 0; attempt < 8; attempt++) {
      try {
        await findMediaModal.getByText('Use', { exact: true }).first().click({ timeout: 5000 });
        return;
      } catch (error) {
        if (attempt === 7) throw error;
      }
    }
  }

  async fillLevelForm(levelDialog: Locator, { title, slogan, knowledgePoints, selectImage = false }: LevelFormData = {}) {
    if (title !== undefined) {
      const titleInput = levelDialog.locator('#basic_title');
      await titleInput.waitFor({ state: 'visible' });
      await titleInput.fill(title);
    }
    if (slogan !== undefined) {
      await levelDialog.getByRole('textbox', { name: '* Slogan :' }).fill(slogan);
    }
    if (knowledgePoints !== undefined) {
      await levelDialog.getByRole('spinbutton', { name: '* Knowledge Points :' }).fill(knowledgePoints);
    }
    if (selectImage) {
      await this.attachImage(levelDialog);
    }
  }

  async saveLevel(levelDialog: Locator) {
    await levelDialog.getByRole('button', { name: 'Save' }).click();
  }

  async openLevel(levelTitle: string) {
    await this.page.getByRole('link', { name: levelTitle }).click();
    await this.page.waitForLoadState('networkidle');
  }

  async openAddQuestionDialog() {
    await this.addQuestionButton.click();
    return this.questionDialog;
  }

  // The type field is an antd search combobox whose dropdown renders the option list
  // twice (a visible virtualized list plus a hidden a11y clone), so clicking an option
  // directly is unreliable. Navigate with the keyboard instead, tracking the highlighted
  // option via aria-activedescendant until it matches the requested type.
  async selectQuestionType(questionDialog: Locator, type: string) {
    const typeCombobox = questionDialog.getByRole('combobox');
    await typeCombobox.click();
    for (let i = 0; i < 20; i++) {
      const activeId = await typeCombobox.getAttribute('aria-activedescendant');
      const activeText = activeId ? await this.page.locator(`#${activeId}`).textContent() : null;
      if (activeText === type) break;
      await this.page.keyboard.press('ArrowDown');
    }
    await this.page.keyboard.press('Enter');
  }

  async fillQuestionForm(questionDialog: Locator, { text, type, selectImage = false }: ChallengeQuestionFormData = {}) {
    if (text !== undefined) await questionDialog.getByLabel('Text').fill(text);
    if (type !== undefined) await this.selectQuestionType(questionDialog, type);
    if (selectImage) {
      await this.attachImage(questionDialog);
    }
  }

  async saveQuestion(questionDialog: Locator) {
    await questionDialog.getByRole('button', { name: 'Save' }).click();
  }

  // The Answers section only renders its inputs after the question's first save,
  // so this must run after an initial saveQuestion() call.
  async fillAnswers(questionDialog: Locator, answers: AnswerData[]) {
    for (let i = 0; i < answers.length; i++) {
      const { text, isCorrect } = answers[i];
      if (text !== undefined) await questionDialog.locator(`#answers_${i}_text`).fill(text);
      if (isCorrect) await questionDialog.locator(`#answers_${i}_isCorrect`).click();
    }
  }

  async closeQuestionDialog(questionDialog: Locator) {
    await questionDialog.locator('button').filter({ hasText: 'Close' }).click();
  }

  async goToChallenge(challengeTitle: string) {
    await this.page.getByRole('link', { name: challengeTitle }).click();
    await this.page.waitForLoadState('networkidle');
  }

  async publishLevel() {
    await this.publishButton.click();
    await this.confirmOkButton.click();
  }

  async unpublishLevel() {
    await this.unpublishButton.click();
    await this.confirmOkButton.click();
  }

  async deleteLevel() {
    // Called right after saveLevel(), which doesn't wait for the table to finish
    // re-rendering the new row - clicking the icon before that settles can land on an
    // element mid-replacement and silently fail to open the confirm modal.
    await this.page.waitForLoadState('networkidle');
    // Confirm the click actually opened the modal - if the icon lands on a stale
    // element it fails silently (no error, no modal), so a fresh retry is only
    // detectable by checking for the modal rather than the click resolving.
    for (let attempt = 0; attempt < 3; attempt++) {
      await this.deleteIconButton.click();
      try {
        await this.confirmOkButton.click({ timeout: 5000 });
        return;
      } catch (error) {
        if (attempt === 2) throw error;
      }
    }
  }

  // Unlike levels, publishing/unpublishing a question takes effect immediately,
  // with no confirmation dialog.
  async publishQuestion() {
    await this.publishButton.click();
  }

  async unpublishQuestion() {
    await this.unpublishButton.click();
  }

  async deleteQuestion() {
    await this.page.locator('td.ant-table-cell input[type="checkbox"]').first().click();
    await this.actionsButton.click();
    await this.deleteSelectedMenuItem.click();
    await this.confirmOkButton.click();
  }
}

import type { Page, Locator } from '@playwright/test';
import type { AnswerData } from '../utils/types.js';

// Fields of the quest form. All are optional, so a test can fill only some.
export interface QuestFormData {
  title?: string;
  category?: string;
}

export interface LearningBlockFormData {
  title?: string;
}

export interface QuestQuestionFormData {
  text?: string;
  type?: string;
}

export class QuestPage {
  page: Page;
  createNewButton: Locator;
  questDialog: Locator;
  questCreatedMessage: Locator;
  learningBlocksTab: Locator;
  addLearningBlockButton: Locator;
  learningBlockDialog: Locator;
  learningBlockCreatedMessage: Locator;
  newQuestionButton: Locator;
  questionDialog: Locator;
  questionCreatedMessage: Locator;
  actionsButton: Locator;
  questionsPublishedMessage: Locator;
  questionsUnpublishedMessage: Locator;
  questionsDeletedMessage: Locator;
  learningBlocksPublishedMessage: Locator;
  learningBlocksUnpublishedMessage: Locator;
  learningBlocksDeletedMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.createNewButton = page.getByRole('button', { name: 'Create New' });
    this.questDialog = page.getByRole('dialog', { name: 'Create New Quest' });
    this.questCreatedMessage = page.getByText('Quest created successfully!');
    this.learningBlocksTab = page.getByRole('tab', { name: 'Learning Blocks' });
    this.addLearningBlockButton = page.getByRole('button', { name: 'Add Learning Block' });
    this.learningBlockDialog = page.getByRole('dialog', { name: 'Create New Learning Block' });
    this.learningBlockCreatedMessage = page.getByText('Learning block created successfully!');
    this.newQuestionButton = page.getByRole('button', { name: 'New question' });
    this.questionDialog = page.getByRole('dialog', { name: 'Quest Question' });
    this.questionCreatedMessage = page.getByText('Question created!');
    // Reused as-is for both the learning block list (Learning Blocks tab) and the
    // question list (learning block page) - only one of those tables is on screen at a
    // time. Regex is required since the accessible name gains a "(N)" suffix once a row
    // is selected (e.g. "Actions (1)").
    this.actionsButton = page.getByRole('button', { name: /^Actions/ });
    this.questionsPublishedMessage = page.getByText('Selected questions published successfully!');
    this.questionsUnpublishedMessage = page.getByText('Selected questions unpublished successfully!');
    this.questionsDeletedMessage = page.getByText('Selected questions deleted successfully!');
    this.learningBlocksPublishedMessage = page.getByText('Selected learning blocks published successfully!');
    this.learningBlocksUnpublishedMessage = page.getByText('Selected learning blocks unpublished successfully!');
    this.learningBlocksDeletedMessage = page.getByText('Selected learning blocks deleted successfully!');
  }

  async goto() {
    await this.page.goto('/de/all/quests');
  }

  async openCreateForm() {
    await this.createNewButton.click();
    return this.questDialog;
  }

  // The Category/Type comboboxes are antd search selects whose dropdown renders the
  // option list twice (a visible virtualized list plus a hidden a11y clone whose text
  // is the option's GUID, not its label) - the same quirk documented in ChallengePage/
  // DuelPage. Unlike those pages, the a11y clone here is also what aria-activedescendant
  // points to, so ChallengePage's keyboard-nav workaround can't be reused (it would
  // compare against GUIDs, never the label) - filtering the visible clone by its exact
  // label and clicking is the only option. The option list keeps re-rendering while
  // open though, which can detach an already-located option mid-click, so re-open the
  // dropdown and re-locate on each retry rather than reusing a stale locator.
  async selectDropdownOption(comboLocator: Locator, optionText: string) {
    const option = this.page.locator('.ant-select-item-option:visible').filter({ hasText: new RegExp(`^${optionText}$`) });
    for (let attempt = 0; attempt < 5; attempt++) {
      await comboLocator.click();
      try {
        await option.first().click({ timeout: 5000 });
        return;
      } catch (error) {
        if (attempt === 4) throw error;
      }
    }
  }

  // Category is selected before Title is filled: opening this drawer kicks off several
  // API calls (categories, courses, quest-categories) that finish by re-rendering the
  // form, which wipes out anything already typed into Title - selecting Category first
  // takes long enough (its own retry loop) to land after that reset settles.
  async fillQuestForm(questDialog: Locator, { title, category }: QuestFormData = {}) {
    if (category !== undefined) await this.selectDropdownOption(questDialog.locator('#questForm_categoryId'), category);
    if (title !== undefined) await questDialog.locator('#questForm_title').fill(title);
  }

  async save(dialog: Locator) {
    await dialog.getByRole('button', { name: 'Save' }).click();
  }

  async createQuest({ title, category = 'Geschichte' }: QuestFormData = {}) {
    // Quests all share one overview list regardless of who created them, so a bare
    // Date.now() title can collide across parallel workers landing in the same
    // millisecond (unlike learning block/question titles, which only ever need to be
    // unique within one quest's own page) - the random suffix avoids that.
    const quest = { title: title ?? `[AUTO] Quest ${Date.now()}-${Math.random().toString(36).slice(2, 8)}` };
    await this.goto();
    const questDialog = await this.openCreateForm();
    // Opening this drawer kicks off several chained API calls (categories, courses,
    // quest-categories) that re-render the form at an unpredictable point once they
    // resolve, wiping out both fields already filled in - how late that happens scales
    // with server load, so a fixed wait can't be trusted. Instead, refill both fields
    // and only proceed once Title has actually stuck immediately before Save.
    const titleInput = questDialog.locator('#questForm_title');
    for (let attempt = 0; attempt < 8; attempt++) {
      await this.fillQuestForm(questDialog, { ...quest, category });
      if (await titleInput.inputValue() === quest.title) break;
    }
    await this.save(questDialog);
    await this.questCreatedMessage.waitFor({ state: 'visible' });
    return quest;
  }

  // Used from the quests overview list (e.g. right after createQuest()). Searches by
  // title first rather than clicking the link directly - the list is paginated and
  // shared across every quest ever created on staging, so a freshly created quest is
  // not guaranteed to be on the first page (or rendered yet) by the time this runs,
  // especially under parallel test execution.
  async openQuestFromOverview(questTitle: string) {
    const searchInput = this.page.locator('input[placeholder="Quick search"]');
    await searchInput.fill(questTitle);
    await searchInput.press('Enter');
    // Submitting leaves the search's own suggestion dropdown (every quest title,
    // unfiltered) open and rendered on top of the page - it isn't tied to this view and
    // stays visible across later navigation, intercepting clicks there. Escape closes it.
    await searchInput.press('Escape');
    await this.page.waitForLoadState('networkidle');
    await this.openQuest(questTitle);
  }

  // Used to navigate back to a quest from one of its own subpages (e.g. a learning
  // block's question list) via its breadcrumb link, which is always present regardless
  // of the overview list's pagination.
  async openQuest(questTitle: string) {
    await this.page.getByRole('link', { name: questTitle }).click();
    await this.page.waitForLoadState('networkidle');
  }

  async openLearningBlocksTab() {
    await this.learningBlocksTab.click();
    await this.page.waitForLoadState('networkidle');
  }

  async openAddLearningBlockDialog() {
    await this.addLearningBlockButton.click();
    return this.learningBlockDialog;
  }

  async fillLearningBlockForm(learningBlockDialog: Locator, { title }: LearningBlockFormData = {}) {
    if (title !== undefined) await learningBlockDialog.locator('#learningBlockForm_title').fill(title);
  }

  async saveLearningBlock(learningBlockDialog: Locator) {
    await this.save(learningBlockDialog);
  }

  async openLearningBlock(blockTitle: string) {
    await this.page.getByRole('link', { name: blockTitle }).click();
    await this.page.waitForLoadState('networkidle');
  }

  async openAddQuestionDialog() {
    await this.newQuestionButton.click();
    return this.questionDialog;
  }

  async fillQuestionForm(questionDialog: Locator, { text, type }: QuestQuestionFormData = {}) {
    if (text !== undefined) await questionDialog.locator('#questionForm_text').fill(text);
    if (type !== undefined) await this.selectDropdownOption(questionDialog.locator('#questionForm_type'), type);
  }

  async saveQuestion(questionDialog: Locator) {
    await this.save(questionDialog);
  }

  // Publishing requires an image, even for otherwise-valid questions (the same
  // undocumented requirement noted on ChallengePage/DuelPage). The "Find" button opens a
  // "Find media" dialog nested inside the enclosing dialog; scoping by role name there is
  // unreliable, so the last visible .ant-modal is used instead. Some forms (e.g. the
  // learning block dialog) have a second "Find" button for Audio, so `.first()` always
  // targets the image one, which comes first in DOM order.
  async attachImage(dialog: Locator) {
    const findMediaModal = this.page.locator('.ant-modal:visible').last();
    await dialog.getByRole('button', { name: 'search Find' }).first().click();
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

  // Unlike a question's image, a learning block's cover image opens a "Crop Image"
  // dialog after "Use" is clicked, which must be confirmed with its own Save before the
  // crop is applied and the image is attached.
  async attachLearningBlockImage(learningBlockDialog: Locator) {
    await this.attachImage(learningBlockDialog);
    const cropDialog = this.page.getByRole('dialog', { name: 'Crop Image' });
    await cropDialog.getByRole('button', { name: 'Save' }).click();
    // Cropping re-uploads the image, which can take a while - give it more room than
    // the default timeout (observed occasionally exceeding 15s under staging load).
    await cropDialog.waitFor({ state: 'hidden', timeout: 25000 });
  }

  // The Answers section only swaps its "Please save question..." placeholder for real
  // inputs once the save request actually completes, so callers that need the answer
  // fields must wait on this after the first saveQuestion().
  async waitForAnswersReady(questionDialog: Locator) {
    await questionDialog.locator('#answers_0_text').waitFor({ state: 'visible' });
  }

  async fillAnswers(questionDialog: Locator, answers: AnswerData[]) {
    for (let i = 0; i < answers.length; i++) {
      const { text, isCorrect } = answers[i];
      if (text !== undefined) await questionDialog.locator(`#answers_${i}_text`).fill(text);
      if (isCorrect) await questionDialog.locator(`#answers_${i}_isCorrect`).click();
    }
  }

  // Occasionally the first click on Close is swallowed while the dialog is still
  // settling from the preceding save, leaving it open - retry until it actually closes.
  async closeQuestionDialog(questionDialog: Locator) {
    const closeButton = questionDialog.locator('button').filter({ hasText: 'Close' });
    for (let attempt = 0; attempt < 3; attempt++) {
      await closeButton.click();
      try {
        await questionDialog.waitFor({ state: 'hidden', timeout: 5000 });
        return;
      } catch (error) {
        if (attempt === 2) throw error;
      }
    }
  }

  getRow(text: string) {
    return this.page.locator('tr', { hasText: text });
  }

  async selectRow(text: string) {
    const row = this.getRow(text);
    await row.locator('input[type="checkbox"]').click();
    return row;
  }

  // Publish, unpublish and delete are only available through the Actions dropdown on
  // the list page, not as direct row buttons.
  async openActionsMenu() {
    await this.actionsButton.click();
  }

  async publishSelected() {
    await this.openActionsMenu();
    await this.page.getByRole('menuitem').filter({ hasText: /^Publish selected/ }).click();
    const modal = this.page.locator('.ant-modal:visible');
    await modal.getByRole('button', { name: 'Publish', exact: true }).click();
    await modal.waitFor({ state: 'hidden', timeout: 15000 });
  }

  async unpublishSelected() {
    await this.openActionsMenu();
    await this.page.getByRole('menuitem').filter({ hasText: /^Unpublish selected/ }).click();
    const modal = this.page.locator('.ant-modal:visible');
    await modal.getByRole('button', { name: 'Unpublish', exact: true }).click();
    await modal.waitFor({ state: 'hidden', timeout: 15000 });
  }

  async deleteSelected() {
    await this.openActionsMenu();
    await this.page.getByRole('menuitem').filter({ hasText: /^Delete selected/ }).click();
    const modal = this.page.locator('.ant-modal:visible');
    await modal.getByRole('button', { name: 'Delete', exact: true }).click();
    await modal.waitFor({ state: 'hidden', timeout: 15000 });
  }
}

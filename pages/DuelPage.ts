import type { Page, Locator } from '@playwright/test';
import type { AnswerData } from '../utils/types.js';

// Fields of the duel question form. All are optional, so a test can fill only some.
export interface DuelQuestionFormData {
  text?: string;
  type?: string;
  category?: string;
}

export class DuelPage {
  page: Page;
  newQuestionButton: Locator;
  actionsButton: Locator;
  questionDialog: Locator;
  questionCreatedMessage: Locator;
  questionsPublishedMessage: Locator;
  questionsDeletedMessage: Locator;
  categoryRequiredError: Locator;

  constructor(page: Page) {
    this.page = page;
    this.newQuestionButton = page.getByRole('button', { name: 'New duel question' });
    this.actionsButton = page.getByRole('button', { name: 'Actions' });
    this.questionDialog = page.getByRole('dialog', { name: 'Duel Question' });
    this.questionCreatedMessage = page.getByText('Question created!');
    this.questionsPublishedMessage = page.getByText('Selected duel questions published.');
    this.questionsDeletedMessage = page.getByText('Selected duel questions removed.');
    this.categoryRequiredError = page.getByText('Please select duel category');
  }

  async goto() {
    await this.page.goto('/de/duel/questions');
  }

  async openCreateForm() {
    await this.newQuestionButton.click();
    return this.questionDialog;
  }

  // The Type/Duel category comboboxes are antd search selects whose dropdown renders
  // the option list twice (a visible virtualized list plus a hidden a11y clone whose
  // text is the option's GUID, not its label) - the same quirk documented in
  // ChallengePage. Filtering the visible clone by its exact label avoids both the
  // hidden-clone mismatch and picking a superstring option (e.g. "pairsImageText").
  async selectDropdownOption(comboLocator: Locator, optionText: string) {
    await comboLocator.click();
    const option = this.page.locator('.ant-select-item-option:visible').filter({ hasText: new RegExp(`^${optionText}$`) });
    await option.first().click();
  }

  async fillQuestionForm(questionDialog: Locator, { text, type, category }: DuelQuestionFormData = {}) {
    if (text !== undefined) await questionDialog.getByLabel('Text').fill(text);
    if (type !== undefined) await this.selectDropdownOption(questionDialog.locator('#questionForm_type'), type);
    if (category !== undefined) await this.selectDropdownOption(questionDialog.locator('#questionForm_categoryId'), category);
  }

  async save(questionDialog: Locator) {
    await questionDialog.getByRole('button', { name: 'Save' }).click();
  }

  // The Answers section only swaps its "Please save question..." placeholder for real
  // inputs once the save request actually completes - waiting for the Save button click
  // to resolve is not enough, so callers that need the answer fields (attachImage,
  // fillAnswers) must wait on this after the first save().
  async waitForAnswersReady(questionDialog: Locator) {
    await questionDialog.locator('#answers_0_text').waitFor({ state: 'visible' });
  }

  // Publishing requires an image, even for otherwise-valid questions (the same
  // undocumented requirement noted on ChallengePage). The "Find" button opens a
  // "Find media" dialog nested inside the "Duel Question" dialog; scoping by role
  // name there is unreliable, so the last visible .ant-modal is used instead.
  async attachImage(questionDialog: Locator) {
    const findMediaModal = this.page.locator('.ant-modal:visible').last();
    await questionDialog.getByRole('button', { name: 'search Find' }).click();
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

  // The Answers section only renders its four inputs after the question's first save,
  // so this must run after an initial save() call.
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

  getRow(questionText: string) {
    return this.page.locator('tr', { hasText: questionText });
  }

  async selectRow(questionText: string) {
    const row = this.getRow(questionText);
    await row.locator('input[type="checkbox"]').click();
    return row;
  }

  // Publish and delete are only available through the Actions dropdown on the list
  // page, not as direct row buttons.
  async openActionsMenu() {
    await this.actionsButton.click();
  }

  // Both confirmations can take several seconds to resolve on staging (the delete
  // request in particular, ~7s - presumably cleaning up the associated image asset),
  // so wait for the modal to close rather than a fixed delay.
  async publishSelected() {
    await this.openActionsMenu();
    await this.page.getByRole('menuitem').filter({ hasText: /^Publish \(/ }).click();
    const modal = this.page.locator('.ant-modal:visible');
    await modal.getByRole('button', { name: 'Publish', exact: true }).click();
    await modal.waitFor({ state: 'hidden', timeout: 25000 });
  }

  async deleteSelected() {
    await this.openActionsMenu();
    await this.page.getByRole('menuitem').filter({ hasText: /^Delete selected/ }).click();
    const modal = this.page.locator('.ant-modal:visible');
    await modal.getByRole('button', { name: 'Delete', exact: true }).click();
    // Confirmed via network trace: the DELETE request itself normally resolves in
    // ~7-8s (cleaning up the associated image asset) but has been observed taking well
    // over 25s under staging load - give it a lot more room rather than fail on
    // backend tail latency (the calling test also marks itself test.slow()).
    await modal.waitFor({ state: 'hidden', timeout: 40000 });
  }

  // Teardown for [AUTO] data: deletes every question on the list whose text carries the
  // [AUTO] marker, one page of the list per pass (rows are only selectable on the
  // current page), until none are left. Only meant to run once the whole suite is done
  // (see global-teardown.ts) - deleting by marker mid-run would remove questions that
  // parallel tests are still using. Returns how many rows it deleted.
  async deleteAllAutoQuestions({ maxPasses = 20 }: { maxPasses?: number } = {}) {
    let deleted = 0;
    for (let pass = 0; pass < maxPasses; pass++) {
      await this.goto();
      // The table renders a "No data" placeholder first and fills in once the request
      // resolves - after networkidle, so that alone isn't enough to trust the row count.
      await this.page.locator('tr.ant-table-row').first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
      const rows = this.page.locator('tr.ant-table-row', { hasText: '[AUTO]' });
      const count = await rows.count();
      if (count === 0) break;
      for (let i = 0; i < count; i++) {
        await rows.nth(i).locator('input[type="checkbox"]').click();
      }
      await this.deleteSelected();
      deleted += count;
    }
    return deleted;
  }
}

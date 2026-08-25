export class ChallengePage {
  constructor(page) {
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
  }

  async goto() {
    await this.page.goto('/de/challenges');
  }

  async openCreateForm() {
    await this.createNewButton.click();
  }

  async fillChallengeForm({ title, order, category } = {}) {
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

  async createChallenge({ title, order, category = 'Mythologie' } = {}) {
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

  async fillLevelForm(levelDialog, { title, slogan, knowledgePoints, selectImage = false } = {}) {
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
      await levelDialog.getByRole('button', { name: 'search Find' }).click();
      await this.page.getByRole('img', { name: 'object_Pantheon' }).click();
    }
  }

  async saveLevel(levelDialog) {
    await levelDialog.getByRole('button', { name: 'Save' }).click();
  }

  async openLevel(levelTitle) {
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
  async selectQuestionType(questionDialog, type) {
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

  async fillQuestionForm(questionDialog, { text, type } = {}) {
    if (text !== undefined) await questionDialog.getByLabel('Text').fill(text);
    if (type !== undefined) await this.selectQuestionType(questionDialog, type);
  }

  async saveQuestion(questionDialog) {
    await questionDialog.getByRole('button', { name: 'Save' }).click();
  }
}

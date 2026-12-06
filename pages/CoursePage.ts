import type { Page, Locator } from '@playwright/test';
import type { AnswerData } from '../utils/types.js';

// Fields of the course form. All are optional, so a test can fill only some.
export interface CourseFormData {
  title?: string;
  order?: string;
  category?: string;
}

export interface PlaylistFormData {
  title?: string;
  description?: string;
}

export interface StoryFormData {
  title?: string;
  slogan?: string;
  duration?: string;
}

export interface CourseQuestionFormData {
  text?: string;
  type?: string;
}

export class CoursePage {
  page: Page;
  createNewButton: Locator;
  titleInput: Locator;
  orderInput: Locator;
  categoryCombobox: Locator;
  createButton: Locator;
  saveButton: Locator;
  courseCreatedMessage: Locator;
  coursesPublishedMessage: Locator;
  searchInput: Locator;
  actionsButton: Locator;
  playlistsTab: Locator;
  addPlaylistButton: Locator;
  newPlaylistDialog: Locator;
  playlistOverviewTab: Locator;
  playlistDetailsTab: Locator;
  storyQuizzesTab: Locator;
  playlistQuizTab: Locator;
  addStoryButton: Locator;
  newStoryDialog: Locator;
  newQuestionButton: Locator;
  storyQuizQuestionDialog: Locator;
  playlistQuizQuestionDialog: Locator;
  questionCreatedMessage: Locator;
  storiesPublishedMessage: Locator;
  storyQuizQuestionsPublishedMessage: Locator;
  playlistQuizQuestionPublishedMessage: Locator;
  playlistPublishedMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.createNewButton = page.getByRole('button', { name: 'Create New' });
    this.titleInput = page.getByRole('textbox', { name: '* Title :' });
    this.orderInput = page.getByRole('spinbutton', { name: '* Order in category :' });
    // Status is the only other ant-select on the create-course page and is always
    // disabled (fixed to "new"), so this reliably resolves to the Category select.
    this.categoryCombobox = page.locator('.ant-select:not(.ant-select-disabled)');
    this.createButton = page.getByRole('button', { name: 'Create' });
    this.saveButton = page.getByRole('button', { name: 'Save' });
    this.courseCreatedMessage = page.getByText('Course successfully created.');
    this.coursesPublishedMessage = page.getByText('Courses are successfully published!');
    this.searchInput = page.locator('input[placeholder="Quick search"]');
    this.actionsButton = page.getByRole('button', { name: /^Actions/ });
    this.playlistsTab = page.getByRole('tab', { name: 'Playlists' });
    this.addPlaylistButton = page.getByRole('button', { name: 'New' });
    this.newPlaylistDialog = page.getByRole('dialog', { name: 'New playlist' });
    // "Overivew" is a misspelling baked into the product UI, not a typo here.
    this.playlistOverviewTab = page.getByRole('tab', { name: 'Overivew' });
    this.playlistDetailsTab = page.getByRole('tab', { name: 'Details' });
    this.storyQuizzesTab = page.getByRole('tab', { name: 'Story Quizzes' });
    this.playlistQuizTab = page.getByRole('tab', { name: 'Playlist Quiz' });
    this.addStoryButton = page.getByRole('button', { name: 'New story' });
    this.newStoryDialog = page.getByRole('dialog', { name: 'New story' });
    this.newQuestionButton = page.getByRole('button', { name: 'New question' });
    this.storyQuizQuestionDialog = page.getByRole('dialog', { name: 'Story quiz question' });
    this.playlistQuizQuestionDialog = page.getByRole('dialog', { name: 'Playlist quiz question' });
    this.questionCreatedMessage = page.getByText('Question created!');
    this.storiesPublishedMessage = page.getByText('Stories published!');
    this.storyQuizQuestionsPublishedMessage = page.getByText('Selected questions published.');
    this.playlistQuizQuestionPublishedMessage = page.getByText('Question published!');
    this.playlistPublishedMessage = page.getByText('Playlist successfully published.');
  }

  async goto() {
    await this.page.goto('/de/all/courses');
  }

  async openCreateForm() {
    await this.createNewButton.click();
  }

  // The Category/Status comboboxes are antd search selects whose dropdown renders the
  // option list twice (a visible virtualized list plus a hidden a11y clone) - the same
  // quirk documented in ChallengePage/DuelPage/QuestPage. Filtering the visible clone by
  // its exact label avoids both the hidden-clone mismatch and picking a superstring
  // option. The option list keeps re-rendering while open, which can detach an
  // already-located option mid-click, so re-open the dropdown and re-locate on retry.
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

  // Category is selected before Title is filled: opening this form kicks off API calls
  // (e.g. categories) that finish by re-rendering the form, which can wipe out Title if
  // it was already filled in - the same quirk documented on QuestPage.createQuest.
  // Selecting category first takes long enough (its own retry loop) to land after that
  // reset settles.
  async fillCourseForm({ title, order, category }: CourseFormData = {}) {
    if (category !== undefined) await this.selectDropdownOption(this.categoryCombobox, category);
    if (title !== undefined) await this.titleInput.fill(title);
    if (order !== undefined) await this.orderInput.fill(order);
  }

  async createCourse({ title, order, category = 'Mythologie' }: CourseFormData = {}) {
    const course = {
      title: title ?? `[AUTO] Course ${Date.now()}`,
      order: order ?? `${Date.now()}`,
    };
    await this.goto();
    await this.openCreateForm();
    // Refill and only proceed once Title has actually stuck immediately before
    // creating - how late the reset above happens scales with server load, so a fixed
    // wait can't be trusted.
    for (let attempt = 0; attempt < 8; attempt++) {
      await this.fillCourseForm({ ...course, category });
      if (await this.titleInput.inputValue() === course.title) break;
    }
    await this.createButton.click();
    await this.courseCreatedMessage.waitFor({ state: 'visible' });
    return course;
  }

  // Courses share one overview list regardless of who created them and it's paginated,
  // so a freshly created course is not guaranteed to be on the first page - the same
  // reasoning as QuestPage.openQuestFromOverview. Publishing happens right on this list
  // (select row -> Actions), so unlike QuestPage this doesn't navigate into the course.
  async searchCourse(courseTitle: string) {
    await this.goto();
    await this.searchInput.fill(courseTitle);
    await this.searchInput.press('Enter');
    await this.page.waitForLoadState('networkidle');
  }

  getRow(text: string) {
    return this.page.locator('tr', { hasText: text });
  }

  async selectRow(text: string) {
    const row = this.getRow(text);
    await row.locator('input[type="checkbox"]').click();
    return row;
  }

  async openActionsMenu() {
    await this.actionsButton.click();
  }

  // Publishing a course only requires it to have at least one already-published
  // playlist (see publishPlaylist) - otherwise the confirmation succeeds but the
  // course silently stays unpublished.
  async publishCourseSelected() {
    await this.openActionsMenu();
    await this.page.getByRole('menuitem').filter({ hasText: /^Publish selected/ }).click();
    const modal = this.page.locator('.ant-modal:visible').last();
    await modal.getByRole('button', { name: 'OK' }).click();
    await modal.waitFor({ state: 'hidden', timeout: 15000 });
    // The confirmation toast can take a while to arrive on staging, and antd auto-
    // dismisses it after a few seconds - wait for it here rather than leaving a fixed
    // default timeout to the caller.
    await this.coursesPublishedMessage.waitFor({ state: 'visible', timeout: 15000 });
  }

  async openPlaylistsTab() {
    await this.playlistsTab.click();
    await this.page.waitForLoadState('networkidle');
  }

  async openAddPlaylistDialog() {
    await this.addPlaylistButton.click();
    await this.newPlaylistDialog.waitFor({ state: 'visible' });
    await this.page.waitForLoadState('networkidle');
    return this.newPlaylistDialog;
  }

  // The dialog reuses id="basic_title" for both the real Title field (a <textarea>,
  // first in DOM order) and the unrelated Quiz Title field (an <input>, second) - a
  // duplicate-id bug distinct from, but in the same spirit as, the broken label
  // associations documented on ChallengePage/QuestPage. .first() always resolves to
  // the real Title.
  //
  // Call this AFTER attachImage(), not before: selecting an image re-renders the form
  // once the request resolves, at an unpredictable point that can wipe out Title/
  // Description if they were already filled in (the same class of quirk documented on
  // QuestPage.createQuest, but triggered by the image step here instead of a category
  // select). Refilling until Title has actually stuck, right up to the point Save is
  // clicked, is the only reliable way to land after that reset.
  async fillPlaylistForm(dialog: Locator, { title, description }: PlaylistFormData = {}) {
    const titleInput = dialog.locator('#basic_title').first();
    for (let attempt = 0; attempt < 8; attempt++) {
      if (title !== undefined) await titleInput.fill(title);
      if (description !== undefined) await dialog.locator('#basic_description').fill(description);
      if (title === undefined || await titleInput.inputValue() === title) break;
    }
  }

  // Publishing requires an image, the same undocumented requirement noted on
  // ChallengePage/DuelPage/QuestPage. The "Find" button opens a "Find media" dialog
  // nested inside the enclosing dialog; scoping by role name there is unreliable, so
  // the last visible .ant-modal is used instead. `target` defaults to the whole dialog
  // (a single Find button, e.g. playlist/quiz question images) but can be narrowed to
  // one field via fieldByLabel() when a dialog has several (e.g. a story's images).
  async attachImage(dialog: Locator, target: Locator = dialog) {
    const findMediaModal = this.page.locator('.ant-modal:visible').last();
    await target.getByRole('button', { name: 'search Find' }).first().click();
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

  // Unlike every other media field on this page, a story's fields (Original Image,
  // Cropped Image, Audio, Video) all share the generic "search Find" accessible name,
  // so a plain role lookup can't tell them apart. Scoping to the ant-form-item whose
  // label carries the field's title attribute picks out the right one regardless of
  // field order. Playwright requires the `has` locator to be page-rooted rather than
  // scoped to `dialog`, or the filter silently matches nothing.
  fieldByLabel(dialog: Locator, label: string) {
    return dialog.locator('.ant-form-item').filter({ has: this.page.locator(`label[title="${label}"]`) });
  }

  // Publishing a story requires an Original Image and an Audio file, neither of which
  // is marked required on the form (the API rejects publish otherwise with
  // story.imageNotFound / story.audioNotFound).
  async attachStoryImage(dialog: Locator) {
    await this.attachImage(dialog, this.fieldByLabel(dialog, 'Original Image'));
  }

  // The audio picker is a plain list of existing audio files (no "Use" button) -
  // clicking a row attaches it directly and closes the modal.
  async attachStoryAudio(dialog: Locator) {
    const field = this.fieldByLabel(dialog, 'Audio');
    const findMediaModal = this.page.locator('.ant-modal:visible').last();
    await field.getByRole('button', { name: 'search Find' }).click();
    await findMediaModal.waitFor({ state: 'visible' });
    await this.page.waitForLoadState('networkidle');
    await findMediaModal.locator('li.ant-list-item').first().click();
  }

  async savePlaylist(dialog: Locator) {
    await dialog.getByRole('button', { name: 'Save' }).click();
    await dialog.waitFor({ state: 'hidden', timeout: 15000 });
  }

  // Used from the Playlists tab table (e.g. right after creating one).
  async openPlaylist(playlistTitle: string) {
    await this.page.getByRole('link', { name: playlistTitle }).click();
    await this.page.waitForLoadState('networkidle');
  }

  async openPlaylistDetailsTab() {
    await this.playlistDetailsTab.click();
    await this.page.waitForLoadState('networkidle');
  }

  async openStoryQuizzesTab() {
    await this.storyQuizzesTab.click();
    await this.page.waitForLoadState('networkidle');
  }

  async openPlaylistQuizTab() {
    await this.playlistQuizTab.click();
    await this.page.waitForLoadState('networkidle');
  }

  async openPlaylistOverviewTab() {
    await this.playlistOverviewTab.click();
    await this.page.waitForLoadState('networkidle');
  }

  // A playlist is published by switching its Status field to "published" (on the
  // Details tab) and saving, unlike Course/Story which are published in bulk from a
  // list. This requires the playlist to already have at least one PUBLISHED story
  // ("There are no published stories for a playlist (at least one should be
  // published)." otherwise, or playlist.storyNotFound if it has no story at all) and
  // at least one question defined in its own playlist quiz ("There are no questions
  // defined in the quiz(at least one should be defined)." otherwise).
  async publishPlaylist() {
    await this.openPlaylistDetailsTab();
    const statusCombobox = this.page.getByRole('combobox', { name: '* Status :' });
    await this.selectDropdownOption(statusCombobox, 'published');
    await this.saveButton.click();
    const modal = this.page.locator('.ant-modal:visible').last();
    await modal.getByRole('button', { name: 'OK' }).click();
    await modal.waitFor({ state: 'hidden', timeout: 15000 });
    await this.playlistPublishedMessage.waitFor({ state: 'visible', timeout: 15000 });
  }

  // Called right after openPlaylist(), whose table can still be settling from the
  // navigation - clicking the button before that finishes can land on an element mid-
  // replacement and silently fail to open the dialog, so confirm it actually opened
  // and retry otherwise rather than returning a dialog locator that will never resolve.
  async openAddStoryDialog() {
    for (let attempt = 0; attempt < 3; attempt++) {
      await this.addStoryButton.click();
      try {
        await this.newStoryDialog.waitFor({ state: 'visible', timeout: 5000 });
        return this.newStoryDialog;
      } catch (error) {
        if (attempt === 2) throw error;
      }
    }
    // Never reached (the last attempt above throws), but TypeScript needs it to know
    // this method always returns a dialog.
    throw new Error('The "New story" dialog did not open');
  }

  // Call this AFTER attachStoryImage()/attachStoryAudio(), not before - the same class
  // of quirk as CoursePage.fillPlaylistForm, where selecting a media file re-renders
  // the form once the request resolves and can wipe out fields already filled in.
  // Refilling until Title has actually stuck is the only reliable way to land after it.
  async fillStoryForm(dialog: Locator, { title, slogan, duration }: StoryFormData = {}) {
    const titleInput = dialog.getByRole('textbox', { name: '* Title :' });
    for (let attempt = 0; attempt < 8; attempt++) {
      if (title !== undefined) await titleInput.fill(title);
      if (slogan !== undefined) await dialog.getByRole('textbox', { name: '* Slogan :' }).fill(slogan);
      if (duration !== undefined) await dialog.getByRole('spinbutton', { name: '* Duration :' }).fill(duration);
      if (title === undefined || await titleInput.inputValue() === title) break;
    }
  }

  async saveStory(dialog: Locator) {
    await dialog.getByRole('button', { name: 'Save' }).click();
    await dialog.waitFor({ state: 'hidden', timeout: 15000 });
  }

  // Stories are published from the playlist's Overview tab, the same
  // select-row-then-Actions-menu pattern as ChallengePage levels/QuestPage learning
  // blocks, but with a confirmation modal like Course/Playlist.
  async publishStory(storyTitle: string) {
    await this.openPlaylistOverviewTab();
    await this.selectRow(storyTitle);
    await this.openActionsMenu();
    await this.page.getByRole('menuitem').filter({ hasText: /^Publish \(/ }).click();
    const modal = this.page.locator('.ant-modal:visible').last();
    await modal.getByRole('button', { name: 'OK' }).click();
    await modal.waitFor({ state: 'hidden', timeout: 15000 });
    await this.storiesPublishedMessage.waitFor({ state: 'visible', timeout: 15000 });
  }

  async openAddStoryQuizQuestionDialog() {
    await this.newQuestionButton.click();
    return this.storyQuizQuestionDialog;
  }

  async openAddPlaylistQuizQuestionDialog() {
    await this.newQuestionButton.click();
    return this.playlistQuizQuestionDialog;
  }

  // If an image is attached to this question, do it BEFORE calling this, not after -
  // the same class of quirk as CoursePage.fillPlaylistForm, where selecting a media
  // file re-renders the form once the request resolves and can wipe out Text if it was
  // already filled in. Refilling until Text has actually stuck is the only reliable way
  // to land after that reset.
  async fillQuestionForm(dialog: Locator, { text, type }: CourseQuestionFormData = {}) {
    const textInput = dialog.getByRole('textbox', { name: '* Text :' });
    for (let attempt = 0; attempt < 8; attempt++) {
      if (text !== undefined) await textInput.fill(text);
      if (type !== undefined) await this.selectDropdownOption(dialog.getByRole('combobox', { name: '* Type :' }), type);
      if (text === undefined || await textInput.inputValue() === text) break;
    }
  }

  async saveQuestion(dialog: Locator) {
    await dialog.getByRole('button', { name: 'Save' }).click();
  }

  // The Answers section only swaps its placeholder for real inputs once the first
  // save request actually completes - the same quirk documented on QuestPage/DuelPage.
  async waitForAnswersReady(dialog: Locator) {
    await dialog.locator('#answers_0_text').waitFor({ state: 'visible' });
  }

  async fillAnswers(dialog: Locator, answers: AnswerData[]) {
    for (let i = 0; i < answers.length; i++) {
      const { text, isCorrect } = answers[i];
      if (text !== undefined) await dialog.locator(`#answers_${i}_text`).fill(text);
      if (isCorrect) await dialog.locator(`#answers_${i}_isCorrect`).click();
    }
  }

  // Occasionally the first click on Close is swallowed while the dialog is still
  // settling from the preceding save, leaving it open - retry until it actually closes.
  async closeQuestionDialog(dialog: Locator) {
    const closeButton = dialog.locator('button').filter({ hasText: 'Close' });
    for (let attempt = 0; attempt < 3; attempt++) {
      await closeButton.click();
      try {
        await dialog.waitFor({ state: 'hidden', timeout: 5000 });
        return;
      } catch (error) {
        if (attempt === 2) throw error;
      }
    }
  }

  // Publishing a story quiz question requires an image, the same undocumented
  // requirement noted on ChallengePage/DuelPage/QuestPage (error otherwise: "Quiz
  // question needs image to be published.").
  async publishStoryQuizQuestion(questionText: string) {
    await this.selectRow(questionText);
    await this.openActionsMenu();
    await this.page.getByRole('menuitem').filter({ hasText: /^Publish selected/ }).click();
    const modal = this.page.locator('.ant-modal:visible').last();
    await modal.getByRole('button', { name: 'OK' }).click();
    await modal.waitFor({ state: 'hidden', timeout: 15000 });
    await this.storyQuizQuestionsPublishedMessage.waitFor({ state: 'visible', timeout: 15000 });
  }

  // Unlike every other publish action on this page, a playlist quiz question is
  // published directly from its row's own "Publish" button - no selection, no Actions
  // menu, no confirmation modal.
  async publishPlaylistQuizQuestion(questionText: string) {
    await this.getRow(questionText).getByRole('button', { name: 'Publish' }).click();
    await this.playlistQuizQuestionPublishedMessage.waitFor({ state: 'visible', timeout: 15000 });
  }
}

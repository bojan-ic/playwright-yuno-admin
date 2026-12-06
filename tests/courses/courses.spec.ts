import { test, expect } from '../../fixtures/courses.fixture.js';

test('admin can create a new course', async ({ coursePage }) => {
    await coursePage.createCourse();
    await expect(coursePage.courseCreatedMessage).toBeVisible();
    });

test('admin can create a new playlist', async ({ coursePage, existingCourse }) => {
    const { playlistDialog } = existingCourse;
    await coursePage.attachImage(playlistDialog);
    await coursePage.fillPlaylistForm(playlistDialog, {
        title: `[AUTO] Playlist ${Date.now()}`,
        description: `[AUTO] Description ${Date.now()}`,
    });
    await coursePage.savePlaylist(playlistDialog);
    await expect(playlistDialog).toBeHidden();
    });

// Neither an image nor audio is required to create a story - only to publish one
// (existingStory always attaches both for that reason).
test('admin can create a new story', async ({ coursePage, existingPlaylist }) => {
    const storyDialog = await coursePage.openAddStoryDialog();
    const title = `[AUTO] Story ${Date.now()}`;
    await coursePage.fillStoryForm(storyDialog, {
        title,
        slogan: `[AUTO] Slogan ${Date.now()}`,
        duration: '60',
    });
    await coursePage.saveStory(storyDialog);
    await expect(coursePage.getRow(title)).toBeVisible();
    });

test('admin can create a story quiz question', async ({ coursePage, existingStory }) => {
    await coursePage.openStoryQuizzesTab();
    const questionDialog = await coursePage.openAddStoryQuizQuestionDialog();
    await coursePage.fillQuestionForm(questionDialog, {
        text: `[AUTO] Story Question ${Date.now()}`,
        type: 'general',
    });
    await coursePage.saveQuestion(questionDialog);
    await expect(coursePage.questionCreatedMessage).toBeVisible();
    });

test('admin can create a playlist quiz question', async ({ coursePage, existingPlaylist }) => {
    await coursePage.openPlaylistQuizTab();
    const questionDialog = await coursePage.openAddPlaylistQuizQuestionDialog();
    await coursePage.fillQuestionForm(questionDialog, {
        text: `[AUTO] Playlist Question ${Date.now()}`,
        type: 'general',
    });
    await coursePage.saveQuestion(questionDialog);
    await expect(coursePage.questionCreatedMessage).toBeVisible();
    });

// Publishing a question requires an image even though the UI gives no indication of
// that - a known bug also present on Challenges/Duel/Quests. existingStoryQuizQuestion
// always attaches one for this reason.
test('admin can publish a story quiz question', async ({ coursePage, existingStoryQuizQuestion }) => {
    await coursePage.publishStoryQuizQuestion(existingStoryQuizQuestion.question.text);
    await expect(coursePage.storyQuizQuestionsPublishedMessage).toBeVisible();
    });

test('admin can publish a playlist quiz question', async ({ coursePage, existingPlaylistQuizQuestion }) => {
    await coursePage.publishPlaylistQuizQuestion(existingPlaylistQuizQuestion.question.text);
    await expect(coursePage.playlistQuizQuestionPublishedMessage).toBeVisible();
    });

// Publishing a story requires an Original Image and an Audio file even though neither
// is marked required on the form - existingStory always attaches both for this reason.
test('admin can publish a story', async ({ coursePage, existingStory }) => {
    await coursePage.publishStory(existingStory.title);
    await expect(coursePage.storiesPublishedMessage).toBeVisible();
    });

// Publishing a playlist requires it to already have a published story and a question
// defined in its own playlist quiz - publishedPlaylistQuizQuestion (built on
// existingStory) guarantees the latter, so only the story still needs publishing here.
test('admin can publish a playlist', async ({ coursePage, publishedPlaylistQuizQuestion }) => {
    await coursePage.publishStory(publishedPlaylistQuizQuestion.title);
    await coursePage.publishPlaylist();
    await expect(coursePage.playlistPublishedMessage).toBeVisible();
    });

// Publishing a course requires at least one of its playlists to already be published -
// publishedPlaylist guarantees that.
test('admin can publish a course', async ({ coursePage, publishedPlaylist }) => {
    await coursePage.searchCourse(publishedPlaylist.courseTitle);
    await coursePage.selectRow(publishedPlaylist.courseTitle);
    await coursePage.publishCourseSelected();
    await expect(coursePage.coursesPublishedMessage).toBeVisible();
    });

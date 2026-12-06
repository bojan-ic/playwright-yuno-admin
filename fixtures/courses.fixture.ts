import { test as base, expect } from '@playwright/test';
import type { Locator } from '@playwright/test';
import { CoursePage } from '../pages/CoursePage.js';


// Each interface adds to the previous one, the same way the fixtures build on each other.
interface ExistingCourse {
  title: string;
  order: string;
  playlistDialog: Locator;
}

// "title" here is the playlist's title (it overwrites the course's title).
interface ExistingPlaylist extends ExistingCourse {
  description: string;
  courseTitle: string;
}

// "title" here is the story's title (it overwrites the playlist's title).
interface ExistingStory extends ExistingPlaylist {
  slogan: string;
  duration: string;
  playlistTitle: string;
}

interface ExistingStoryQuizQuestion extends ExistingStory {
  storyTitle: string;
  questionDialog: Locator;
  question: { text: string };
}

interface ExistingPlaylistQuizQuestion extends ExistingStory {
  questionDialog: Locator;
  question: { text: string };
}

// Declares the fixtures this file adds, so TypeScript knows their names and types.
interface CourseFixtures {
  coursePage: CoursePage;
  existingCourse: ExistingCourse;
  existingPlaylist: ExistingPlaylist;
  existingStory: ExistingStory;
  existingStoryQuizQuestion: ExistingStoryQuizQuestion;
  existingPlaylistQuizQuestion: ExistingPlaylistQuizQuestion;
  publishedPlaylistQuizQuestion: ExistingPlaylistQuizQuestion;
  publishedPlaylist: ExistingPlaylistQuizQuestion;
}

export const test = base.extend<CourseFixtures>({
  coursePage: async ({ page }, use) => {
    await use(new CoursePage(page));
  },

  // Creates a course through the UI and opens the "New playlist" dialog on it, so
  // playlist tests can start directly from a ready dialog instead of repeating setup.
  existingCourse: async ({ coursePage }, use) => {
    const course = await coursePage.createCourse();
    await coursePage.openPlaylistsTab();
    const playlistDialog = await coursePage.openAddPlaylistDialog();
    await use({ ...course, playlistDialog });
  },

  // Builds on existingCourse by creating a playlist through its dialog (with an image,
  // required for it to ever publish - see CoursePage.attachImage) and opening the
  // playlist's own page (default "Overivew" tab), so story tests can start directly
  // instead of repeating the course/playlist setup. Keeps the course's own title under
  // courseTitle since the spread below overwrites `title` with the playlist's title.
  existingPlaylist: async ({ coursePage, existingCourse }, use) => {
    const { playlistDialog } = existingCourse;
    const playlist = {
      title: `[AUTO] Playlist ${Date.now()}`,
      description: `[AUTO] Description ${Date.now()}`,
    };
    await coursePage.attachImage(playlistDialog);
    await coursePage.fillPlaylistForm(playlistDialog, playlist);
    await coursePage.savePlaylist(playlistDialog);
    await coursePage.openPlaylist(playlist.title);
    await use({ ...existingCourse, ...playlist, courseTitle: existingCourse.title });
  },

  // Builds on existingPlaylist by creating a story with an Original Image and Audio
  // file attached, both required for it to ever publish (see
  // CoursePage.attachStoryImage/attachStoryAudio) even though neither is marked
  // required on the form. Keeps the playlist's own title under playlistTitle since the
  // spread below overwrites `title` with the story's title.
  existingStory: async ({ coursePage, existingPlaylist }, use) => {
    const storyDialog = await coursePage.openAddStoryDialog();
    const story = {
      title: `[AUTO] Story ${Date.now()}`,
      slogan: `[AUTO] Slogan ${Date.now()}`,
      duration: '60',
    };
    await coursePage.attachStoryImage(storyDialog);
    await coursePage.attachStoryAudio(storyDialog);
    await coursePage.fillStoryForm(storyDialog, story);
    await coursePage.saveStory(storyDialog);
    await use({ ...existingPlaylist, ...story, playlistTitle: existingPlaylist.title });
  },

  // Builds on existingStory by creating a fully valid (but not yet published) story
  // quiz question: an image and all four answers filled in, one marked correct.
  // Publishing a question requires an image (see CoursePage.attachImage). Keeps the
  // story's own title under storyTitle since the spread below overwrites `title` with
  // the question's text.
  existingStoryQuizQuestion: async ({ coursePage, existingStory }, use) => {
    await coursePage.openStoryQuizzesTab();
    const questionDialog = await coursePage.openAddStoryQuizQuestionDialog();
    const question = { text: `[AUTO] Story Question ${Date.now()}` };
    await coursePage.attachImage(questionDialog);
    await coursePage.fillQuestionForm(questionDialog, { text: question.text, type: 'general' });
    await coursePage.saveQuestion(questionDialog);
    await coursePage.waitForAnswersReady(questionDialog);
    await coursePage.fillAnswers(questionDialog, [
      { text: '[AUTO] Answer A', isCorrect: true },
      { text: '[AUTO] Answer B' },
      { text: '[AUTO] Answer C' },
      { text: '[AUTO] Answer D' },
    ]);
    await coursePage.saveQuestion(questionDialog);
    await coursePage.closeQuestionDialog(questionDialog);
    await use({ ...existingStory, storyTitle: existingStory.title, questionDialog, question });
  },

  // Builds on existingStory (a playlist quiz question doesn't belong to any one story,
  // but publishing a playlist requires it to already have one - see
  // CoursePage.publishPlaylist) by creating a fully valid (but not yet published)
  // playlist quiz question, the same shape as existingStoryQuizQuestion.
  existingPlaylistQuizQuestion: async ({ coursePage, existingStory }, use) => {
    await coursePage.openPlaylistQuizTab();
    const questionDialog = await coursePage.openAddPlaylistQuizQuestionDialog();
    const question = { text: `[AUTO] Playlist Question ${Date.now()}` };
    await coursePage.attachImage(questionDialog);
    await coursePage.fillQuestionForm(questionDialog, { text: question.text, type: 'general' });
    await coursePage.saveQuestion(questionDialog);
    await coursePage.waitForAnswersReady(questionDialog);
    await coursePage.fillAnswers(questionDialog, [
      { text: '[AUTO] Answer A', isCorrect: true },
      { text: '[AUTO] Answer B' },
      { text: '[AUTO] Answer C' },
      { text: '[AUTO] Answer D' },
    ]);
    await coursePage.saveQuestion(questionDialog);
    await coursePage.closeQuestionDialog(questionDialog);
    await use({ ...existingStory, questionDialog, question });
  },

  // Publishes the playlist quiz question from existingPlaylistQuizQuestion, so tests
  // (and publishedPlaylist below) can start from an already-published one.
  publishedPlaylistQuizQuestion: async ({ coursePage, existingPlaylistQuizQuestion }, use) => {
    await coursePage.publishPlaylistQuizQuestion(existingPlaylistQuizQuestion.question.text);
    await use(existingPlaylistQuizQuestion);
  },

  // Publishes the playlist from publishedPlaylistQuizQuestion. Publishing a playlist
  // requires it to already have a published story ("title" here is the story's, not
  // overwritten since existingPlaylistQuizQuestion spreads existingStory as-is) and a
  // question defined in its own playlist quiz (see CoursePage.publishPlaylist) -
  // publishedPlaylistQuizQuestion (built on existingStory) guarantees the latter, and
  // publishing the story here guarantees the former. Both publish actions run
  // sequentially against the one shared page rather than as independent sibling
  // fixtures, which could otherwise race.
  publishedPlaylist: async ({ coursePage, publishedPlaylistQuizQuestion }, use) => {
    await coursePage.publishStory(publishedPlaylistQuizQuestion.title);
    await coursePage.publishPlaylist();
    await use(publishedPlaylistQuizQuestion);
  },
});

export { expect };

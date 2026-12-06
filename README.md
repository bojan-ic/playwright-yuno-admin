# Playwright E2E Automation — Yuno Admin Panel

End-to-end test automation for the Yuno Admin Panel — the internal content management system behind the Yuno educational mobile app (5M+ users, 4.8 App Store rating).

## About the Project

Built as part of my QA work at Yuno, this automation suite covers the most frequently used Admin Panel workflows.

Starting from zero automation coverage, I built a suite covering approximately 40% of the key Admin Panel regression flows, helping reduce manual regression testing time by approximately 50%.

## Tech Stack

- Playwright (TypeScript)
- GitHub Actions for CI
- Page Object Model pattern
- Custom fixtures for test data setup

## Test Coverage

| Feature | Tests |
|---|---|
| Auth / Courses Overview | 1 |
| Challenges | 21 |
| Duel Quiz | 5 |
| Quests | 11 |
| Courses | 10 |
| **Total** | **48** |

## Project Structure

    ├── tests/
    │   ├── auth/
    │   ├── challenges/
    │   ├── courses/
    │   ├── duel/
    │   └── quests/
    ├── pages/          # Page Object Models
    ├── fixtures/       # Test data setup
    ├── global-setup.ts # Auth session management
    ├── global-teardown.ts # Cleanup of leftover [AUTO] duel questions
    ├── utils/          # Small helpers (env check, shared types)
    ├── tsconfig.json   # TypeScript settings (type check only, no build)
    └── playwright.config.ts

## Key Implementation Details

### Auth Strategy

Login happens once before all tests via globalSetup. The authenticated session is saved and reused across all tests, avoiding per-test login and keeping the suite faster and easier to maintain.

### Test Data

Each test creates uniquely named records using timestamps (for example, [AUTO] Challenge 1234567890), preventing conflicts between test runs and with manually created content.

### Page Object Model

Each section of the application has its own page object (ChallengePage, DuelPage, QuestPage, CoursePage) that encapsulates locators and actions, keeping tests readable and easier to maintain.

## Continuous Integration

The test suite was integrated with GitHub Actions and ran automatically on pushes and pull requests to the main and master branches, providing repeatable regression checks in CI in addition to local execution.

The workflow is retained in this portfolio repository with manual triggering, as automated execution depends on access to the company's private staging environment and credentials that are not available outside the original company repository.

## Testing Challenges & App Behavior

The following behaviors were identified during automation and required special handling in the tests:

- Publishing a question requires an image, although this is not indicated in the UI
- A level cannot be published without at least one already-published question
- A course cannot be published without an already-published playlist
- Duplicate id="basic_title" attributes across multiple forms required dialog scoping in tests
- Publishing a story requires an audio file and an original image, neither of which is indicated as required in the UI

## Known Limitations

- The global teardown only removes leftover `[AUTO]` duel questions. Challenges, quests, courses, playlists and stories are not cleaned up, because the admin UI has no delete action for them and cleaning them up would require backend access.
- The suite runs against a shared staging environment and has occasional timeouts, so a full run typically passes 45-46 of 48 tests.

## AI-Assisted Development

AI tools were intentionally incorporated into the development workflow.

Most of the suite was implemented hands-on, with Claude used as a coding assistant for implementation support, debugging, and refinement. The Courses feature was developed using a more agentic Claude Code workflow, with AI handling much of the implementation while I defined the testing scope, reviewed the generated code, and validated the resulting tests.

## Running the Tests

    npm install
    npx playwright install
    npx playwright test
    npm run typecheck   # optional: TypeScript type check, does not run tests

Copy `.env.example` to `.env` and fill in the staging credentials:

    cp .env.example .env

The file defines `BASE_URL`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
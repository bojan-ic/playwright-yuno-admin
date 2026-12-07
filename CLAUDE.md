# Yuno Admin Panel E2E
Playwright (TypeScript) E2E suite for the Yuno Admin Panel, the CMS behind the Yuno mobile app.
Used by QA to cover regression flows: challenges, duel quiz, quests, courses.
Page Object Model + custom fixtures, CI on GitHub Actions. Overview and coverage: README.md

## Rules
- Never read, print, log or stage anything from `.env`, because it holds staging credentials.
- Never commit `playwright/.auth/`, `test-results/`, `playwright-report/`, `discovery/`.
- The suite runs against a live shared staging. Use max 3 workers and never stress it, because other people use it.
- Report test results only after two consecutive full runs, with exact passed/failed counts, because staging is flaky.
- Never rewrite git history without asking first.
- Run `npm run typecheck` and the affected tests before saying "done".

## Commands
npm test                 run all tests
npm run test:ui          Playwright UI mode
npm run test:courses     courses overview spec only
npm run typecheck        tsc --noEmit

## Where things live
tests/<area>/        specs (auth, challenges, courses, duel, quests)
pages/               Page Objects, one class per screen
fixtures/            test data setup, `<area>.fixture.ts`
global-setup.ts      login, saves session to playwright/.auth/user.json
global-teardown.ts   cleans leftover [AUTO] duel questions
utils/               env check, shared types
README.md            overview, coverage, known limitations

## Working with me
- Big change? Show a short plan first.
- Not sure? Ask, don't guess.
- One commit per task; direct commits on main are fine.
- Personal settings (git email, remotes) are in CLAUDE.local.md.

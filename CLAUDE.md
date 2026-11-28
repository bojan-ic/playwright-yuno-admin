# Project rules
- Repo: bojan-ic/playwright-yuno-admin (Playwright E2E, JavaScript, Yuno admin panel). Remote "personal" is the only valid remote for routine work. Never push to "origin" unless I explicitly ask.
- Direct commits on main are fine, one commit per task, push with: git push personal main
- git user.email must be faradej81@gmail.com
- Never print, log or stage anything from .env. Never commit playwright/.auth/, test-results/, playwright-report/.
- Max 3 Playwright workers. The suite runs against a live shared staging, so do not stress it.
- Report test results only after two consecutive full runs, with exact passed/failed counts.
- Never rewrite git history without asking me first.
- Order of work: 1) sensitive-data cleanup (done), 2) baseline run, 3) API tests, 4) TypeScript migration last.

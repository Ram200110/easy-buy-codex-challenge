# Easy Buy Project Guidance

## Purpose and boundaries

- This is a portfolio demonstration of a small-business operations workflow.
- Use fictional data only. Never add customer, employee, employer, or production data.
- Never commit passwords, tokens, SMTP credentials, `.env` files, local databases, database backups, or logs.
- Keep the app's local-only security limitations clear in user-facing documentation.

## Working conventions

- Keep the existing CommonJS, Express, plain JavaScript, JSON-store, and Node built-in test conventions unless the task calls for a deliberate migration.
- Put optional features under `features/` and register them through the existing feature loader.
- Use the in-memory/temporary fixtures in `support-fixtures.js`; tests must not read or mutate `data/db.json`.
- Enforce role checks on the server. Hiding a UI control is not authorization.
- Escape user-supplied values rendered into HTML. Do not include passwords or full SMTP error objects in application logs.
- Any email success state must distinguish SMTP acceptance from inbox delivery.

## Required checks

- Run `npm test` after changes to application logic.
- Add focused regression tests for changed behavior.
- Review generated PDFs visually when changing PDF layout.
- Before a public release, inspect tracked files and the published commit history for secrets and private data. The ignored local `data/` directory is not release content.

## Release setup

- Node.js 20 or newer is required.
- Initial passwords and SMTP credentials are runtime secrets. Configure them outside source control.
- Use only fictional sample records in screenshots, recordings, and evidence packs.

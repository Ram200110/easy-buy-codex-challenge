# Build with Codex challenge evidence

## Project

- **Title:** Easy Buy - Small Business Operations
- **Purpose:** Demonstrate a connected workflow for inventory, quotes, billing, customer credit, purchasing, deliveries, and reporting.
- **Project start evidence:** The existing Git history begins on 2026-12-09. This challenge-specific continuation was requested in this Codex chat on 2026-12-19. The workshop attendance date was not included in the supplied material and must be confirmed in the submission form.
- **Data boundary:** Sample catalog records are fictional. Local business records, passwords, and SMTP settings stay outside the repository.

## Eight stages

| Stage | Work and evidence |
| --- | --- |
| Understand | Inspected the existing Easy Buy application, tests, mail flow, Git history, ignored local data, and release setup. The user reported that customers were not receiving order PDFs. |
| Plan | Trace recipient selection, SMTP configuration, API result handling, and the user-visible email log; distinguish server acceptance from inbox delivery; add a management-only connection check and regression coverage; document a safe runnable release. |
| Build | Added SMTP connection verification, recipient acceptance/rejection checks, message ID and server response logging, clearer email-log feedback, environment-provided first-run passwords, Docker setup, and GitHub Actions test automation. |
| Test | `npm test` passed: 31 tests, 0 failures. New email-route cases cover acceptance, explicit rejection, missing acceptance, management-only diagnostics, and missing SMTP configuration. GitHub Actions runs the suite on pushes and pull requests. |
| Review | Reviewed server-side role checks, customer-recipient resolution, log escaping, SMTP metadata, secret handling, and the limitations of file-based storage and in-memory sessions. Found legacy demo login text in the development history and replaced the public release with a clean-history copy. |
| Document | Added project instructions in `AGENTS.md`, setup and troubleshooting in `README.md`, and this evidence record. |
| Ship | `npm start` and Docker Compose provide runnable releases. A clean-history release repository was created locally with two commits. It has not been pushed to GitHub, and no live hosted service is configured. |
| Automate | GitHub Actions runs tests on pushes and pull requests. Existing hourly backup automation retains recent local database snapshots; backups are ignored by Git. |

## Project capabilities and models

- Codex capabilities used in this project chat: inspect repository files and history; run shell commands; edit source, tests, and documentation; generate a downloadable PDF evidence pack; render and visually inspect PDF output; use browser research and plugin discovery for GitHub capability availability.
- Model recorded by the Codex thread metadata: **gpt-6-luna**.
- Reasoning effort recorded by thread metadata: **medium**.
- Token usage for the chat and individual turns is not exposed by the available thread history API. Exact token totals are therefore unavailable and are not estimated.
- Conversation coverage: this pack includes the current challenge work and relevant prior Easy Buy project conversations. One earlier conversation reviewed the project and recorded a 26-test passing state and a pushed supplier-page error-handling update; another explained the challenge scoring criteria. Unrelated conversation content is excluded. Full verbatim chat exports, per-message timestamps, and token totals are unavailable from the accessible thread history.

## Email delivery limitation

An SMTP success response proves the receiving mail server accepted the message for processing. It does not prove that the message reached the recipient's inbox. Use the saved message ID and the SMTP provider's delivery, bounce, or suppression logs to investigate later delivery. SMTP credentials are required at runtime and were not supplied, so a real external delivery was not performed or claimed.

## Review items before submission

- Confirm the workshop attendance date and fill it in the submission form.
- Publish the clean-history release repository as a new public GitHub repository and record its URL. It contains source, tests, `AGENTS.md`, and two commits. The original development history has legacy demo password strings and must not be published as-is.
- Add the public repository URL and, if a hosted service is deployed, its live URL. This project currently provides local and Docker runnable instructions.
- The final `npm test` run passed all 31 tests with 0 failures.

## Evidence chronology

- 2026-12-09: earliest project commit in local Git history.
- 2026-12-16: latest existing project commit observed before this continuation.
- 2026-12-19: project submission requirements and missing customer email delivery reported; mail flow inspected and improved in the active Codex chat. The complete local test suite passed (31/31). A clean-history release copy was created and committed locally in two commits; it is not published.
- Earlier Easy Buy conversation: project review and supplier-page error handling; 26 tests passed and an update was pushed to the existing private remote. The legacy remote history is excluded from the clean public release because it contains demo credentials.
- Earlier challenge-scoring conversation: the scoring categories were summarized as lifecycle coverage, Codex use, reasoning/effort, working result/quality, and problem/originality.
- Codex chat model and effort metadata are stated above. Per-turn token accounting is unavailable.

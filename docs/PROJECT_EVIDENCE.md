# Build with Codex Challenge: Evidence Record

## Project record

| Field | Record |
| --- | --- |
| Project title | Easy Buy — Small Business Operations Demo |
| Problem | Small-business operations are spread across stock lists, order approvals, customer credit, delivery notes, expenses, and reports. The demo connects these workflows and improves visibility into invoice PDF email outcomes. |
| Intended audience | Small retail teams evaluating inventory, sales, billing, khata, purchasing, delivery, staff leave, expenses, and reports in one workflow. |
| Project scope | Fictional, portfolio-only Node.js/Express app with JSON file storage, browser UI, PDF reports, role-based screens, SMTP invoice sending, local and Docker run instructions, CI, and a read-only Render deployment template. |
| Challenge work date | 2026-12-19. The existing challenge response records workshop attendance on 2026-12-05. |
| Public source repository | https://github.com/Ram200110/easy-buy-codex-challenge |
| Live hosting | https://easy-buy-public-demo.onrender.com — Render free web service, read-only fictional demo. |
| Data boundary | All committed fixture names, contacts, addresses, and transactions are fictional; sample email addresses use the reserved `example.com`/`.example` domains. Local databases, backups, passwords, and SMTP settings are ignored by Git. |

## Eight stages: work and evidence

| Stage | Work completed | Evidence and outcome |
| --- | --- | --- |
| Understand | Inspected source, app routes, project history, local data boundaries, release setup, and existing mail flow. Carried forward the reported problem that customers were not receiving order PDFs. Identified that SMTP server acceptance is not proof of inbox delivery. | `features/order-pdf-routes.js`, `README.md`, `AGENTS.md`, original test suite, and Git history. User-facing mail status explicitly distinguishes acceptance from delivery. |
| Plan | Set criteria: retain role checks; verify SMTP connection without sending customer mail; record accepted/rejected recipients and provider metadata; never commit credentials or real records; produce a runnable project and verifiable challenge evidence. For hosting, plan a fictional read-only demo because the JSON file store and in-memory sessions are not production infrastructure. | This record, `AGENTS.md`, and feature route design. Deployment scope is constrained by `READ_ONLY_DEMO`; persistent storage is not claimed. |
| Build | Added SMTP connection diagnostics, recipient acceptance checks, message ID/server response logging, clearer PDF email log outcomes, first-run passwords from environment variables, Docker instructions, GitHub Actions, report/order PDF improvements, and the Render Blueprint. Added a server-side read-only API gate for the public demo and display of its demo-only login. Expanded shared fictional data for products, customers, orders, bills, deliveries, khata, staff leave, expenses, suppliers, purchase orders, and audit history. | `server.js`, `demo-data.js`, `scripts/add-demo-records.js`, `public/index.html`, `features/`, `render.yaml`, `.github/workflows/test.yml`, `README.md`. |
| Test | Earlier implementation run: `npm test` passed 31 tests with 0 failures, including accepted/rejected mail recipients, missing acceptance, management-only diagnostics, and missing SMTP configuration. For this latest seed/deployment edit, `node --check server.js` and `git diff --check` passed; the full test suite was not rerun after the latest edits. | `.github/workflows/test.yml` runs `npm ci` and `npm test` on pushes and pull requests. The latest commit is subject to that CI workflow. No external SMTP send was performed because SMTP credentials were not provided. |
| Review | Checked server-side role checks, email recipient resolution, output escaping, SMTP status claims, secret exclusions, and the public demo write gate. Confirmed the hosted fixture is invented data and no public deployment is described as production-ready. | Public demo blocks non-read API requests after login; repository excludes `.env`, `data/db.json`, and backups. Render's free filesystem can reset on restart or idle spin-down. |
| Document | Updated project instructions, local setup, demo data workflow, public demo credentials, deployment steps, limitations, evidence chronology, metrics, and known information gaps. The README shows public demo logins and the shared password together in a role-by-role table. | `README.md`, `AGENTS.md`, this record, and `docs/Easy_Buy_Codex_Evidence_Pack.pdf`. |
| Ship | Published source, tests, `AGENTS.md`, evidence files, fictional sample data generator, and Git history to the public GitHub repository. Deployed the read-only demo on Render and edited the challenge response to include its live URL. | Repository: https://github.com/Ram200110/easy-buy-codex-challenge. Live app: https://easy-buy-public-demo.onrender.com. The response confirmation page reported successful resubmission. |
| Automate | GitHub Actions runs tests after push and pull request. Render Blueprint defines the web service. Since this instance was connected using a public repository URL, future commits need a Blueprint sync/manual deploy unless GitHub provider integration is connected. Local daily/hourly backups retain recent snapshots but stay outside Git. | `.github/workflows/test.yml`, `render.yaml`, `server.js`, `.gitignore`. |

## Fictional demo data snapshot

The app starts with fictional examples so its screens have representative data rather than empty states. The same `demo-data.js` helper feeds a fresh install and expands an existing local demo database through `npm run demo:add` (database version 5). Seeded data includes:

- 9 product catalog rows across office, computer, and accessory categories, including one low-stock webcam; quantities and sales are labeled as demo data.
- 6 sample customers across Bengaluru neighborhoods and 5 suppliers with fake contact details.
- 7 sample order/quote records (including awaiting approval and in-delivery states), 5 delivery records, and 5 invoice records.
- Four additional fictional invoices total **₹4,00,020 gross billed activity** (before the original ₹1,770 sample invoice). This is a sample transaction total, not a business valuation or real customer revenue.
- Customer credit ledger entries include two sample balances: ₹47,200 and ₹1,770; paid sample invoices include balancing payment entries.
- 5 example expenses including the original sample entry, with category and date; four leave requests span pending, approved, and rejected states.
- 2 purchase orders (received and ordered), 3 suppliers, and 4 illustrative audit events.
- Email log is intentionally empty until an operator configures SMTP and actually sends a PDF. No email delivery is fabricated.

All records are marked or named as demo data. Phone fields use visibly fake `DEMO-*` tokens; sample email addresses use reserved examples and cannot receive mail. Never use these fixtures as customer records.

The public Render demo credentials are intentionally public: `ceo`, `manager`, `employee`, or `driver`; password `easybuy-demo`. The hosted instance is read-only and all four roles share the demo password. Do not reuse this password. The Render free plan can discard local file changes after a restart or idle spin-down, so demo data may be reseeded on restart.

## Capabilities, model, effort, and usage evidence

| Requested evidence | Available record |
| --- | --- |
| Codex capabilities used | Repository/file/history inspection; PowerShell/Node/Git commands; code and documentation edits; test-suite execution on the earlier feature implementation; PDF evidence generation/review; browser-based app and hosting dashboard inspection; web research for current Render deployment and free-storage behavior. |
| Model | The prior thread metadata recorded `gpt-6-luna`. Exact underlying model identifiers for every response are not exposed in this evidence source. |
| Reasoning effort | Prior thread metadata recorded `medium`; per-turn effort changes are not available. |
| Token totals | Exact input/output tokens per turn and total are not available from the accessible conversation history. No estimates are substituted. |
| Time per response | The accessible history does not provide complete per-message timestamps or durations. Date-level milestones below are the finest verifiable chronology; no response timings are invented. |
| Chat transcript | A full export of every message and response is unavailable. This pack records the project-relevant work and known milestones, not a fabricated verbatim transcript. Unrelated chats and local private data are excluded. |
| External email delivery | Not performed. SMTP configuration/credentials were not supplied. The app supports diagnostics and records provider responses after a real send. |

## Evidence chronology

| Date | Evidence |
| --- | --- |
| 2026-12-09 | Earliest project commit date observed in the local history. |
| 2026-12-16 | Latest pre-challenge project change date observed in the prior review. |
| 2026-12-19 | Challenge submission requirements and email-delivery issue discussed. Existing mail flow and tests inspected; feature changes were made and the recorded 31-test suite passed. Clean public release repository was prepared and published. |
| 2026-12-19 | Ran local demo seeder and confirmed the app launched at `http://localhost:3000`. Added a Render Blueprint, read-only demo authentication and write gate, and README deployment/login instructions. |
| 2026-12-19 | Expanded fictional seed data across operation screens; created this complete lifecycle record and refreshed the downloadable evidence pack. |
| 2026-12-19 | Deployed `https://easy-buy-public-demo.onrender.com`, confirmed the live read-only login and dashboard data, and edited the existing challenge form response to replace the runnable-release link with the live URL. The form confirmed successful resubmission. |
| 2026-12-20 | Clarified the README demo credentials as a role, login, and password table. Commit `5567915` was pushed to the public `main` branch and automatically deployed to Render. Verified the live login page lists all four usernames and the shared demo password. Refreshed this evidence pack to include the README and deployment update. |

## Reproduction and next steps

1. Clone `https://github.com/Ram200110/easy-buy-codex-challenge.git` and install Node.js 20 or newer.
2. For local development, set four distinct `SEED_CEO_PASSWORD`, `SEED_MANAGER_PASSWORD`, `SEED_EMPLOYEE_PASSWORD`, and `SEED_DRIVER_PASSWORD` values and run `npm start`.
3. Open the live read-only preview at https://easy-buy-public-demo.onrender.com. Public demo usernames are `ceo`, `manager`, `employee`, and `driver`; the shared password is `easybuy-demo`.
4. To create another hosted instance, sign in to Render, create a Blueprint from the public GitHub repository, and deploy `easy-buy-public-demo` from `render.yaml`. Copy its generated `https://…onrender.com` address into the challenge form.
5. The existing challenge form response was edited and resubmitted with the live URL; Google Forms confirmed receipt. Its workshop date is 2026-12-05; verify it only if that recorded date is incorrect.
6. If a real recipient email test is needed, configure approved SMTP secrets in the host dashboard, send a test only to an authorized address, and verify provider delivery/bounce records. SMTP acceptance alone is not inbox proof.

## Sources in the repository

`AGENTS.md`; `README.md`; `server.js`; `demo-data.js`; `scripts/add-demo-records.js`; `features/order-pdf-routes.js`; `features/pdf-template.js`; `.github/workflows/test.yml`; `render.yaml`; `package.json`; `docs/order-flow.svg`; and this record.

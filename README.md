# Easy Buy

Easy Buy is a role-based operations app for managing products, inventory, customer orders, billing, deliveries, employee leave, expenses, and reports.

Easy Buy is a portfolio demonstration project. It uses fictional starter catalog data. Local account passwords, SMTP credentials, and `data/db.json` business records are provided locally and excluded from Git.

## Live demo login

**Live app:** [https://easy-buy-public-demo.onrender.com](https://easy-buy-public-demo.onrender.com)

Use any one of these usernames. The shared password is `easybuy-demo` for every account.

| Role | Username | Password |
| --- | --- | --- |
| CEO | `ceo` | `easybuy-demo` |
| Manager | `manager` | `easybuy-demo` |
| Employee | `employee` | `easybuy-demo` |
| Driver | `driver` | `easybuy-demo` |

This is a public, read-only demo with fictional data. Do not reuse this password.

## Project flow

![Easy Buy order and delivery workflow](docs/order-flow.svg)

### Order lifecycle

1. An employee enters customer details and products, either standalone items or a product template. The request becomes a pending quote.
2. A manager or CEO approves or rejects the quote. Approval reserves the required stock, including template components.
3. Management records payment, including cash, card, UPI, bank transfer, or customer credit (khata).
4. Management assigns a driver and dispatches the order. Inventory is deducted, an invoice is created, and the delivery gets a customer confirmation code.
5. The driver records delivery status and location updates.
6. The driver confirms delivery with the customer's code, and the quote is marked complete.

Standalone items can be sold separately. A template is a main sellable product assembled from sub-products; selling it reserves and deducts the component SKUs and quantities saved in its recipe.

## Roles

- **CEO:** Full operations view, employee and leave management, audit log, popular sales, and reports.
- **Manager:** Inventory, quotes and order approval, payment, deliveries, billing, customers and khata, leave, expenses, and reports.
- **Employee:** Product catalog, own quotes and orders, and own leave requests.
- **Driver:** Assigned deliveries, location/status updates, and own leave requests.

## Main features

- Product inventory, reorder levels, stock production, and product templates with individual component rows.
- Dashboard low-stock alerts with current sellable quantities and reorder levels.
- Quote approval, stock reservation, coupons, GST with CGST/SGST, payment methods, and cancellation.
- Delivery assignment, location history, delivery confirmation codes, and invoices.
- Order PDFs with stored invoice totals, item/component details, and delivery tracking; employees can download or email PDFs for their own quotes. All email attempts appear in the PDF email log.
- Customers, khata credit limits and settlements, employee records and leave, expenses, audit history, and PDF reports.
- Responsive login and dashboards with light/dark themes.

## Technology

- **JavaScript:** Node.js + Express backend and browser-side app logic.
- **HTML and CSS:** Single-page web interface, themes, and interactions.
- **JSON:** Local file-based persistence (`data/db.json`, created on first run).
- **SVG:** Project workflow diagram and the inline Easy Buy login mark.
- **PDFKit:** PDF report generation.
- **Nodemailer:** Sends invoice and order PDFs through a configured SMTP account.

## Run locally

1. Install [Node.js](https://nodejs.org/).
   The current mail dependency requires Node.js 20 or newer.
2. From this folder, run `npm install`.
3. Before the first start, set four distinct initial account passwords in your terminal. Do not commit or share these values:

   ```powershell
   $env:SEED_CEO_PASSWORD = Read-Host "Initial CEO password"
   $env:SEED_MANAGER_PASSWORD = Read-Host "Initial manager password"
   $env:SEED_EMPLOYEE_PASSWORD = Read-Host "Initial employee password"
   $env:SEED_DRIVER_PASSWORD = Read-Host "Initial driver password"
   ```

4. Run `npm start` and open [http://localhost:3000](http://localhost:3000).

On first start, Easy Buy creates `data/db.json` with demo accounts and starter products. The local file is ignored by Git so customer and employee records are not pushed with the source.

Fresh installations include a connected fictional dataset: sample orders, invoices, products, customers, customer credit, deliveries, leave, expenses, suppliers, purchase orders, and audit events. The four additional fictional invoices represent INR 400,020 in gross billed activity (not a business valuation or real revenue). The demo email log stays empty until someone configures SMTP and actually sends a PDF.

To upgrade an existing local database with the fuller labeled sample workflow, run `npm run demo:add` after starting the app once. It saves a backup before changing local records and upgrades only the demo fixtures. Runtime database records and backups are not committed to Git; the reusable fictional fixture generator is committed.

The first start refuses to seed accounts if any password is missing. The four values are hashed before storage. Initial passwords are only used when creating a new local database; they do not reset accounts in an existing database.

### Public portfolio demo on Render

This repository includes a Render Blueprint in `render.yaml`. The deployed service is [easy-buy-public-demo.onrender.com](https://easy-buy-public-demo.onrender.com). To create your own instance, sign in to [Render](https://dashboard.render.com/), select **New → Blueprint**, connect `Ram200110/easy-buy-codex-challenge`, and deploy the `easy-buy-public-demo` service. For a public repository URL connection, use Render's Blueprint sync or manual deploy after pushing updates; automatic deploys require connecting the GitHub provider.

The hosted instance is intentionally a **read-only fictional demo**. Its initial sample catalog, sale, customer, quote, delivery, expense, and leave data are created from source code when the service starts with an empty database. The login screen lists all four demo usernames and the shared password. The `READ_ONLY_DEMO` server gate rejects API changes. Never turn it off on a public instance or add real business data. Render's free service has an ephemeral filesystem and may reset its sample data after a restart or idle spin-down; this is a portfolio preview, not a data store. Demo contact identifiers are visibly fake tokens and email domains are reserved examples.

For local development, leave `READ_ONLY_DEMO` unset and use four distinct passwords as described above. The hosted demo credentials are intentionally public and must never be reused anywhere else.

### Docker Compose

Copy `.env.example` to `.env`, set four unique initial passwords, then run `docker compose up --build`. Open [http://localhost:3000](http://localhost:3000). The named Docker volume keeps the demo database across container restarts. The `.env` file is ignored by Git. Set SMTP values there only when configuring email.

## Sending invoice and tracking PDFs

The Quotes and orders screen has **PDF** and **Send PDF** actions. The generated document uses the saved quote and invoice totals, product lines and template components, and the order/delivery status history. The recipient comes from the quote's customer email, or the saved customer email when the quote has none. Every send attempt is stored in `db.emailLog` and shown on the **PDF email log** screen. Employees can access only their own quote records; managers and the CEO can access all quotes. The log records whether the SMTP server accepted or rejected the address, its response, and the message ID when available. Acceptance means the receiving mail server took the message; it cannot prove delivery to the inbox. Spam filtering, recipient-side blocks, and later bounces need to be checked with the mail provider using the message ID.

Managers and the CEO can use **PDF email log → Test email connection** to verify SMTP configuration and authentication without sending a message. A successful connection check does not send a customer email.

Email delivery needs an SMTP account. Set these environment variables before starting the app:

| Variable | Purpose |
| --- | --- |
| `SMTP_HOST` | SMTP server hostname |
| `SMTP_PORT` | SMTP port, commonly `587` or `465` |
| `SMTP_SECURE` | `true` for implicit TLS (commonly port 465); `false` for STARTTLS (commonly port 587) |
| `SMTP_USER` | SMTP account username |
| `SMTP_PASS` | SMTP account password or app password |
| `MAIL_FROM` | Sender address verified with the SMTP provider, such as `Easy Buy <billing@example.com>` |

If SMTP is not configured or the recipient is rejected, the app records the failed attempt and its server response. It does not report the address as accepted. Configure a provider-approved app password or SMTP credential in the host's secret manager; never add it to source control. Some hosting providers block outbound SMTP, in which case use an approved transactional email provider or its HTTPS API. After server acceptance, use the provider's delivery/bounce log to investigate messages missing from an inbox.

## New in this upgrade

- **Customer statements (CEO and manager):** `GET /api/customers/:id/statement` downloads a PDF with customer details, credit limit, dated ledger entries, running balance, and current balance. The customer screen has a PDF Statement button.
- **Overdue khata alerts (CEO and manager):** `GET /api/khata/overdue?days=30` returns customers with positive balances and charges older than the selected number of days. The default is `config.js` `overdueDays` (30 days). A small overdue card appears on the management dashboard.
- **Low-stock reorder list (CEO and manager):** `GET /api/reorder-list` returns products at/below reorder level and suggested quantities, including templates based on component availability. `GET /api/report/reorder-list` downloads the PDF. A button is added to PDF reports.
- **Suppliers and purchase orders (CEO and manager):** `GET/POST /api/suppliers` lists and creates suppliers; `GET/POST /api/purchase-orders` lists and creates orders; `POST /api/purchase-orders/:id/receive` adds standalone SKU quantities to stock once and records the receiver and date. A Suppliers and purchases screen is added.
- **Product cost and profit (CEO only):** `POST /api/products/:id/cost` sets an optional cost without changing the existing product-creation route. `GET /api/profit-by-product` reports profit for products with cost and marks products whose cost is missing.
- **Automatic data backup:** The app copies `data/db.json` to `data/backups/db-YYYY-MM-DD.json` at startup and hourly checks, creating at most one backup per day and retaining the latest 14. It never modifies the database through the backup operation. The backup folder is ignored by Git.
- **Order PDF email:** `GET /api/quotes/:id/pdf` downloads an invoice/order PDF, `POST /api/quotes/:id/send-pdf` emails it using SMTP, and `GET /api/email-log` shows role-scoped send history.
- **Shared PDF template:** Dashboard, billing, inventory, employee, leave, expense, delivery, tax, khata, sales, reorder, customer statement, invoice, and order PDFs use the Easy Buy branded header, consistent typography and colors, readable tables, and page numbering.

Run `npm test` for isolated feature tests. Tests use in-memory fixtures or temporary directories and do not load the real `data/db.json`. GitHub Actions runs the same test suite on pushes and pull requests.

## Challenge lifecycle and release

See [AGENTS.md](AGENTS.md) for project-specific instructions and [the project evidence record](docs/PROJECT_EVIDENCE.md) for the Understand, Plan, Build, Test, Review, Document, Ship, and Automate stages. This repository includes a runnable local release; no hosted customer-facing service is configured by default. Keep it a demonstration unless production authentication, authorization, data storage, monitoring, and operational security have been independently reviewed.

## Privacy and security

- `data/db.json`, its backups, and `.env` files are ignored by Git. Do not put real customer or employee data in the demo.
- Initial account passwords must be provided through local environment variables and are stored as SHA-256 hashes by the demo app. Do not reuse personal or production passwords.
- SMTP credentials belong in environment variables or a deployment secret manager. Never put credentials in code, screenshots, evidence files, or commit history.
- The built-in session map and file-based database are suitable only for a local demonstration. Do not deploy this build for real business use without replacing them with production-grade authentication, session storage, and a protected database.

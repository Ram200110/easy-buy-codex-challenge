const fs = require('node:fs');
const path = require('node:path');
const PDFDocument = require('pdfkit');

const output = path.join(__dirname, '..', 'docs', 'Easy_Buy_Codex_Evidence_Pack.pdf');
const doc = new PDFDocument({ size: 'A4', margins: { top: 48, right: 48, bottom: 48, left: 48 }, info: {
  Title: 'Easy Buy - Codex Challenge Evidence Pack', Author: 'Easy Buy project owner'
} });
fs.mkdirSync(path.dirname(output), { recursive: true });
doc.pipe(fs.createWriteStream(output));

const navy = '#17324D', teal = '#247A9B', ink = '#24313C', muted = '#596875', line = '#D5E0E7';
const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;
let page = 1;
function footer() {
  doc.save().strokeColor(line).moveTo(48, doc.page.height - 76).lineTo(doc.page.width - 48, doc.page.height - 76).stroke();
  doc.font('Helvetica').fontSize(8).fillColor(muted).text('Easy Buy | Build with Codex Challenge', 48, doc.page.height - 70, { lineBreak: false });
  doc.text(String(page), doc.page.width - 62, doc.page.height - 70, { width: 14, align: 'right', lineBreak: false });
  doc.restore();
}
function heading(text) {
  doc.moveDown(0.65).font('Helvetica-Bold').fontSize(12).fillColor(navy).text(text.toUpperCase());
  const y = doc.y + 4; doc.strokeColor(line).lineWidth(0.7).moveTo(48, y).lineTo(doc.page.width - 48, y).stroke(); doc.moveDown(0.45);
}
function para(text, opts = {}) {
  doc.font(opts.bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(opts.size || 9.3).fillColor(opts.color || ink)
    .text(text, { width, lineGap: 2.1, paragraphGap: opts.gap ?? 4, ...opts });
}
function bullet(label, text) {
  doc.font('Helvetica').fontSize(9.2).fillColor(ink)
    .text(`- ${label}: ${text}`, { width, lineGap: 1.5, paragraphGap: 4, indent: 5 });
}
function newPage() { footer(); doc.addPage(); page++; doc.y = 48; }

doc.rect(0, 0, doc.page.width, 155).fill(navy);
doc.font('Helvetica-Bold').fontSize(23).fillColor('#FFFFFF').text('EASY BUY', 48, 51);
doc.font('Helvetica').fontSize(13).fillColor('#CFE6F0').text('Build with Codex Challenge | Evidence Pack', 48, 86);
doc.fontSize(9).fillColor('#FFFFFF').text('Evidence compiled 2026-12-19 | Runnable project: Node.js or Docker Compose', 48, 116);
doc.y = 176;
heading('Project overview');
para('Easy Buy is a small-business operations demonstration that connects product inventory, customer quotes, approval, payment, delivery, customer credit, purchasing, and reporting. The challenge work focused on diagnosing customer reports that emailed order PDFs were not arriving.');
para('Project history begins 2026-12-09. The latest existing commit inspected before this continuation was dated 2026-12-16. The challenge-specific continuation was requested on 2026-12-19. Workshop attendance date was not supplied.', { color: muted, size: 8.7 });
heading('Lifecycle stages');
[
  ['Understand', 'Inspected the app, Git history, mail route, existing tests, ignored local data, and setup. Confirmed SMTP is required at runtime.'],
  ['Plan', 'Trace recipient selection and SMTP outcomes; separate mail server acceptance from inbox delivery; add a management-only SMTP check and regression tests; prepare a safe runnable release.'],
  ['Build', 'Added SMTP connection verification, explicit recipient acceptance checks, message ID/server response logging, clearer mail-log feedback, runtime-only first-run passwords, Docker setup, and CI.'],
  ['Test', 'npm test passed: 31 tests, 0 failures. New cases cover accepted and rejected recipients, unconfirmed acceptance, admin-only diagnostics, and missing SMTP setup.'],
  ['Review', 'Reviewed role checks, recipient selection, HTML escaping, SMTP result handling, password setup, and data/secret exclusions. Found legacy demo login text in development history and replaced the public release with a clean-history copy.'],
  ['Document', 'Added AGENTS.md, README setup and troubleshooting, a project evidence record, and this evidence pack.'],
  ['Ship', 'Runnable with npm start or Docker Compose. A clean-history release repository is committed locally in two commits but has not been pushed to GitHub; no live hosted URL is configured.'],
  ['Automate', 'GitHub Actions runs tests on pushes and pull requests. Existing hourly backup logic writes ignored local backups and retains recent copies.']
].forEach(([label, text]) => bullet(label, text));
heading('Email delivery result');
para('A successful SMTP response means the receiving mail server accepted a message for processing. It does not prove the customer received it or that it reached the inbox. The updated log captures acceptance or rejection, server response, and message ID when available. Managers and the CEO can verify SMTP connection/authentication without sending a customer email. Investigate later delivery, bounce, suppression, spam, or recipient filtering with the mail provider and the saved message ID.');
para('No live SMTP credentials were supplied; therefore no external test message was sent and inbox delivery has not been claimed.', { color: muted, size: 8.7 });

newPage();
heading('Project capabilities and model record');
bullet('Codex model', 'gpt-6-luna, as recorded in the active Codex thread metadata.');
bullet('Reasoning effort', 'medium, as recorded in the active Codex thread metadata.');
bullet('Capabilities used', 'Repository and Git history inspection; shell commands; source, test, and documentation edits; Node test execution; PDF generation and visual review; GitHub/plugin capability discovery.');
bullet('Token usage', 'Exact per-turn and whole-chat token counts are not available from the thread history API. No estimates are substituted.');
bullet('Transcript scope', 'Current challenge conversation plus relevant earlier Easy Buy project conversations. One earlier project review recorded 26 passing tests and a pushed supplier-page error-handling update; a separate challenge-scoring conversation summarized the scoring categories. Unrelated content and private local records are excluded. Full transcript export, per-message timestamps, and exact token totals are unavailable.');
heading('Conversation and work chronology');
[
  ['2026-12-19, challenge request', 'The user supplied the challenge submission requirements, asked for a Codex evidence pack, requested project completion, and reported that customers were not receiving emailed PDFs.'],
  ['2026-12-19, understand and review', 'Codex identified Easy Buy as the existing operations project, checked its current tests and mail flow, and flagged that the existing remote is described as private and its earlier history includes demo passwords.'],
  ['2026-12-19, build', 'Codex explained the gap between an SMTP library call resolving and the recipient server accepting the address, then added connection diagnostics, stronger status logging, email regression coverage, documentation, Docker setup, and CI.'],
  ['2026-12-19, test', 'Codex ran the full Node test suite: 31 passed and 0 failed.'],
  ['2026-12-19, ship status', 'Codex prepared local and Docker runnable setup and created a clean-history release repository in two local commits. GitHub publishing, live hosting, and form submission remain uncompleted.']
].forEach(([label, text]) => bullet(label, text));
bullet('Earlier project conversation', 'Project review and supplier-page error handling; the earlier thread reported 26 passing tests and a pushed update to the existing private remote. The legacy remote history is excluded from the clean release because it contains demo credentials.');
bullet('Earlier challenge conversation', 'Codex summarized the challenge scoring categories: lifecycle, Codex use, reasoning and effort, result quality, and problem originality.');
heading('Submission items still needed');
bullet('Workshop date', 'Confirm the attendance date required by the challenge form.');
bullet('Public repository', 'Publish the clean-history release repository as a new public GitHub repository, then record its URL. The original development history must not be made public as-is.');
bullet('Live URL', 'Optional if the runnable release is accepted. No hosted URL is configured.');
bullet('External mail proof', 'Configure approved SMTP credentials privately, run the connection check, then check provider delivery/bounce logs for a real recipient message.');
heading('Reproducible checks');
para('From the repository root, run npm ci and npm test. For a local app, provide unique SEED_CEO_PASSWORD, SEED_MANAGER_PASSWORD, SEED_EMPLOYEE_PASSWORD, and SEED_DRIVER_PASSWORD values before npm start. For Docker, copy .env.example to .env, set the four initial passwords, and run docker compose up --build.');
para('Source evidence: AGENTS.md, README.md, docs/PROJECT_EVIDENCE.md, test/order-pdf.test.js, features/order-pdf-routes.js, and .github/workflows/test.yml.', { color: muted, size: 8.4 });
footer();
doc.end();
doc.on('end', () => console.log(output));

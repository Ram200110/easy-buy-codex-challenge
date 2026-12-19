const test = require('node:test');
const assert = require('node:assert/strict');
const orderPdfRoutes = require('../features/order-pdf-routes');
const { amountWords } = require('../features/order-pdf');
const { apiFor, request } = require('../support-fixtures');

const sampleDb = () => ({
  quotes: [{ id: 'Q-0001', createdById: 'user-employee', createdBy: 'Meena', customer: 'Asha Stores', email: 'asha@example.test', phone: '123', address: 'Main Road', items: [{ sku: 'TV-1', name: 'Television', qty: 1, price: 1000, amount: 1000, components: [{ sku: 'SCREEN-1', qty: 1 }] }], subtotal: 1000, discount: 0, shipping: 0, taxable: 1000, cgst: 90, sgst: 90, gst: 180, total: 1180, status: 'With Delivery', history: [{ status: 'Pending Approval', by: 'Meena', at: '2026-12-01T10:00:00Z' }] }],
  bills: [{ id: 'INV-0001', quoteId: 'Q-0001', customer: 'Asha Stores', date: '2026-12-02', items: [{ sku: 'TV-1', name: 'Television', qty: 1, price: 1000, amount: 1000, components: [{ sku: 'SCREEN-1', qty: 1 }] }], subtotal: 1000, discount: 0, shipping: 0, taxable: 1000, cgst: 90, sgst: 90, gst: 180, total: 1180, payMethod: 'UPI' }],
  deliveries: [{ id: 'delivery-1', quoteId: 'Q-0001', status: 'In Transit', location: 'Chennai', track: [{ status: 'Packed', location: 'Warehouse', at: '2026-12-02T10:00:00Z' }, { status: 'In Transit', location: 'Chennai', at: '2026-12-03T10:00:00Z' }] }],
  customers: [{ id: 'customer-1', name: 'Asha Stores', email: 'asha@example.test', phone: '123', address: 'Main Road' }],
  users: [{ id: 'user-employee', name: 'Meena', role: 'employee' }], products: [{ sku: 'SCREEN-1', name: 'Screen', hsn: '8528' }]
});

test('order PDF is downloadable to the employee who owns the quote and includes a valid PDF', async t => {
  const base = await apiFor(t, orderPdfRoutes, sampleDb());
  const response = await request(base, '/api/quotes/Q-0001/pdf');
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /application\/pdf/);
  assert.ok(Buffer.from(await response.arrayBuffer()).subarray(0, 5).equals(Buffer.from('%PDF-')));
});

test('employee cannot download another employee quote PDF', async t => {
  const db = sampleDb(); db.quotes[0].createdById = 'another-user';
  const base = await apiFor(t, orderPdfRoutes, db);
  const response = await request(base, '/api/quotes/Q-0001/pdf');
  assert.equal(response.status, 403);
});

test('sending records the recipient and sent result in the email log', async t => {
  const db = sampleDb(); let sentMessage;
  const mount = (app, ctx) => orderPdfRoutes(app, ctx, { sendMail: async message => { sentMessage = message; return { accepted: [message.to], rejected: [], messageId: '<mail-123@example.test>', response: '250 2.0.0 queued' }; } });
  const base = await apiFor(t, mount, db);
  const response = await request(base, '/api/quotes/Q-0001/send-pdf', { method: 'POST', body: {} });
  assert.equal(response.status, 200);
  assert.equal(sentMessage.to, 'asha@example.test');
  assert.equal(sentMessage.attachments[0].content.subarray(0, 5).toString(), '%PDF-');
  assert.equal(db.emailLog[0].status, 'Accepted by mail server');
  assert.equal(db.emailLog[0].messageId, '<mail-123@example.test>');
  assert.equal(db.emailLog[0].serverResponse, '250 2.0.0 queued');
  assert.equal(db.emailLog[0].invoiceId, 'INV-0001');
  assert.equal(db.emailLog[0].sentBy, 'Test User');
});

test('a recipient rejected by the SMTP server is logged as failed', async t => {
  const db = sampleDb();
  const mount = (app, ctx) => orderPdfRoutes(app, ctx, { sendMail: async () => ({ accepted: [], rejected: ['asha@example.test'], response: '550 5.1.1 mailbox unavailable' }) });
  const base = await apiFor(t, mount, db), response = await request(base, '/api/quotes/Q-0001/send-pdf', { method: 'POST', body: {} });
  assert.equal(response.status, 502);
  assert.match((await response.json()).error, /rejected/);
  assert.equal(db.emailLog[0].status, 'Failed');
  assert.deepEqual(db.emailLog[0].rejected, ['asha@example.test']);
  assert.match(db.emailLog[0].serverResponse, /550/);
});

test('SMTP response without recipient acceptance is not reported as sent', async t => {
  const db = sampleDb();
  const mount = (app, ctx) => orderPdfRoutes(app, ctx, { sendMail: async () => ({ accepted: [], rejected: [] }) });
  const base = await apiFor(t, mount, db), response = await request(base, '/api/quotes/Q-0001/send-pdf', { method: 'POST', body: {} });
  assert.equal(response.status, 502);
  assert.equal(db.emailLog[0].status, 'Failed');
});

test('SMTP connection test reports success and does not send an email', async t => {
  const db = sampleDb(); let verified = 0;
  const mount = (app, ctx) => orderPdfRoutes(app, ctx, { verifyMail: async () => { verified++; return true; } });
  const base = await apiFor(t, mount, db), response = await request(base, '/api/email-settings/test', { method: 'POST', role: 'manager', body: {} });
  assert.equal(response.status, 200);
  assert.match((await response.json()).message, /authentication succeeded/);
  assert.equal(verified, 1);
  assert.equal(db.emailLog, undefined);
});

test('SMTP connection test is restricted to management', async t => {
  const base = await apiFor(t, orderPdfRoutes, sampleDb());
  assert.equal((await request(base, '/api/email-settings/test', { method: 'POST', role: 'employee', body: {} })).status, 403);
});

test('SMTP connection test reports missing configuration', async t => {
  const base = await apiFor(t, (app, ctx) => orderPdfRoutes(app, ctx, { env: {} }), sampleDb());
  const response = await request(base, '/api/email-settings/test', { method: 'POST', role: 'manager', body: {} });
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /SMTP settings/);
});

test('missing SMTP configuration is reported and the failed attempt is logged', async t => {
  const db = sampleDb();
  const mount = (app, ctx) => orderPdfRoutes(app, ctx, { env: {} });
  const base = await apiFor(t, mount, db);
  const response = await request(base, '/api/quotes/Q-0001/send-pdf', { method: 'POST', body: {} });
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /SMTP settings/);
  assert.equal(db.emailLog[0].status, 'Failed');
  assert.ok(db.saveCount >= 2);
});

test('amount in words converts Indian number groups', () => {
  assert.equal(amountWords(215114), 'Two Lakh Fifteen Thousand One Hundred Fourteen Rupees Only');
  assert.equal(amountWords(25.5), 'Twenty Five Rupees and Fifty Paise Only');
});

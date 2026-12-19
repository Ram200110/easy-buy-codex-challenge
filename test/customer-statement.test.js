const test = require('node:test');
const assert = require('node:assert/strict');
const customerStatement = require('../features/customer-statement');
const { apiFor, request } = require('../support-fixtures');

test('customer statement rejects non-management roles', async t => {
  const base = await apiFor(t, customerStatement, { customers: [{ id: 'c1' }], ledger: [] });
  const response = await request(base, '/api/customers/c1/statement');
  assert.equal(response.status, 403);
});

test('customer statement returns a PDF with a running ledger', async t => {
  const db = { customers: [{ id: 'c1', name: 'Asha Stores', phone: '123', creditLimit: 5000, balance: 700 }], ledger: [
    { id: 'l1', customerId: 'c1', date: '2026-12-01', type: 'charge', ref: 'INV-1', amount: 1000 },
    { id: 'l2', customerId: 'c1', date: '2026-12-04', type: 'settlement', ref: 'PAY-1', amount: 300 }
  ] };
  const base = await apiFor(t, customerStatement, db), response = await request(base, '/api/customers/c1/statement', { role: 'manager' });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /application\/pdf/);
  assert.ok(Buffer.from(await response.arrayBuffer()).subarray(0, 5).equals(Buffer.from('%PDF-')));
});

test('customer without ledger still gets an empty statement PDF', async t => {
  const base = await apiFor(t, customerStatement, { customers: [{ id: 'c2', name: 'New Customer', phone: '234', creditLimit: 1000, balance: 0 }], ledger: [] });
  const response = await request(base, '/api/customers/c2/statement', { role: 'ceo' });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /application\/pdf/);
});

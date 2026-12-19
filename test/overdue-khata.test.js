const test = require('node:test');
const assert = require('node:assert/strict');
const overdueKhata = require('../features/overdue-khata');
const { apiFor, request } = require('../support-fixtures');

test('overdue khata rejects non-management roles', async t => {
  const base = await apiFor(t, overdueKhata, { customers: [], ledger: [] });
  assert.equal((await request(base, '/api/khata/overdue')).status, 403);
});

test('overdue khata reports the oldest unsettled charge and amount', async t => {
  const db = { customers: [{ id: 'c1', name: 'Old Account', phone: '123', balance: 80 }], ledger: [
    { customerId: 'c1', date: '2026-10-01', type: 'charge', amount: 100 },
    { customerId: 'c1', date: '2026-10-10', type: 'settlement', amount: 40 },
    { customerId: 'c1', date: '2026-12-01', type: 'charge', amount: 20 }
  ] };
  const base = await apiFor(t, overdueKhata, db), response = await request(base, '/api/khata/overdue?days=30', { role: 'manager' });
  const result = await response.json();
  assert.equal(response.status, 200);
  assert.equal(result.days, 30);
  assert.equal(result.customers[0].oldestChargeDate, '2026-10-01');
  assert.equal(result.customers[0].overdueAmount, 60);
});

test('overdue khata excludes zero-balance and ledger-free customers', async t => {
  const db = { customers: [{ id: 'c1', name: 'Settled', balance: 0 }, { id: 'c2', name: 'No Ledger', balance: 500 }], ledger: [
    { customerId: 'c1', date: '2026-09-01', type: 'charge', amount: 900 },
    { customerId: 'c1', date: '2026-09-10', type: 'settlement', amount: 900 }
  ] };
  const base = await apiFor(t, overdueKhata, db), response = await request(base, '/api/khata/overdue', { role: 'ceo' });
  assert.deepEqual((await response.json()).customers, []);
});

test('reversal reduces its matching charge instead of a different older charge', async t => {
  const db = { customers: [{ id: 'c1', name: 'Reversed', balance: 100 }], ledger: [
    { customerId: 'c1', date: '2026-10-01', type: 'charge', ref: 'Q-OLD', amount: 100 },
    { customerId: 'c1', date: '2026-12-01', type: 'charge', ref: 'Q-CANCELLED', amount: 100 },
    { customerId: 'c1', date: '2026-12-02', type: 'reversal', ref: 'Q-CANCELLED', amount: -100 }
  ] };
  const base = await apiFor(t, overdueKhata, db), response = await request(base, '/api/khata/overdue?days=30', { role: 'manager' });
  const result = await response.json();
  assert.equal(result.customers.length, 1);
  assert.equal(result.customers[0].oldestChargeDate, '2026-10-01');
  assert.equal(result.customers[0].overdueAmount, 100);
});

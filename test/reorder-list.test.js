const test = require('node:test');
const assert = require('node:assert/strict');
const reorderList = require('../features/reorder-list');
const { apiFor, request } = require('../support-fixtures');

test('reorder list endpoints reject non-management roles', async t => {
  const base = await apiFor(t, reorderList, { products: [] });
  assert.equal((await request(base, '/api/reorder-list')).status, 403);
  assert.equal((await request(base, '/api/report/reorder-list')).status, 403);
});

test('reorder list includes standalone and template sellable quantities and PDF', async t => {
  const db = { products: [
    { sku: 'P1', name: 'Part', stock: 2, reserved: 0, reorder: 5 },
    { sku: 'P2', name: 'Healthy', stock: 20, reserved: 0, reorder: 5 },
    { sku: 'KIT', name: 'Kit', stock: 0, reserved: 0, reorder: 2, components: [{ sku: 'P1', qty: 2 }] }
  ] };
  const base = await apiFor(t, reorderList, db), response = await request(base, '/api/reorder-list', { role: 'manager' }), rows = await response.json();
  assert.deepEqual(rows.map(row => [row.sku, row.sellable, row.suggestedOrderQty]), [['P1', 2, 3], ['KIT', 1, 1]]);
  const pdf = await request(base, '/api/report/reorder-list', { role: 'ceo' });
  assert.equal(pdf.status, 200);
  assert.match(pdf.headers.get('content-type'), /application\/pdf/);
});

test('reorder list omits products above reorder threshold', async t => {
  const base = await apiFor(t, reorderList, { products: [{ sku: 'OK', name: 'In stock', stock: 8, reserved: 1, reorder: 5 }] });
  assert.deepEqual(await (await request(base, '/api/reorder-list', { role: 'ceo' })).json(), []);
});

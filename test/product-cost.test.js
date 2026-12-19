const test = require('node:test');
const assert = require('node:assert/strict');
const productCost = require('../features/product-cost');
const { apiFor, request } = require('../support-fixtures');

test('product cost and product profit routes are CEO-only', async t => {
  const base = await apiFor(t, productCost, { products: [{ id: 'p1', sku: 'A', price: 100, sold: 1 }] });
  assert.equal((await request(base, '/api/profit-by-product', { role: 'manager' })).status, 403);
  assert.equal((await request(base, '/api/products/p1/cost', { role: 'manager', method: 'POST', body: { cost: 50 } })).status, 403);
});

test('CEO can set cost and get per-product profit', async t => {
  const db = { products: [{ id: 'p1', sku: 'A', name: 'Adapter', price: 100, sold: 5 }] };
  const base = await apiFor(t, productCost, db), set = await request(base, '/api/products/p1/cost', { role: 'ceo', method: 'POST', body: { cost: 40 } });
  assert.equal(set.status, 200);
  const result = await (await request(base, '/api/profit-by-product', { role: 'ceo' })).json();
  assert.equal(result.products[0].profit, 300);
  assert.equal(result.totalProfit, 300);
});

test('product without cost is labeled and invalid cost is rejected', async t => {
  const db = { products: [{ id: 'p1', sku: 'NO-COST', name: 'Unknown cost', price: 100, sold: 9 }] };
  const base = await apiFor(t, productCost, db), result = await (await request(base, '/api/profit-by-product', { role: 'ceo' })).json();
  assert.equal(result.products[0].costNotSet, true);
  assert.deepEqual(result.costNotSet, ['NO-COST']);
  assert.equal(Object.hasOwn(result.products[0], 'profit'), false);
  const invalid = await request(base, '/api/products/p1/cost', { role: 'ceo', method: 'POST', body: { cost: -1 } });
  assert.equal(invalid.status, 400);
});

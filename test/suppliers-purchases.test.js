const test = require('node:test');
const assert = require('node:assert/strict');
const suppliersPurchases = require('../features/suppliers-purchases');
const { apiFor, request } = require('../support-fixtures');

test('supplier and purchase order routes reject non-management roles', async t => {
  const base = await apiFor(t, suppliersPurchases, { products: [] });
  assert.equal((await request(base, '/api/suppliers')).status, 403);
  assert.equal((await request(base, '/api/suppliers', { method: 'POST', body: { name: 'Vendor' } })).status, 403);
  assert.equal((await request(base, '/api/purchase-orders')).status, 403);
});

test('supplier purchase order receipt adds stock once and records receiver', async t => {
  const db = { suppliers: [], purchaseOrders: [], products: [{ id: 'p1', sku: 'MOU', name: 'Mouse', stock: 4, reserved: 2, components: [] }] };
  const base = await apiFor(t, suppliersPurchases, db);
  const supplierResponse = await request(base, '/api/suppliers', { role: 'manager', method: 'POST', body: { name: 'Supply House' } }), supplier = await supplierResponse.json();
  assert.equal(supplierResponse.status, 201);
  const orderResponse = await request(base, '/api/purchase-orders', { role: 'manager', method: 'POST', body: { supplierId: supplier.id, items: 'MOU:5:120' } }), order = await orderResponse.json();
  assert.equal(order.status, 'Ordered');
  assert.equal(order.totalCost, 600);
  const first = await request(base, `/api/purchase-orders/${order.id}/receive`, { role: 'manager', method: 'POST', body: {} });
  assert.equal((await first.json()).alreadyReceived, false);
  const second = await request(base, `/api/purchase-orders/${order.id}/receive`, { role: 'manager', method: 'POST', body: {} });
  assert.equal((await second.json()).alreadyReceived, true);
  assert.equal(db.products[0].stock, 9);
  assert.equal(db.purchaseOrders[0].receivedBy, 'Test User');
  assert.equal(db.purchaseOrders[0].receivedAt, '2026-12-16');
});

test('purchase orders reject templates and invalid suppliers', async t => {
  const db = { suppliers: [], purchaseOrders: [], products: [{ sku: 'KIT', name: 'Kit', stock: 0, reserved: 0, components: [{ sku: 'P', qty: 1 }] }] };
  const base = await apiFor(t, suppliersPurchases, db);
  const missingSupplier = await request(base, '/api/purchase-orders', { role: 'ceo', method: 'POST', body: { supplierId: 'missing', items: 'KIT:1:10' } });
  assert.equal(missingSupplier.status, 400);
  const supplier = await (await request(base, '/api/suppliers', { role: 'ceo', method: 'POST', body: { name: 'Vendor' } })).json();
  const template = await request(base, '/api/purchase-orders', { role: 'ceo', method: 'POST', body: { supplierId: supplier.id, items: 'KIT:1:10' } });
  assert.equal(template.status, 400);
  assert.equal(db.purchaseOrders.length, 0);
});

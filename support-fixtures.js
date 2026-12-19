const express = require('express');

function need(...roles) {
  return (req, res, next) => roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Not allowed for your role' });
}

async function apiFor(t, mount, db, extra = {}) {
  const app = express(); app.use(express.json());
  app.use((req, res, next) => { req.user = { id: req.headers['x-user-id'] || 'test-user', name: req.headers['x-user-name'] || 'Test User', role: req.headers['x-role'] || 'employee' }; next(); });
  const ctx = { getDb: () => db, need, MGMT: ['ceo', 'manager'], save: () => { db.saveCount = (db.saveCount || 0) + 1; },
    uid: (() => { let count = 0; return () => `test-${++count}`; })(), r2: value => Math.round(value * 100) / 100,
    today: () => '2026-12-16', CFG: { overdueDays: 30 },
    sellable: product => product.components?.length ? Math.min(...product.components.map(component => {
      const part = db.products.find(item => item.sku === component.sku); return part ? Math.floor((part.stock - (part.reserved || 0)) / component.qty) : 0;
    })) : product.stock - (product.reserved || 0),
    pdf: (res, title) => res.type('pdf').attachment(`${title}.pdf`).send(Buffer.from('%PDF-test')),
    file: 'unused-test-path', ...extra };
  mount(app, ctx);
  const server = app.listen(0);
  t.after(() => new Promise(resolve => server.close(resolve)));
  await new Promise(resolve => server.once('listening', resolve));
  return `http://127.0.0.1:${server.address().port}`;
}

function request(base, pathname, { role = 'employee', method = 'GET', body } = {}) {
  return fetch(base + pathname, { method, headers: { 'Content-Type': 'application/json', 'x-role': role, 'x-user-name': 'Test User', 'x-user-id': 'user-employee' }, body: body === undefined ? undefined : JSON.stringify(body) });
}

module.exports = { apiFor, request };

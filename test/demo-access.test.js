const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const registerDemoAccess = require('../features/demo-access');
const createReadOnlyGate = require('../features/read-only-gate');

async function demoApi(t, readOnlyDemo) {
  const app = express();
  const sessions = new Map();
  let nextToken = 0;
  registerDemoAccess(app, {
    db: { users: [{ id: 'ceo-id', username: 'ceo', role: 'ceo' }] },
    sessions,
    readOnlyDemo,
    token: () => `test-token-${++nextToken}`
  });
  const server = app.listen(0);
  t.after(() => new Promise(resolve => server.close(resolve)));
  await new Promise(resolve => server.once('listening', resolve));
  return { base: `http://127.0.0.1:${server.address().port}`, sessions };
}

test('public demo info reveals no account names or passwords', async t => {
  const { base } = await demoApi(t, true);
  const response = await fetch(`${base}/api/demo-info`);
  assert.deepEqual(await response.json(), { readOnlyDemo: true });
});

test('read-only demo access creates a viewer session without credentials', async t => {
  const { base, sessions } = await demoApi(t, true);
  const response = await fetch(`${base}/api/demo-login`, { method: 'POST' });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.user.name, 'Public Demo Viewer');
  assert.equal(body.user.role, 'ceo');
  assert.equal(sessions.get(body.token), 'ceo-id');
});

test('anonymous demo access is disabled outside read-only mode', async t => {
  const { base } = await demoApi(t, false);
  const response = await fetch(`${base}/api/demo-login`, { method: 'POST' });
  assert.equal(response.status, 404);
});

test('read-only server gate permits reads and rejects writes', async t => {
  const app = express();
  app.use(createReadOnlyGate(true));
  app.get('/items', (req, res) => res.json({ items: [] }));
  app.post('/items', (req, res) => res.json({ saved: true }));
  const server = app.listen(0);
  t.after(() => new Promise(resolve => server.close(resolve)));
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  assert.equal((await fetch(`${base}/items`)).status, 200);
  assert.equal((await fetch(`${base}/items`, { method: 'POST' })).status, 403);
});

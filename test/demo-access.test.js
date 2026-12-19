const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const registerDemoAccess = require('../features/demo-access');
const createReadOnlyGate = require('../features/read-only-gate');

async function demoApi(t, readOnlyDemo) {
  const app = express();
  app.use(express.json());
  const sessions = new Map();
  let nextToken = 0;
  registerDemoAccess(app, {
    db: { users: ['ceo', 'manager', 'employee', 'driver'].map(role => ({ id: `${role}-id`, username: role, role })) },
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

test('read-only demo access creates password-free sessions for each role', async t => {
  const { base, sessions } = await demoApi(t, true);
  for (const role of ['ceo', 'manager', 'employee', 'driver']) {
    const response = await fetch(`${base}/api/demo-login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role })
    });
    const body = await response.json();
    assert.equal(response.status, 200);
    const label = role === 'ceo' ? 'CEO' : role[0].toUpperCase() + role.slice(1);
    assert.equal(body.user.name, `Public ${label} Viewer`);
    assert.equal(body.user.role, role);
    assert.equal(sessions.get(body.token), `${role}-id`);
  }
});

test('anonymous demo access is disabled outside read-only mode', async t => {
  const { base } = await demoApi(t, false);
  const response = await fetch(`${base}/api/demo-login`, { method: 'POST' });
  assert.equal(response.status, 404);
});

test('demo viewer rejects roles outside the supported list', async t => {
  const { base } = await demoApi(t, true);
  const response = await fetch(`${base}/api/demo-login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: 'administrator' })
  });
  assert.equal(response.status, 400);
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

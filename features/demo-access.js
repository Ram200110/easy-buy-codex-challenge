function registerDemoAccess(app, { db, sessions, readOnlyDemo, token }) {
  app.get('/api/demo-info', (req, res) => res.json({ readOnlyDemo: Boolean(readOnlyDemo) }));

  app.post('/api/demo-login', (req, res) => {
    if (!readOnlyDemo) return res.status(404).json({ error: 'Demo access is not enabled.' });
    const role = String(req.body?.role || 'ceo');
    if (!['ceo', 'manager', 'employee', 'driver'].includes(role)) return res.status(400).json({ error: 'Choose a valid demo role.' });
    const viewer = db.users.find(user => user.role === role);
    if (!viewer) return res.status(503).json({ error: 'Demo viewer is unavailable.' });
    const sessionToken = token();
    sessions.set(sessionToken, viewer.id);
    const label = role === 'ceo' ? 'CEO' : role[0].toUpperCase() + role.slice(1);
    res.json({ token: sessionToken, user: { id: viewer.id, name: `Public ${label} Viewer`, role: viewer.role } });
  });
}

module.exports = registerDemoAccess;

function registerDemoAccess(app, { db, sessions, readOnlyDemo, token }) {
  app.get('/api/demo-info', (req, res) => res.json({ readOnlyDemo: Boolean(readOnlyDemo) }));

  app.post('/api/demo-login', (req, res) => {
    if (!readOnlyDemo) return res.status(404).json({ error: 'Demo access is not enabled.' });
    const viewer = db.users.find(user => user.role === 'ceo');
    if (!viewer) return res.status(503).json({ error: 'Demo viewer is unavailable.' });
    const sessionToken = token();
    sessions.set(sessionToken, viewer.id);
    res.json({ token: sessionToken, user: { id: viewer.id, name: 'Public Demo Viewer', role: viewer.role } });
  });
}

module.exports = registerDemoAccess;

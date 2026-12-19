const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function createReadOnlyGate(readOnlyDemo) {
  return (req, res, next) => {
    if (readOnlyDemo && !READ_METHODS.has(req.method)) {
      return res.status(403).json({ error: 'This public demo is read-only.' });
    }
    next();
  };
}

module.exports = createReadOnlyGate;

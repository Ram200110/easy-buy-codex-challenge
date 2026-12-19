module.exports = (app, ctx) => {
  app.post('/api/products/:id/cost', ctx.need('ceo'), (req, res) => {
    const product = ctx.getDb().products.find(item => item.id === req.params.id), cost = Number(req.body.cost);
    if (!product) return res.sendStatus(404);
    if (req.body.cost === '' || req.body.cost == null || !Number.isFinite(cost) || cost < 0) return res.status(400).json({ error: 'Enter a valid non-negative cost' });
    product.cost = ctx.r2(cost); ctx.save(); res.json({ ok: 1, cost: product.cost });
  });
  app.get('/api/profit-by-product', ctx.need('ceo'), (req, res) => {
    const products = ctx.getDb().products.map(product => product.cost == null
      ? { sku: product.sku, name: product.name, sold: Number(product.sold) || 0, costNotSet: true }
      : { sku: product.sku, name: product.name, sold: Number(product.sold) || 0, cost: product.cost, unitProfit: ctx.r2(product.price - product.cost), profit: ctx.r2((Number(product.sold) || 0) * (product.price - product.cost)), costNotSet: false });
    res.json({ products, totalProfit: ctx.r2(products.reduce((sum, product) => sum + (product.profit || 0), 0)), costNotSet: products.filter(product => product.costNotSet).map(product => product.sku) });
  });
};

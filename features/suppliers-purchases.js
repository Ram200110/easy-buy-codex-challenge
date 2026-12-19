module.exports = (app, ctx) => {
  const collections = () => {
    const db = ctx.getDb(); db.suppliers ||= []; db.purchaseOrders ||= [];
    return db;
  };
  const parseItems = input => {
    if (Array.isArray(input)) return input.map(item => ({ sku: String(item.sku || '').trim(), qty: Number(item.qty), unitCost: Number(item.unitCost) }));
    return String(input || '').split(',').map(part => part.trim()).filter(Boolean).map(part => {
      const [sku, qty, unitCost] = part.split(':'); return { sku: String(sku || '').trim(), qty: Number(qty), unitCost: Number(unitCost) };
    });
  };
  app.get('/api/suppliers', ctx.need(...ctx.MGMT), (req, res) => res.json(collections().suppliers));
  app.post('/api/suppliers', ctx.need(...ctx.MGMT), (req, res) => {
    const db = collections(), name = String(req.body.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Supplier name is required' });
    const supplier = { id: ctx.uid(), name, phone: req.body.phone || '', email: req.body.email || '', address: req.body.address || '', created: ctx.today() };
    db.suppliers.push(supplier); ctx.save(); res.status(201).json(supplier);
  });
  app.get('/api/purchase-orders', ctx.need(...ctx.MGMT), (req, res) => res.json(collections().purchaseOrders));
  app.post('/api/purchase-orders', ctx.need(...ctx.MGMT), (req, res) => {
    const db = collections(), supplier = db.suppliers.find(item => item.id === req.body.supplierId), items = parseItems(req.body.items);
    if (!supplier) return res.status(400).json({ error: 'Choose a valid supplier' });
    if (!items.length) return res.status(400).json({ error: 'Add at least one purchase item' });
    for (const item of items) {
      const product = db.products.find(entry => entry.sku === item.sku);
      if (!product || product.components?.length) return res.status(400).json({ error: `Unknown or template SKU: ${item.sku}` });
      if (!(item.qty > 0) || !(item.unitCost >= 0) || !Number.isFinite(item.qty) || !Number.isFinite(item.unitCost)) return res.status(400).json({ error: `Invalid quantity or unit cost for ${item.sku}` });
    }
    const order = { id: `PO-${ctx.uid()}`, supplierId: supplier.id, supplier: supplier.name, items,
      totalCost: ctx.r2(items.reduce((sum, item) => sum + item.qty * item.unitCost, 0)), status: 'Ordered', created: ctx.today(), createdBy: req.user.name };
    db.purchaseOrders.push(order); ctx.save(); res.status(201).json(order);
  });
  app.post('/api/purchase-orders/:id/receive', ctx.need(...ctx.MGMT), (req, res) => {
    const db = collections(), order = db.purchaseOrders.find(item => item.id === req.params.id);
    if (!order) return res.sendStatus(404);
    if (order.status === 'Received') return res.json({ ok: 1, alreadyReceived: true, order });
    for (const item of order.items) {
      const product = db.products.find(entry => entry.sku === item.sku);
      if (!product || product.components?.length) return res.status(400).json({ error: `Unknown or template SKU: ${item.sku}` });
      if (product.stock + item.qty < product.reserved) return res.status(400).json({ error: `Stock cannot go below the reserved units (${product.reserved})` });
    }
    for (const item of order.items) db.products.find(entry => entry.sku === item.sku).stock += item.qty;
    order.status = 'Received'; order.receivedAt = ctx.today(); order.receivedBy = req.user.name;
    ctx.save(); res.json({ ok: 1, alreadyReceived: false, order });
  });
};

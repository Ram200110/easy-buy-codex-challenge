module.exports = (app, ctx) => {
  const list = () => ctx.getDb().products.filter(product => ctx.sellable(product) <= Number(product.reorder || 0)).map(product => {
    const available = ctx.sellable(product), reorder = Math.max(0, Number(product.reorder) || 0);
    return { sku: product.sku, name: product.name, sellable: available, reorder, suggestedOrderQty: Math.max(0, reorder - available), isTemplate: !!product.components?.length };
  });
  app.get('/api/reorder-list', ctx.need(...ctx.MGMT), (req, res) => res.json(list()));
  app.get('/api/report/reorder-list', ctx.need(...ctx.MGMT), (req, res) => {
    const rows = list().map(({ isTemplate, ...row }) => row);
    ctx.pdf(res, 'Low Stock Reorder List', [['sku', 'SKU'], ['name', 'Product'], ['sellable', 'Sellable now'], ['reorder', 'Reorder level'], ['suggestedOrderQty', 'Suggested order quantity']], rows);
  });
};

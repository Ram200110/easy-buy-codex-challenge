const customerStatement = require('./customer-statement');
const overdueKhata = require('./overdue-khata');
const reorderList = require('./reorder-list');
const suppliersPurchases = require('./suppliers-purchases');
const productCost = require('./product-cost');
const automaticBackup = require('./automatic-backup');
const orderPdfRoutes = require('./order-pdf-routes');

module.exports = (app, ctx) => {
  customerStatement(app, ctx);
  overdueKhata(app, ctx);
  reorderList(app, ctx);
  suppliersPurchases(app, ctx);
  productCost(app, ctx);
  automaticBackup(app, ctx);
  orderPdfRoutes(app, ctx);
};

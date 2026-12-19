const { createReportPdf, money } = require('./pdf-template');

module.exports = (app, ctx) => {
  app.get('/api/customers/:id/statement', ctx.need(...ctx.MGMT), async (req, res) => {
    const db = ctx.getDb(), customer = db.customers.find(item => item.id === req.params.id);
    if (!customer) return res.sendStatus(404);
    const entries = (db.ledger || []).filter(entry => entry.customerId === customer.id).slice().sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.id).localeCompare(String(b.id)));
    let balance = 0;
    const rows = entries.map(entry => {
      balance = ctx.r2(balance + (entry.type === 'charge' ? Number(entry.amount) : entry.type === 'reversal' ? Number(entry.amount) : -Number(entry.amount)));
      return { date: entry.date, type: entry.type, ref: entry.ref, amount: entry.type === 'charge' || entry.type === 'reversal' ? entry.amount : -entry.amount, balance };
    });
    try {
      const buffer = await createReportPdf({
        title: 'Customer Credit Statement', subtitle: `Customer account · ${customer.name}`,
        filename: `Customer_Statement_${customer.id}.pdf`,
        metadata: [
          { label: 'Customer', value: customer.name },
          { label: 'Phone', value: customer.phone },
          { label: 'Credit limit', value: money(customer.creditLimit) },
          { label: 'Current unpaid balance', value: money(customer.balance) }
        ],
        columns: [
          { key: 'date', label: 'Date' }, { key: 'type', label: 'Entry type' },
          { key: 'ref', label: 'Reference' }, { key: 'amount', label: 'Amount', format: value => money(value) },
          { key: 'balance', label: 'Running balance', format: value => money(value) }
        ], rows
      });
      res.type('application/pdf').attachment(`Customer_Statement_${customer.id}.pdf`).send(buffer);
    } catch (error) { console.error('Customer statement PDF failed:', error); res.status(500).json({ error: 'Could not generate the customer statement PDF.' }); }
  });
};

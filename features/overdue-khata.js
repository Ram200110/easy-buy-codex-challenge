module.exports = (app, ctx) => {
  app.get('/api/khata/overdue', ctx.need(...ctx.MGMT), (req, res) => {
    const db = ctx.getDb(), configured = Number(ctx.CFG.overdueDays) || 30;
    const parsedDays = Number(req.query.days), days = Number.isInteger(parsedDays) && parsedDays >= 0 ? parsedDays : configured;
    const cutoff = new Date(ctx.today() + 'T00:00:00.000Z'); cutoff.setUTCDate(cutoff.getUTCDate() - days);
    const cutoffDate = cutoff.toISOString().slice(0, 10);
    const results = (db.customers || []).filter(customer => Number(customer.balance) > 0).flatMap(customer => {
      const ledger = (db.ledger || []).filter(entry => entry.customerId === customer.id).slice().sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.id).localeCompare(String(b.id)));
      const charges = [];
      for (const entry of ledger) {
        if (entry.type === 'charge') charges.push({ date: entry.date, ref: entry.ref, remaining: Math.max(0, Number(entry.amount) || 0) });
        else {
          let reduction = entry.type === 'reversal' ? Math.abs(Number(entry.amount) || 0) : entry.type === 'settlement' ? Number(entry.amount) || 0 : 0;
          const targets = entry.type === 'reversal' && entry.ref ? charges.filter(charge => charge.ref === entry.ref) : charges;
          for (const charge of targets) {
            const applied = Math.min(charge.remaining, reduction); charge.remaining -= applied; reduction -= applied;
            if (!reduction) break;
          }
        }
      }
      const open = charges.filter(charge => charge.remaining > 0), overdue = open.filter(charge => charge.date < cutoffDate);
      if (!overdue.length) return [];
      const oldest = overdue[0];
      return [{ id: customer.id, name: customer.name, phone: customer.phone, balance: customer.balance,
        oldestChargeDate: oldest.date, overdueDays: Math.floor((Date.parse(ctx.today()) - Date.parse(oldest.date)) / 86400000),
        overdueAmount: ctx.r2(overdue.reduce((sum, charge) => sum + charge.remaining, 0)) }];
    });
    res.json({ days, customers: results });
  });
};

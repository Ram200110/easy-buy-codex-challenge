const { createOrderPdf } = require('./order-pdf');
const { createTransport } = require('./mailer');

const roleCanSeeQuote = (req, quote, management) => management.includes(req.user.role) || (req.user.role === 'employee' && quote.createdById === req.user.id);
const safeFilename = value => String(value || 'order').replace(/[^a-z0-9_-]/gi, '_');

module.exports = (app, ctx, options = {}) => {
  const env = options.env || process.env;
  const getTransport = () => {
    const result = createTransport(env);
    if (!result.configured) { const error = new Error('Email is not configured. Set the SMTP settings before sending.'); error.code = 'MAIL_NOT_CONFIGURED'; throw error; }
    return result.transport;
  };
  const sendMail = options.sendMail || (message => getTransport().sendMail(message));
  const verifyMail = options.verifyMail || (() => getTransport().verify());
  const getOrder = (db, id) => {
    const quote = (db.quotes || []).find(entry => entry.id === id);
    if (!quote) return null;
    const bill = (db.bills || []).find(entry => entry.quoteId === quote.id) || null;
    const delivery = (db.deliveries || []).find(entry => entry.quoteId === quote.id || entry.id === quote.deliveryId) || null;
    const customer = (db.customers || []).find(entry => entry.id === quote.customerId) || null;
    const handledBy = (db.users || []).find(entry => entry.id === quote.createdById) || null;
    return { quote, bill, delivery, customer, handledBy, products: db.products || [] };
  };
  const emailLog = db => (db.emailLog ||= []);
  const authorizeQuote = (req, res, order) => {
    if (!roleCanSeeQuote(req, order.quote, ctx.MGMT)) { res.status(403).json({ error: 'You can only send PDFs for quotes you created.' }); return false; }
    return true;
  };

  app.get('/api/quotes/:id/pdf', ctx.need('ceo', 'manager', 'employee'), async (req, res) => {
    const db = ctx.getDb(), order = getOrder(db, req.params.id);
    if (!order) return res.sendStatus(404);
    if (!authorizeQuote(req, res, order)) return;
    try {
      const buffer = await createOrderPdf(order);
      res.type('application/pdf').attachment(`Easy_Buy_${safeFilename(order.bill?.id || order.quote.id)}.pdf`).send(buffer);
    } catch (error) { console.error('Order PDF generation failed:', error); res.status(500).json({ error: 'Could not generate the order PDF.' }); }
  });

  app.post('/api/quotes/:id/send-pdf', ctx.need('ceo', 'manager', 'employee'), async (req, res) => {
    const db = ctx.getDb(), order = getOrder(db, req.params.id);
    if (!order) return res.sendStatus(404);
    if (!authorizeQuote(req, res, order)) return;
    const to = String(order.quote.email || order.customer?.email || '').trim();
    if (!to) return res.status(400).json({ error: 'Add an email address to this customer before sending the PDF.' });
    let attachment;
    try { attachment = await createOrderPdf(order); }
    catch (error) { console.error('Order PDF generation failed:', error); return res.status(500).json({ error: 'Could not generate the order PDF.' }); }

    const at = new Date().toISOString(), entry = {
      id: ctx.uid(), quoteId: order.quote.id, invoiceId: order.bill?.id || '', customer: order.quote.customer,
      to, subject: `Easy Buy ${order.bill ? 'invoice' : 'order summary'} ${order.bill?.id || order.quote.id}`,
      fileName: `Easy_Buy_${safeFilename(order.bill?.id || order.quote.id)}.pdf`, status: 'Sending',
      sentBy: req.user.name, role: req.user.role, at
    };
    emailLog(db).push(entry); ctx.save();
    try {
      const result = await sendMail({
        from: env.MAIL_FROM,
        to,
        subject: entry.subject,
        text: `Hello ${order.quote.customer},\n\nAttached is your Easy Buy ${order.bill ? 'invoice' : 'order summary'} with purchased products and the latest delivery tracking history.\n\nThank you,\nEasy Buy`,
        html: `<p>Hello ${String(order.quote.customer || 'Customer').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))},</p><p>Attached is your Easy Buy ${order.bill ? 'invoice' : 'order summary'} with purchased products and the latest delivery tracking history.</p><p>Thank you,<br>Easy Buy</p>`,
        attachments: [{ filename: entry.fileName, content: attachment, contentType: 'application/pdf' }]
      });
      const accepted = (result?.accepted || []).map(String), rejected = (result?.rejected || []).map(String);
      if (!accepted.some(address => address.toLowerCase() === to.toLowerCase())) {
        const error = new Error(rejected.some(address => address.toLowerCase() === to.toLowerCase())
          ? `The email server rejected ${to}. Check the recipient address and the server response.`
          : 'The email server did not confirm that it accepted the customer address. Check the PDF email log and SMTP settings.');
        error.code = 'MAIL_RECIPIENT_NOT_ACCEPTED'; error.accepted = accepted; error.rejected = rejected;
        error.response = result?.response; error.messageId = result?.messageId; throw error;
      }
      entry.status = 'Accepted by mail server'; entry.accepted = accepted; entry.rejected = rejected;
      entry.messageId = String(result.messageId || '').slice(0, 250);
      entry.serverResponse = String(result.response || '').slice(0, 300);
      entry.completedAt = new Date().toISOString(); ctx.save();
      return res.json({ ok: true, message: `The recipient mail server accepted the PDF for ${to}. This confirms server acceptance, not inbox delivery.`, log: entry });
    } catch (error) {
      entry.status = 'Failed'; entry.accepted = error.accepted || []; entry.rejected = error.rejected || [];
      entry.messageId = String(error.messageId || '').slice(0, 250);
      entry.serverResponse = String(error.response || '').slice(0, 300);
      entry.completedAt = new Date().toISOString();
      entry.error = error.code === 'MAIL_NOT_CONFIGURED' ? error.message : String(error.message || 'Email delivery failed').slice(0, 300);
      ctx.save();
      const status = error.code === 'MAIL_NOT_CONFIGURED' ? 503 : 502;
      return res.status(status).json({ error: entry.error, logId: entry.id });
    }
  });

  app.get('/api/email-log', ctx.need('ceo', 'manager', 'employee'), (req, res) => {
    const db = ctx.getDb(), log = emailLog(db);
    const visible = req.user.role === 'employee'
      ? log.filter(entry => (db.quotes || []).some(quote => quote.id === entry.quoteId && quote.createdById === req.user.id))
      : log;
    res.json(visible.slice().reverse());
  });

  app.post('/api/email-settings/test', ctx.need('ceo', 'manager'), async (req, res) => {
    try {
      await verifyMail();
      return res.json({ ok: true, message: 'SMTP connection and authentication succeeded. Send a test PDF to confirm recipient delivery.' });
    } catch (error) {
      const configured = error.code === 'MAIL_NOT_CONFIGURED';
      return res.status(configured ? 503 : 502).json({
        error: configured ? error.message : `SMTP verification failed. Check the host, port, TLS mode, username, and app password. ${String(error.message || '').slice(0, 240)}`
      });
    }
  });
};

// Easy Buy: Node.js + Express (CommonJS), JSON file storage, same stack as ShopLedger
const express = require('express'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { sendReportPdf, money } = require('./features/pdf-template');
const CFG = require('./config');
const { addDemoData } = require('./demo-data');
const registerDemoAccess = require('./features/demo-access');
const createReadOnlyGate = require('./features/read-only-gate');
const FILE = path.join(__dirname, 'data', 'db.json');
const READ_ONLY_DEMO = process.env.READ_ONLY_DEMO === 'true';
const hash = p => crypto.createHash('sha256').update(p).digest('hex');
const uid = () => crypto.randomUUID().slice(0, 8);
const r2 = n => Math.round(n * 100) / 100;
const today = () => new Date().toISOString().slice(0, 10);
let db;

function seed() {
  const roles = ['ceo', 'manager', 'employee', 'driver'];
  const seedPasswords = READ_ONLY_DEMO
    ? Object.fromEntries(roles.map(role => [role, crypto.randomBytes(32).toString('hex')]))
    : { ceo: process.env.SEED_CEO_PASSWORD, manager: process.env.SEED_MANAGER_PASSWORD,
      employee: process.env.SEED_EMPLOYEE_PASSWORD, driver: process.env.SEED_DRIVER_PASSWORD };
  const missing = Object.entries(seedPasswords).filter(([, value]) => !value).map(([role]) => `SEED_${role.toUpperCase()}_PASSWORD`);
  if (missing.length) throw new Error(`Set initial account passwords before first startup: ${missing.join(', ')}`);
  const u = (username, role, name) => ({ id: uid(), username, pass: hash(seedPasswords[username]), role, name });
  const users = [u('ceo', 'ceo', 'Asha CEO'), u('manager', 'manager', 'Ravi Manager'),
    u('employee', 'employee', 'Meena Employee'), u('driver', 'driver', 'Sam Driver')];
  const initial = {
    users,
    employees: users.map(x => ({ id: uid(), userId: x.id, name: x.name, role: x.role, dept: x.role === 'driver' ? 'Logistics' : 'Operations', phone: '', salary: 0, joined: today() })),
    products: [
      { id: uid(), sku: 'CH-100', name: 'Office Chair', description: 'Ergonomic chair', price: 4500, stock: 40, reorder: 10, sold: 0 },
      { id: uid(), sku: 'DK-200', name: 'Standing Desk', description: 'Height adjustable', price: 12000, stock: 15, reorder: 5, sold: 0 },
      { id: 'demo-product', sku: 'DEMO-MOU-01', name: 'Demo USB Mouse', description: 'Fictional sample item', price: 1500, stock: 9, reorder: 2, sold: 1, reserved: 0, hsn: '847160', gstRate: 18, demo: true }],
    customers: [{ id: 'demo-customer', name: 'Demo Credit Customer', phone: 'DEMO-CUST-OLD', email: 'credit@example.com', address: 'Fictional demo location, Bengaluru', creditLimit: 10000, balance: 1770, demo: true }],
    quotes: [{ id: 'DEMO-Q-001', customer: 'Demo Credit Customer', phone: 'DEMO-CUST-OLD', email: 'credit@example.com', address: 'Fictional demo location, Bengaluru', notes: 'Sample unpaid customer credit sale', customerId: 'demo-customer',
      items: [{ sku: 'DEMO-MOU-01', name: 'Demo USB Mouse', qty: 1, price: 1500, amount: 1500, gstRate: 18, components: [{ sku: 'DEMO-MOU-01', qty: 1 }] }], subtotal: 1500, discount: 0, coupon: '', shipping: 0, taxable: 1500, cgst: 135, sgst: 135, gst: 270, total: 1770,
      status: 'With Delivery', payMethod: 'Khata', paidOn: today(), created: today(), createdBy: 'Demo data', createdById: users[2].id, history: [{ status: 'With Delivery', by: 'Demo data', at: new Date().toISOString() }], reserved: false, deliveryId: 'DEMO-D-001', confirmCode: '4837', demo: true },
      { id: 'DEMO-Q-002', customer: 'Demo Credit Customer', phone: 'DEMO-CUST-OLD', email: 'credit@example.com', address: 'Fictional demo location, Bengaluru', notes: 'Sample quote awaiting approval', customerId: 'demo-customer',
        items: [{ sku: 'DEMO-MOU-01', name: 'Demo USB Mouse', qty: 1, price: 1500, amount: 1500, gstRate: 18, components: [{ sku: 'DEMO-MOU-01', qty: 1 }] }], subtotal: 1500, discount: 0, coupon: '', shipping: 0, taxable: 1500, cgst: 135, sgst: 135, gst: 270, total: 1770,
        status: 'Pending Approval', payMethod: '', paidOn: '', created: today(), createdBy: users[2].name, createdById: users[2].id, history: [{ status: 'Pending Approval', by: users[2].name, at: new Date().toISOString() }], reserved: false, deliveryId: '', confirmCode: '', demo: true }],
    deliveries: [{ id: 'DEMO-D-001', customer: 'Demo Credit Customer', address: 'Fictional demo location, Bengaluru', driverId: users[3].id, items: [{ sku: 'DEMO-MOU-01', name: 'Demo USB Mouse', qty: 1, price: 1500, amount: 1500, gstRate: 18, components: [{ sku: 'DEMO-MOU-01', qty: 1 }] }], status: 'Packed', location: 'Warehouse', created: today(), quoteId: 'DEMO-Q-001', confirmCode: '4837', track: [{ status: 'Packed', location: 'Warehouse', at: new Date().toISOString() }], demo: true }],
    bills: [{ id: 'DEMO-INV-001', deliveryId: 'DEMO-D-001', quoteId: 'DEMO-Q-001', customer: 'Demo Credit Customer', date: today(), items: [{ sku: 'DEMO-MOU-01', name: 'Demo USB Mouse', qty: 1, price: 1500, amount: 1500, gstRate: 18, components: [{ sku: 'DEMO-MOU-01', qty: 1 }] }], subtotal: 1500, discount: 0, coupon: '', shipping: 0, taxable: 1500, cgst: 135, sgst: 135, gst: 270, total: 1770, payMethod: 'Khata', demo: true }],
    ledger: [{ id: 'demo-ledger', customerId: 'demo-customer', type: 'charge', ref: 'DEMO-INV-001', amount: 1770, date: today(), demo: true }],
    leaves: [{ id: 'demo-leave', userId: users[2].id, name: users[2].name, from: today(), to: today(), reason: 'Demo sample leave request', status: 'Pending', demo: true }],
    expenses: [{ id: 'demo-expense', date: today(), category: 'Demo', title: 'Demo office supplies', amount: 1250, by: 'Demo data', demo: true }]
  };
  initial.employees.forEach((employee, index) => {
    employee.phone = `99900003${String(index + 1).padStart(2, '0')}`;
    employee.salary = [90000, 65000, 42000, 38000][index] || 35000;
  });
  addDemoData(initial, { today, id: uid });
  return initial;
}
const save = () => { fs.writeFileSync(FILE + '.tmp', JSON.stringify(db, null, 1)); fs.renameSync(FILE + '.tmp', FILE); };
fs.mkdirSync(path.dirname(FILE), { recursive: true });
if (fs.existsSync(FILE)) db = JSON.parse(fs.readFileSync(FILE)); else { db = seed(); save(); }

db.quotes = db.quotes || [];
db.audit = db.audit || [];
db.emailLog = db.emailLog || [];
const app = express(), sessions = new Map();
const enforceReadOnly = createReadOnlyGate(READ_ONLY_DEMO);
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
registerDemoAccess(app, { db, sessions, readOnlyDemo: READ_ONLY_DEMO, token: () => crypto.randomBytes(24).toString('hex') });
app.post('/api/login', (q, s) => {
  if (READ_ONLY_DEMO) return s.status(403).json({ error: 'Use the password-free read-only demo access.' });
  const x = db.users.find(v => v.username === q.body.username && v.pass === hash(q.body.password || ''));
  if (!x) return s.status(401).json({ error: 'Wrong username or password' });
  const t = crypto.randomBytes(24).toString('hex'); sessions.set(t, x.id);
  s.json({ token: t, user: { id: x.id, name: x.name, role: x.role } });
});
app.use('/api', (q, s, n) => {
  const x = db.users.find(v => v.id === sessions.get(q.headers.authorization));
  if (!x) return s.status(401).json({ error: 'Login required' });
  q.user = x; enforceReadOnly(q, s, n);
});
app.use('/api', (q, s, n) => { // audit trail: every successful change is logged (no request bodies, so no passwords)
  if (q.method === 'POST') s.on('finish', () => { if (s.statusCode < 400) { db.audit.push({ at: new Date().toISOString(), by: q.user.name, role: q.user.role, action: q.path }); if (db.audit.length > 2000) db.audit.shift(); save(); } });
  n();
});
const need = (...roles) => (q, s, n) => roles.includes(q.user.role) ? n() : s.status(403).json({ error: 'Not allowed for your role' });
const MGMT = ['ceo', 'manager'];
const empOf = u => db.employees.find(e => e.userId === u.id);

// Products: details for all roles, "sold" only for CEO
const componentNeeds = components => {
  const needs = new Map(); for (const c of components || []) needs.set(c.sku, (needs.get(c.sku) || 0) + c.qty);
  return [...needs].map(([sku, qty]) => ({ sku, qty }));
};
const kitCount = (p, reservedOnly = false) => {
  if (!p.components?.length) return reservedOnly ? p.reserved : p.stock;
  return Math.min(...componentNeeds(p.components).map(c => { const part = db.products.find(x => x.sku === c.sku); return part ? Math.floor((reservedOnly ? part.reserved : part.stock) / c.qty) : 0; }));
};
const sellable = p => p.components?.length
  ? Math.min(...componentNeeds(p.components).map(c => { const part = db.products.find(x => x.sku === c.sku); return part ? Math.floor((part.stock - part.reserved) / c.qty) : 0; }))
  : p.stock - p.reserved;
const view = (p, role) => { const c = { ...p, stock: p.components?.length ? kitCount(p) : p.stock, sellable: sellable(p), isTemplate: !!p.components?.length }; if (role !== 'ceo') delete c.sold; return c; };
app.get('/api/products', (q, s) => s.json(db.products.map(p => view(p, q.user.role))));
app.post('/api/products', need(...MGMT), (q, s) => {
  const b = q.body; if (!b.name || !b.sku) return s.status(400).json({ error: 'Name and SKU required' });
  if (db.products.some(p => p.sku === b.sku)) return s.status(400).json({ error: 'SKU exists' });
  const components = [];
  for (const part of String(b.components || '').split(',').map(x => x.trim()).filter(Boolean)) {
    const [sku, n] = part.split(':'), component = db.products.find(x => x.sku === sku.trim()), qty = +n;
    if (!component || component.components?.length || !(qty > 0)) return s.status(400).json({ error: `Invalid component "${part}" (use a standalone product SKU:qty)` });
    components.push({ sku: component.sku, qty });
  }
  const recipe = componentNeeds(components);
  db.products.push({ id: uid(), sku: b.sku, name: b.name, description: b.description || '', price: +b.price || 0, stock: recipe.length ? 0 : (+b.stock || 0), reorder: +b.reorder || 0, sold: 0, reserved: 0, components: recipe, hsn: b.hsn || '', gstRate: b.gstRate === '' || b.gstRate == null ? CFG.defaultGstRate : +b.gstRate });
  save(); s.json({ ok: 1 });
});
app.post('/api/products/:id/produce', need(...MGMT), (q, s) => { // add manufactured units (or negative to correct)
  const p = db.products.find(x => x.id === q.params.id); if (!p) return s.sendStatus(404);
  if (p.components?.length) return s.status(400).json({ error: 'Template stock comes from its component products' });
  if (p.stock + (+q.body.qty || 0) < p.reserved) return s.status(400).json({ error: 'Stock cannot go below the reserved units (' + p.reserved + ')' });
  p.stock += +q.body.qty || 0; save(); s.json({ ok: 1 });
});
app.get('/api/popular', need('ceo'), (q, s) => s.json([...db.products].sort((a, b) => b.sold - a.sold).map(p => ({ name: p.name, sku: p.sku, sold: p.sold, revenue: r2(p.sold * p.price) }))));

// Employees and leave
app.get('/api/employees', need(...MGMT), (q, s) => s.json(db.employees));
app.post('/api/employees', need(...MGMT), (q, s) => {
  const b = q.body; if (!b.name || !b.username || !b.password) return s.status(400).json({ error: 'Name, username, password required' });
  if (db.users.some(x => x.username === b.username)) return s.status(400).json({ error: 'Username taken' });
  const role = ['manager', 'employee', 'driver'].includes(b.role) ? b.role : 'employee';
  if (role === 'manager' && q.user.role !== 'ceo') return s.status(403).json({ error: 'Only CEO can add managers' });
  const user = { id: uid(), username: b.username, pass: hash(b.password), role, name: b.name };
  db.users.push(user);
  db.employees.push({ id: uid(), userId: user.id, name: b.name, role, dept: b.dept || '', phone: b.phone || '', salary: +b.salary || 0, joined: today() });
  save(); s.json({ ok: 1 });
});
app.get('/api/drivers', need(...MGMT), (q, s) => s.json(db.users.filter(x => x.role === 'driver').map(x => ({ id: x.id, name: x.name }))));
app.get('/api/leaves', (q, s) => s.json(MGMT.includes(q.user.role) ? db.leaves : db.leaves.filter(l => l.userId === q.user.id)));
app.post('/api/leaves', (q, s) => {
  const b = q.body; if (!b.from || !b.to || b.to < b.from) return s.status(400).json({ error: 'Valid dates required' });
  db.leaves.push({ id: uid(), userId: q.user.id, name: q.user.name, from: b.from, to: b.to, reason: b.reason || '', status: 'Pending' });
  save(); s.json({ ok: 1 });
});
app.post('/api/leaves/:id/:act', need(...MGMT), (q, s) => {
  const l = db.leaves.find(x => x.id === q.params.id); if (!l || !['Approved', 'Rejected'].includes(q.params.act)) return s.sendStatus(400);
  l.status = q.params.act; save(); s.json({ ok: 1 });
});

// Deliveries (with location tracking) and billing
const STATUS = ['Packed', 'Dispatched', 'In Transit', 'Out for Delivery', 'Delivered'];
app.get('/api/deliveries', need('ceo', 'manager', 'driver'), (q, s) =>
  s.json(q.user.role === 'driver' ? db.deliveries.filter(d => d.driverId === q.user.id).map(({ confirmCode, ...d }) => d) : db.deliveries));
app.post('/api/deliveries', need(...MGMT), (q, s) => {
  const b = q.body, parsed = parseItems(b.items), items = parsed.lines;
  if (parsed.error) return s.status(400).json({ error: parsed.error });
  if (!items.length || !b.customer || !b.address) return s.status(400).json({ error: 'Customer, address and items required' });
  consumeInventory(items);
  const c = calc(items, b.shipping);
  const d = { id: uid(), customer: b.customer, address: b.address, driverId: b.driverId || '', items, status: 'Packed', location: 'Warehouse', created: today(),
    track: [{ status: 'Packed', location: 'Warehouse', at: new Date().toISOString() }] };
  db.deliveries.push(d);
  db.bills.push({ id: 'INV-' + String(db.bills.length + 1).padStart(4, '0'), deliveryId: d.id, customer: d.customer, date: today(), items, ...c });
  save(); s.json({ ok: 1 });
});
app.post('/api/deliveries/:id/location', need('ceo', 'manager', 'driver'), (q, s) => {
  const d = db.deliveries.find(x => x.id === q.params.id); if (!d) return s.sendStatus(404);
  if (q.user.role === 'driver' && d.driverId !== q.user.id) return s.status(403).json({ error: 'Not your delivery' });
  if (!STATUS.includes(q.body.status) || !q.body.location) return s.status(400).json({ error: 'Status and location required' });
  if (q.body.status === 'Delivered' && d.confirmCode && String(q.body.code || '').trim() !== d.confirmCode) return s.status(400).json({ error: 'Customer confirmation code is wrong or missing' });
  if (q.body.status === 'Delivered' && d.quoteId) { const qt = db.quotes.find(x => x.id === d.quoteId); if (qt) { qt.status = 'Completed'; qt.completed = today(); qt.history.push({ status: 'Completed', by: 'Customer confirmed', at: new Date().toISOString() }); } }
  d.status = q.body.status; d.location = q.body.location;
  d.track.push({ status: d.status, location: d.location, at: new Date().toISOString() }); save(); s.json({ ok: 1 });
});
app.get('/api/bills', need(...MGMT), (q, s) => s.json(db.bills));

// ShopLedger-style features: GST (CGST/SGST by product rate), coupons, stock reservation, khata credit, cancellation
const calc = (lines, shipping, code) => {
  const subtotal = r2(lines.reduce((a, l) => a + l.amount, 0)), cp = CFG.coupons[String(code || '').toUpperCase()];
  let discount = 0; if (cp && subtotal >= (cp.min || 0)) discount = r2(cp.type === 'percent' ? subtotal * cp.value / 100 : Math.min(cp.value, subtotal));
  const f = subtotal ? (subtotal - discount) / subtotal : 1; shipping = r2(+shipping || 0);
  const tax = r2(lines.reduce((a, l) => a + l.amount * f * l.gstRate / 100, 0) + shipping * CFG.shippingGstRate / 100), cgst = r2(tax / 2), sgst = r2(tax - cgst);
  return { subtotal, discount, coupon: discount ? String(code).toUpperCase() : '', shipping, taxable: r2(subtotal - discount + shipping), cgst, sgst, gst: r2(cgst + sgst), total: r2(subtotal - discount + shipping + tax) };
};
const TAXF = ['subtotal', 'discount', 'coupon', 'shipping', 'taxable', 'cgst', 'sgst', 'gst', 'total'], taxOf = o => Object.fromEntries(TAXF.map(k => [k, o[k]]));
const prod = sku => db.products.find(p => p.sku === sku);
const upsertCustomer = b => { const ph = String(b.phone).trim(); let c = db.customers.find(x => x.phone === ph);
  if (!c) { c = { id: uid(), name: b.customer, phone: ph, email: b.email || '', address: b.address, creditLimit: CFG.defaultCreditLimit, balance: 0 }; db.customers.push(c); } return c; };
const release = x => { if (x.reserved) { adjustReserved(x.items, -1); x.reserved = false; } };
const ledger = (c, type, ref, amount) => db.ledger.push({ id: uid(), customerId: c.id, type, ref, amount, date: today() });
// one-time upgrade of older data files
db.customers ||= []; db.ledger ||= []; db.audit ||= [];
db.products.forEach(p => { p.reserved ??= 0; p.gstRate ??= CFG.defaultGstRate; p.hsn ??= ''; });
db.quotes.forEach(x => { x.items.forEach(i => i.gstRate ??= CFG.defaultGstRate); x.discount ??= 0; x.coupon ??= ''; x.taxable ??= r2(x.subtotal + x.shipping); x.cgst ??= r2(x.gst / 2); x.sgst ??= r2(x.gst - x.cgst);
  x.customerId ||= upsertCustomer(x).id;
  if (['Approved', 'Paid'].includes(x.status) && x.reserved === undefined) { x.reserved = true; x.items.forEach(i => { const p = prod(i.sku); if (p) p.reserved += i.qty; }); } });
save();

const parseItems = text => { const lines = [];
  for (const part of String(text || '').split(',').map(x => x.trim()).filter(Boolean)) {
    const [sku, n] = part.split(':'), p = prod(sku.trim()), qty = +n;
    if (!p || !(qty > 0)) return { error: 'Bad item: ' + part + ' (use SKU:qty)' };
    lines.push({ sku: p.sku, name: p.name, qty, price: p.price, amount: r2(p.price * qty), gstRate: p.gstRate,
      components: p.components?.length ? p.components.map(c => ({ ...c })) : [{ sku: p.sku, qty: 1 }] }); }
  const err = inventoryError(lines, true); if (err) return { error: err };
  return { lines }; };
const requirements = items => {
  const needs = new Map();
  for (const item of items) for (const c of item.components || [{ sku: item.sku, qty: 1 }])
    needs.set(c.sku, (needs.get(c.sku) || 0) + item.qty * c.qty);
  return needs;
};
const inventoryError = (items, accountForReserved) => {
  for (const [sku, qty] of requirements(items)) {
    const p = prod(sku), available = p ? p.stock - (accountForReserved ? p.reserved : 0) : 0;
    if (!p || available < qty) return `Only ${Math.max(0, available)} of ${sku} available${accountForReserved ? ' (rest is reserved)' : ''}`;
  }
  return '';
};
const adjustReserved = (items, direction) => { for (const [sku, qty] of requirements(items)) { const p = prod(sku); if (p) p.reserved = Math.max(0, p.reserved + direction * qty); } };
const consumeInventory = items => {
  for (const [sku, qty] of requirements(items)) { const p = prod(sku); p.stock -= qty; }
  for (const item of items) { const p = prod(item.sku); if (p) p.sold = (p.sold || 0) + item.qty; }
};
app.get('/api/quotes', need('ceo', 'manager', 'employee'), (q, s) => s.json(q.user.role === 'employee' ? db.quotes.filter(x => x.createdById === q.user.id) : db.quotes));
app.post('/api/quotes', need('ceo', 'manager', 'employee'), (q, s) => {
  const b = q.body, r = parseItems(b.items); if (r.error) return s.status(400).json({ error: r.error });
  if (!r.lines.length || !b.customer || !b.phone || !b.address) return s.status(400).json({ error: 'Customer name, phone, address and items required' });
  const c = calc(r.lines, b.shipping, b.coupon); if (b.coupon && !c.discount) return s.status(400).json({ error: 'Coupon is invalid or the order is below its minimum' });
  db.quotes.push({ id: 'Q-' + String(db.quotes.length + 1).padStart(4, '0'), customer: b.customer, phone: b.phone, email: b.email || '', address: b.address, notes: b.notes || '', customerId: upsertCustomer(b).id,
    items: r.lines, ...c, status: 'Pending Approval', createdBy: q.user.name, createdById: q.user.id, created: today(), history: [{ status: 'Pending Approval', by: q.user.name, at: new Date().toISOString() }] });
  save(); s.json({ ok: 1 });
});
const step = (from, to, extra) => (q, s) => {
  const x = db.quotes.find(v => v.id === q.params.id); if (!x) return s.sendStatus(404);
  if (![].concat(from).includes(x.status)) return s.status(400).json({ error: `Quote is "${x.status}", cannot do this now` });
  const err = extra && extra(x, q.body); if (err) return s.status(400).json({ error: err });
  x.status = to; x.history.push({ status: to, by: q.user.name, at: new Date().toISOString() }); save(); s.json({ ok: 1 });
};
app.post('/api/quotes/:id/approve', need(...MGMT), step('Pending Approval', 'Approved', x => { // approving reserves the stock
  const err = inventoryError(x.items, true); if (err) return err;
  adjustReserved(x.items, 1); x.reserved = true; }));
app.post('/api/quotes/:id/reject', need(...MGMT), step('Pending Approval', 'Rejected'));
app.post('/api/quotes/:id/pay', need(...MGMT), step('Approved', 'Paid', (x, b) => {
  const m = b.method || 'Cash';
  if (m === 'Khata') { const c = db.customers.find(v => v.id === x.customerId); if (!c) return 'Customer not found';
    if (c.balance + x.total > c.creditLimit) return `Credit limit exceeded (limit ₹${c.creditLimit}, already owes ₹${c.balance})`;
    c.balance = r2(c.balance + x.total); ledger(c, 'charge', x.id, x.total); }
  x.payMethod = m; x.paidOn = today(); }));
app.post('/api/quotes/:id/cancel', need(...MGMT), step(['Pending Approval', 'Approved', 'Paid'], 'Cancelled', x => { // returns reserved stock, reverses khata
  release(x);
  if (x.status === 'Paid') { const c = db.customers.find(v => v.id === x.customerId);
    if (x.payMethod === 'Khata' && c) { c.balance = r2(c.balance - x.total); ledger(c, 'reversal', x.id, -x.total); } else x.refundDue = true; } }));
app.post('/api/quotes/:id/dispatch', need(...MGMT), step('Paid', 'With Delivery', (x, b) => {
  const err = inventoryError(x.items, false); if (err) return err;
  if (!db.users.some(u => u.id === b.driverId && u.role === 'driver')) return 'Choose a driver';
  consumeInventory(x.items); if (x.reserved) adjustReserved(x.items, -1); x.reserved = false;
  const did = uid(), code = String(Math.floor(1000 + Math.random() * 9000));
  db.deliveries.push({ id: did, customer: x.customer, address: x.address, driverId: b.driverId, items: x.items, status: 'Packed', location: 'Warehouse', created: today(), quoteId: x.id, confirmCode: code,
    track: [{ status: 'Packed', location: 'Warehouse', at: new Date().toISOString() }] });
  db.bills.push({ id: 'INV-' + String(db.bills.length + 1).padStart(4, '0'), deliveryId: did, quoteId: x.id, customer: x.customer, date: today(), items: x.items, ...taxOf(x), payMethod: x.payMethod });
  x.deliveryId = did; x.confirmCode = code; }));

// Customers and khata (credit ledger)
app.get('/api/customers', need(...MGMT), (q, s) => s.json(db.customers));
app.post('/api/customers', need(...MGMT), (q, s) => {
  const b = q.body, phone = String(b.phone || '').trim();
  if (!b.name?.trim() || !phone) return s.status(400).json({ error: 'Customer name and phone are required' });
  if (db.customers.some(x => x.phone === phone)) return s.status(400).json({ error: 'A customer with this phone number already exists' });
  const creditLimit = b.creditLimit === '' || b.creditLimit == null ? CFG.defaultCreditLimit : +b.creditLimit;
  if (!(creditLimit >= 0)) return s.status(400).json({ error: 'Enter a valid credit limit' });
  db.customers.push({ id: uid(), name: b.name.trim(), phone, email: b.email || '', address: b.address || '', creditLimit, balance: 0 });
  save(); s.json({ ok: 1 });
});
app.get('/api/customers/:id/ledger', need(...MGMT), (q, s) => s.json(db.ledger.filter(l => l.customerId === q.params.id)));
app.post('/api/customers/:id/settle', need(...MGMT), (q, s) => {
  const c = db.customers.find(x => x.id === q.params.id), a = r2(+q.body.amount); if (!c) return s.sendStatus(404);
  if (!(a > 0) || a > c.balance) return s.status(400).json({ error: `Amount must be between 0 and ₹${c.balance}` });
  c.balance = r2(c.balance - a); ledger(c, 'settlement', q.body.method || 'Cash', a); save(); s.json({ ok: 1 });
});
app.post('/api/customers/:id/limit', need(...MGMT), (q, s) => {
  const c = db.customers.find(x => x.id === q.params.id), l = +q.body.limit; if (!c || !(l >= 0)) return s.status(400).json({ error: 'Valid limit required' });
  c.creditLimit = l; save(); s.json({ ok: 1 });
});
app.get('/api/audit', need('ceo'), (q, s) => s.json(db.audit.slice(-200).reverse()));

// Expenses
app.get('/api/expenses', need(...MGMT), (q, s) => s.json(db.expenses));
app.post('/api/expenses', need(...MGMT), (q, s) => {
  const b = q.body; if (!b.title || !(+b.amount > 0)) return s.status(400).json({ error: 'Title and amount required' });
  db.expenses.push({ id: uid(), date: b.date || today(), category: b.category || 'General', title: b.title, amount: r2(+b.amount), by: q.user.name });
  save(); s.json({ ok: 1 });
});

// Dashboard summary (fields depend on role)
function summary(user) {
  const sum = a => r2(a.reduce((x, y) => x + y, 0)), role = user.role;
  const o = { products: db.products.length, lowStock: db.products.filter(p => sellable(p) <= p.reorder).length, stockUnits: db.products.reduce((a, p) => a + (p.components?.length ? 0 : p.stock), 0) };
  if (role === 'driver') { o.myDeliveries = db.deliveries.filter(d => d.driverId === user.id && d.status !== 'Delivered').length; return o; }
  if (role === 'employee') { o.myPendingLeaves = db.leaves.filter(l => l.userId === user.id && l.status === 'Pending' && l.to >= today()).length; return o; }
  o.employees = db.employees.length; o.pendingQuotes = db.quotes.filter(x => x.status === 'Pending Approval').length; o.khataOutstanding = sum(db.customers.map(c => c.balance)); o.pendingLeaves = db.leaves.filter(l => l.status === 'Pending' && l.to >= today()).length;
  o.deliveries = STATUS.reduce((a, k) => (a[k] = db.deliveries.filter(d => d.status === k).length, a), {});
  o.revenue = sum(db.bills.map(b => b.total)); o.expenses = sum(db.expenses.map(e => e.amount));
  if (role === 'ceo') { o.profit = r2(o.revenue - o.expenses); o.unitsSold = db.products.reduce((a, p) => a + p.sold, 0); }
  return o;
}
app.get('/api/dashboard', (q, s) => s.json(summary(q.user)));

// PDF reports (browser sends the token, so downloads use fetch + blob)
function pdf(res, title, cols, rows) {
  const currencyKeys = new Set(['subtotal', 'discount', 'shipping', 'taxable', 'cgst', 'sgst', 'gst', 'total', 'creditLimit', 'balance', 'amount', 'price', 'revenue', 'owes']);
  return sendReportPdf(res, {
    title, subtitle: 'Business reports · Easy Buy', filename: `${title.replace(/\W+/g, '_')}.pdf`,
    columns: cols.map(([key, label]) => ({ key, label, currency: currencyKeys.has(key) })), rows,
    metadata: [{ label: 'Generated', value: new Date().toLocaleString('en-IN') }, { label: 'Records', value: rows.length.toLocaleString('en-IN') }]
  }).catch(error => { console.error('Report PDF failed:', error); if (!res.headersSent) res.status(500).json({ error: 'Could not generate this PDF report.' }); });
}
require('./features')(app, { getDb: () => db, need, MGMT, save, uid, r2, today, pdf, sellable, CFG, file: FILE });
const REPORTS = {
  billing: ['Billing Report', ['id', 'Invoice'], ['date', 'Date'], ['customer', 'Customer'], ['subtotal', 'Items'], ['shipping', 'Shipping'], ['gst', 'GST'], ['total', 'Total'], () => db.bills],
  gst: ['GST Reconciliation', ['id', 'Invoice'], ['date', 'Date'], ['customer', 'Customer'], ['taxable', 'Taxable value'], ['cgst', 'CGST'], ['sgst', 'SGST'], ['total', 'Total'], () => {
    const rows = db.bills.map(b => { const cg = b.cgst ?? r2(b.gst / 2); return { ...b, taxable: b.taxable ?? r2(b.subtotal + b.shipping), cgst: cg, sgst: b.sgst ?? r2(b.gst - cg) }; });
    const t = k => r2(rows.reduce((a, r) => a + r[k], 0)); rows.push({ id: 'TOTAL', taxable: t('taxable'), cgst: t('cgst'), sgst: t('sgst'), total: t('total') }); return rows; }],
  khata: ['Khata (Customer Credit) Report', ['name', 'Customer'], ['phone', 'Phone'], ['creditLimit', 'Credit limit'], ['balance', 'Owes'], () => db.customers],
  inventory: ['Inventory Report', ['sku', 'SKU'], ['name', 'Product'], ['price', 'Price'], ['stock', 'In stock'], ['reorder', 'Reorder at'], () => db.products],
  employees: ['Employee Report', ['name', 'Name'], ['role', 'Role'], ['dept', 'Dept'], ['phone', 'Phone'], ['joined', 'Joined'], () => db.employees],
  leaves: ['Leave Report', ['name', 'Employee'], ['from', 'From'], ['to', 'To'], ['reason', 'Reason'], ['status', 'Status'], () => db.leaves],
  expenses: ['Expense Report', ['date', 'Date'], ['category', 'Category'], ['title', 'Title'], ['amount', 'Amount'], ['by', 'Added by'], () => db.expenses],
  deliveries: ['Delivery Report', ['id', 'ID'], ['customer', 'Customer'], ['status', 'Status'], ['location', 'Location'], ['created', 'Created'], () => db.deliveries]
};
app.get('/api/report/:type', need(...MGMT), (q, s) => {
  if (q.params.type === 'dashboard') {
    const o = summary(q.user), rows = [];
    const labels = { products: 'Products', lowStock: 'Low stock items', stockUnits: 'Units in stock', employees: 'Employees', pendingQuotes: 'Quotes awaiting approval', khataOutstanding: 'Customer credit unpaid', pendingLeaves: 'Pending leave requests', revenue: 'Billed revenue', expenses: 'Expenses', profit: 'Revenue minus expenses', unitsSold: 'Units sold', myDeliveries: 'My active deliveries', myPendingLeaves: 'My pending leave requests' };
    const cashKeys = new Set(['khataOutstanding', 'revenue', 'expenses', 'profit']);
    Object.entries(o).forEach(([key, value]) => typeof value === 'object' ? Object.entries(value).forEach(([stage, count]) => rows.push({ k: `Deliveries · ${stage}`, v: Number(count).toLocaleString('en-IN') })) : rows.push({ k: labels[key] || key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase()), v: cashKeys.has(key) ? money(value) : typeof value === 'number' ? value.toLocaleString('en-IN') : value }));
    return pdf(s, 'Dashboard Report', [['k', 'Metric'], ['v', 'Value']], rows);
  }
  if (q.params.type === 'sales') {
    if (q.user.role !== 'ceo') return s.status(403).json({ error: 'CEO only' });
    return pdf(s, 'Sales and Popularity Report', [['name', 'Product'], ['sku', 'SKU'], ['sold', 'Units sold'], ['revenue', 'Revenue']],
      [...db.products].sort((a, b) => b.sold - a.sold).map(p => ({ ...p, revenue: r2(p.sold * p.price) })));
  }
  const R = REPORTS[q.params.type]; if (!R) return s.sendStatus(404);
  pdf(s, R[0], R.slice(1, -1), R[R.length - 1]());
});

app.listen(process.env.PORT || 3000, () => console.log('Easy Buy running on http://localhost:' + (process.env.PORT || 3000)));

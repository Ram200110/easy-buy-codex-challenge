const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { addDemoData } = require('../demo-data');

const file = path.join(__dirname, '..', 'data', 'db.json');
if (!fs.existsSync(file)) throw new Error('Start the app once first so data/db.json exists.');

const db = JSON.parse(fs.readFileSync(file, 'utf8'));
if (db.demoSampleDataVersion >= 5) {
  console.log('Demo records are already loaded.');
  process.exit(0);
}

const today = new Date().toISOString().slice(0, 10);
if (db.demoSampleDataVersion >= 1) {
  const backup = file.replace(/\.json$/, `.before-demo-${Date.now()}.json`);
  fs.copyFileSync(file, backup);
  addDemoData(db, { today: () => today, id: () => crypto.randomUUID().slice(0, 8) });
  fs.writeFileSync(file + '.tmp', JSON.stringify(db, null, 1));
  fs.renameSync(file + '.tmp', file);
  console.log(`Expanded demo records to version 5. Backup saved to ${path.basename(backup)}.`);
  process.exit(0);
}

const id = () => crypto.randomUUID().slice(0, 8);
const employee = db.users.find(user => user.role === 'employee');
const driver = db.users.find(user => user.role === 'driver');
if (!employee || !driver) throw new Error('Demo records need at least one employee and one driver account.');
if (db.products.some(product => product.sku === 'DEMO-MOU-01')) throw new Error('SKU DEMO-MOU-01 already exists.');
if (db.customers.some(customer => customer.phone === '9990000001')) throw new Error('Demo customer phone already exists.');
if (db.quotes.some(quote => ['DEMO-Q-001', 'DEMO-Q-002'].includes(quote.id)) || db.deliveries.some(delivery => delivery.id === 'DEMO-D-001') || db.bills.some(bill => bill.id === 'DEMO-INV-001')) throw new Error('A demo record ID already exists.');

const backup = file.replace(/\.json$/, `.before-demo-${Date.now()}.json`);
fs.copyFileSync(file, backup);

const sku = 'DEMO-MOU-01';
const productId = id();
const customerId = id();
const quoteId = 'DEMO-Q-001';
const deliveryId = 'DEMO-D-001';
const invoiceId = 'DEMO-INV-001';
const createdAt = new Date().toISOString();
const product = { id: productId, sku, name: 'Demo USB Mouse', description: 'Sample item for demo transactions', price: 1500, stock: 9, reorder: 2, sold: 1, reserved: 0, hsn: '847160', gstRate: 18, demo: true };
const item = { sku, name: product.name, qty: 1, price: product.price, amount: product.price, gstRate: 18, components: [{ sku, qty: 1 }] };
const customer = { id: customerId, name: 'Demo Credit Customer', phone: '9990000001', email: '', address: 'Demo address', creditLimit: 10000, balance: 1770, demo: true };
const history = [
  { status: 'Pending Approval', by: 'Demo data', at: createdAt },
  { status: 'Approved', by: 'Demo data', at: createdAt },
  { status: 'Paid', by: 'Demo data', at: createdAt },
  { status: 'With Delivery', by: 'Demo data', at: createdAt }
];
const quote = { id: quoteId, customer: customer.name, phone: customer.phone, email: '', address: customer.address, notes: 'Sample unpaid customer credit sale', customerId,
  items: [item], subtotal: 1500, discount: 0, coupon: '', shipping: 0, taxable: 1500, cgst: 135, sgst: 135, gst: 270, total: 1770,
  status: 'With Delivery', payMethod: 'Khata', paidOn: today, created: today, createdBy: 'Demo data', createdById: employee.id, history, reserved: false, deliveryId, confirmCode: '4837', demo: true };
const delivery = { id: deliveryId, customer: customer.name, address: customer.address, driverId: driver.id, items: [item], status: 'Packed', location: 'Warehouse', created: today,
  quoteId, confirmCode: '4837', track: [{ status: 'Packed', location: 'Warehouse', at: createdAt }], demo: true };
const bill = { id: invoiceId, deliveryId, quoteId, customer: customer.name, date: today, items: [item], subtotal: 1500, discount: 0, coupon: '', shipping: 0, taxable: 1500,
  cgst: 135, sgst: 135, gst: 270, total: 1770, payMethod: 'Khata', demo: true };
const pendingQuote = { ...quote, id: 'DEMO-Q-002', status: 'Pending Approval', payMethod: '', paidOn: '', deliveryId: '', confirmCode: '', createdBy: employee.name,
  history: [{ status: 'Pending Approval', by: employee.name, at: createdAt }], notes: 'Sample quote awaiting approval', demo: true };
const start = new Date(); start.setUTCDate(start.getUTCDate() + 7);
const end = new Date(start); end.setUTCDate(end.getUTCDate() + 1);
const date = d => d.toISOString().slice(0, 10);

db.products.push(product);
db.customers.push(customer);
db.quotes.push(quote, pendingQuote);
db.deliveries.push(delivery);
db.bills.push(bill);
db.ledger.push({ id: id(), customerId, type: 'charge', ref: invoiceId, amount: 1770, date: today, demo: true });
db.expenses.push({ id: id(), date: today, category: 'Demo', title: 'Demo office supplies', amount: 1250, by: 'Demo data', demo: true });
db.leaves.push({ id: id(), userId: employee.id, name: employee.name, from: date(start), to: date(end), reason: 'Demo sample leave request', status: 'Pending', demo: true });
db.demoSampleDataVersion = 1;
addDemoData(db, { today: () => today, id });

const tmp = file + '.tmp';
fs.writeFileSync(tmp, JSON.stringify(db, null, 1));
fs.renameSync(tmp, file);
console.log(`Added demo records. Backup saved to ${path.basename(backup)}.`);

// Fictional portfolio records shared by the fresh-install seed and local demo seeder.
function addDemoData(db, { today, id }) {
  if ((db.demoSampleDataVersion || 0) >= 5) return false;
  const employee = db.users.find(user => user.role === 'employee');
  const driver = db.users.find(user => user.role === 'driver');
  if (!employee || !driver) throw new Error('Demo data needs an employee and driver account.');
  db.employees ||= [];
  db.employees.forEach((record, index) => {
    if (!record.phone || /^99900003/.test(record.phone)) record.phone = `DEMO-EMP-${String(index + 1).padStart(2, '0')}`;
    if (!record.salary) record.salary = [90000, 65000, 42000, 38000][index] || 35000;
    if (!record.dept) record.dept = record.role === 'driver' ? 'Logistics' : 'Operations';
  });
  const day = offset => { const date = new Date(`${today()}T00:00:00Z`); date.setUTCDate(date.getUTCDate() + offset); return date.toISOString().slice(0, 10); };
  const stamp = offset => `${day(offset)}T12:00:00.000Z`;
  const products = [
    { id: 'demo-laptop', sku: 'DEMO-LAP-01', name: 'Demo Business Laptop', description: 'Fictional 14-inch business laptop', price: 100000, stock: 6, reorder: 2, sold: 2, reserved: 0, hsn: '847130', gstRate: 18, demo: true },
    { id: 'demo-monitor', sku: 'DEMO-MON-01', name: 'Demo 27-inch Monitor', description: 'Fictional office monitor', price: 20000, stock: 10, reorder: 3, sold: 4, reserved: 0, hsn: '852852', gstRate: 18, demo: true },
    { id: 'demo-chair', sku: 'DEMO-CHA-01', name: 'Demo Ergonomic Chair', description: 'Fictional adjustable chair', price: 20000, stock: 8, reorder: 2, sold: 2, reserved: 0, hsn: 'DEMO9401', gstRate: 18, demo: true },
    { id: 'demo-dock', sku: 'DEMO-ACC-01', name: 'Demo USB-C Dock', description: 'Fictional laptop docking station', price: 19000, stock: 19, reorder: 4, sold: 1, reserved: 0, hsn: 'DEMO8471', gstRate: 18, demo: true },
    { id: 'demo-keyboard', sku: 'DEMO-KEY-01', name: 'Demo Wireless Keyboard', description: 'Fictional office keyboard', price: 4500, stock: 23, reorder: 5, sold: 2, reserved: 0, hsn: 'DEMO8471', gstRate: 18, demo: true },
    { id: 'demo-webcam', sku: 'DEMO-CAM-01', name: 'Demo HD Webcam', description: 'Fictional meeting-room webcam', price: 6500, stock: 3, reorder: 4, sold: 0, reserved: 0, hsn: 'DEMO8525', gstRate: 18, demo: true }
  ];
  db.products ||= [];
  for (const product of products) if (!db.products.some(item => item.sku === product.sku)) db.products.push(product);
  const customers = [
    { id: 'demo-customer-101', name: 'Aarav Demo Consulting', phone: 'DEMO-CUST-01', email: 'aarav@example.com', address: 'Demo address, Indiranagar, Bengaluru', creditLimit: 100000, balance: 0, demo: true },
    { id: 'demo-customer-102', name: 'Bright Desk Sample Office', phone: 'DEMO-CUST-02', email: 'office@example.com', address: 'Demo address, Koramangala, Bengaluru', creditLimit: 80000, balance: 0, demo: true },
    { id: 'demo-customer-103', name: 'North Star Demo Studio', phone: 'DEMO-CUST-03', email: 'studio@example.com', address: 'Demo address, Jayanagar, Bengaluru', creditLimit: 50000, balance: 47200, demo: true },
    { id: 'demo-customer-104', name: 'Sample Works Collective', phone: 'DEMO-CUST-04', email: 'team@example.com', address: 'Demo address, Malleshwaram, Bengaluru', creditLimit: 40000, balance: 0, demo: true },
    { id: 'demo-customer-105', name: 'Demo Walk-in Customer', phone: 'DEMO-CUST-05', email: 'walkin@example.com', address: 'Demo address, Bengaluru', creditLimit: 10000, balance: 0, demo: true }
  ];
  db.customers ||= [];
  for (const customer of customers) if (!db.customers.some(item => item.id === customer.id)) db.customers.push(customer);
  for (const customer of db.customers) if (customer.id === 'demo-customer') {
    customer.phone = 'DEMO-CUST-OLD'; customer.email = 'credit@example.com'; customer.address = 'Fictional demo location, Bengaluru';
  }
  for (const quote of db.quotes || []) if (quote.customerId === 'demo-customer') {
    quote.phone = 'DEMO-CUST-OLD'; quote.email = 'credit@example.com'; quote.address = 'Fictional demo location, Bengaluru';
  }
  for (const delivery of db.deliveries || []) if (delivery.id === 'DEMO-D-001') delivery.address = 'Fictional demo location, Bengaluru';
  const saleLines = [
    { id: 'DEMO-Q-101', customerId: customers[0].id, product: products[0], qty: 2, offset: -12, method: 'UPI', status: 'Delivered', deliveryId: 'DEMO-D-101', invoiceId: 'DEMO-INV-101' },
    { id: 'DEMO-Q-102', customerId: customers[1].id, product: products[1], qty: 4, offset: -8, method: 'Card', status: 'Delivered', deliveryId: 'DEMO-D-102', invoiceId: 'DEMO-INV-102' },
    { id: 'DEMO-Q-103', customerId: customers[2].id, product: products[2], qty: 2, offset: -3, method: 'Khata', status: 'With Delivery', deliveryId: 'DEMO-D-103', invoiceId: 'DEMO-INV-103' },
    { id: 'DEMO-Q-104', customerId: customers[3].id, product: products[3], qty: 1, offset: -1, method: 'Bank Transfer', status: 'With Delivery', deliveryId: 'DEMO-D-104', invoiceId: 'DEMO-INV-104' }
  ];
  db.quotes ||= []; db.deliveries ||= []; db.bills ||= []; db.ledger ||= [];
  for (const sale of saleLines) {
    if (db.quotes.some(item => item.id === sale.id)) continue;
    const customer = customers.find(item => item.id === sale.customerId), product = sale.product;
    const subtotal = product.price * sale.qty, gst = Math.round(subtotal * 0.18), total = subtotal + gst;
    const item = { sku: product.sku, name: product.name, qty: sale.qty, price: product.price, amount: subtotal, gstRate: 18, components: [{ sku: product.sku, qty: sale.qty }] };
    const deliveryStatus = sale.status === 'Delivered' ? 'Delivered' : sale.id === 'DEMO-Q-103' ? 'In Transit' : 'Packed';
    const history = [{ status: 'Pending Approval', by: 'Demo data', at: stamp(sale.offset) }, { status: 'Approved', by: 'Demo data', at: stamp(sale.offset) }, { status: 'Paid', by: 'Demo data', at: stamp(sale.offset) }, { status: sale.status, by: 'Demo data', at: stamp(sale.offset) }];
    db.quotes.push({ id: sale.id, customer: customer.name, phone: customer.phone, email: customer.email, address: customer.address, notes: 'Fictional sample order', customerId: customer.id, items: [item], subtotal, discount: 0, coupon: '', shipping: 0, taxable: subtotal, cgst: gst / 2, sgst: gst / 2, gst, total, status: sale.status, payMethod: sale.method, paidOn: day(sale.offset), created: day(sale.offset), createdBy: 'Demo data', createdById: employee.id, history, reserved: false, deliveryId: sale.deliveryId, confirmCode: '4837', demo: true });
    db.deliveries.push({ id: sale.deliveryId, customer: customer.name, address: customer.address, driverId: driver.id, items: [item], status: deliveryStatus, location: deliveryStatus === 'Delivered' ? 'Bengaluru' : 'Bengaluru dispatch route', created: day(sale.offset), quoteId: sale.id, confirmCode: '4837', track: [{ status: 'Packed', location: 'Warehouse', at: stamp(sale.offset) }, ...(deliveryStatus === 'Delivered' ? [{ status: 'Delivered', location: 'Bengaluru', at: stamp(sale.offset + 1) }] : [])], demo: true });
    db.bills.push({ id: sale.invoiceId, deliveryId: sale.deliveryId, quoteId: sale.id, customer: customer.name, date: day(sale.offset), items: [item], subtotal, discount: 0, coupon: '', shipping: 0, taxable: subtotal, cgst: gst / 2, sgst: gst / 2, gst, total, payMethod: sale.method, demo: true });
    db.ledger.push({ id: id(), customerId: customer.id, type: 'charge', ref: sale.invoiceId, amount: total, date: day(sale.offset), demo: true });
    if (sale.method !== 'Khata') db.ledger.push({ id: id(), customerId: customer.id, type: 'payment', ref: sale.invoiceId, amount: total, date: day(sale.offset), demo: true });
  }
  if (!db.quotes.some(item => item.id === 'DEMO-Q-105')) {
    const customer = customers[4], product = products[4], amount = product.price, gst = Math.round(amount * 0.18), item = { sku: product.sku, name: product.name, qty: 1, price: amount, amount, gstRate: 18, components: [{ sku: product.sku, qty: 1 }] };
    db.quotes.push({ id: 'DEMO-Q-105', customer: customer.name, phone: customer.phone, email: customer.email, address: customer.address, notes: 'Fictional quote awaiting approval', customerId: customer.id, items: [item], subtotal: amount, discount: 0, coupon: '', shipping: 0, taxable: amount, cgst: gst / 2, sgst: gst / 2, gst, total: amount + gst, status: 'Pending Approval', payMethod: '', paidOn: '', created: day(-1), createdBy: employee.name, createdById: employee.id, history: [{ status: 'Pending Approval', by: employee.name, at: stamp(-1) }], reserved: false, deliveryId: '', confirmCode: '', demo: true });
  }
  db.expenses ||= [];
  const expenses = [
    { category: 'Office', title: 'Demo stationery supplies', amount: 4800, offset: -10 },
    { category: 'Logistics', title: 'Demo local delivery fuel', amount: 7200, offset: -7 },
    { category: 'Utilities', title: 'Demo workspace utilities', amount: 5600, offset: -4 },
    { category: 'Maintenance', title: 'Demo equipment servicing', amount: 3500, offset: -2 }
  ];
  for (const expense of expenses) if (!db.expenses.some(item => item.title === expense.title)) db.expenses.push({ id: id(), date: day(expense.offset), category: expense.category, title: expense.title, amount: expense.amount, by: 'Demo data', demo: true });
  db.leaves ||= [];
  const leaveSamples = [
    { id: 'DEMO-LEAVE-101', name: 'Meena Employee', from: day(5), to: day(6), reason: 'Fictional personal leave request', status: 'Pending' },
    { id: 'DEMO-LEAVE-102', name: 'Ravi Manager', from: day(-20), to: day(-19), reason: 'Fictional family event', status: 'Approved' },
    { id: 'DEMO-LEAVE-103', name: 'Sam Driver', from: day(-30), to: day(-29), reason: 'Fictional appointment', status: 'Rejected' }
  ];
  for (const leave of leaveSamples) if (!db.leaves.some(item => item.id === leave.id)) {
    const user = db.users.find(account => account.name === leave.name);
    db.leaves.push({ ...leave, userId: user?.id || employee.id, demo: true });
  }
  db.suppliers ||= []; db.purchaseOrders ||= []; db.audit ||= []; db.emailLog ||= [];
  const suppliers = [
    { id: 'DEMO-SUP-101', name: 'Sample Tech Supply Co.', phone: 'DEMO-SUP-01', email: 'sales@tech-supply.example', address: 'Fictional supplier, Bengaluru' },
    { id: 'DEMO-SUP-102', name: 'Demo Office Furnishings', phone: 'DEMO-SUP-02', email: 'orders@office-furnishings.example', address: 'Fictional supplier, Bengaluru' },
    { id: 'DEMO-SUP-103', name: 'Placeholder Peripherals Ltd.', phone: 'DEMO-SUP-03', email: 'hello@peripherals.example', address: 'Fictional supplier, Karnataka' }
  ];
  for (const supplier of suppliers) if (!db.suppliers.some(item => item.id === supplier.id)) db.suppliers.push({ ...supplier, demo: true });
  const purchaseOrders = [
    { id: 'DEMO-PO-101', supplierId: suppliers[0].id, supplier: suppliers[0].name, items: [{ sku: 'DEMO-LAP-01', qty: 3, unitCost: 72000 }], status: 'Received', created: day(-14), receivedAt: day(-11), receivedBy: 'Demo data', createdBy: 'Demo data', totalCost: 216000, demo: true },
    { id: 'DEMO-PO-102', supplierId: suppliers[1].id, supplier: suppliers[1].name, items: [{ sku: 'DEMO-CHA-01', qty: 4, unitCost: 12500 }], status: 'Ordered', created: day(-2), createdBy: 'Demo data', totalCost: 50000, demo: true }
  ];
  for (const order of purchaseOrders) {
    const existing = db.purchaseOrders.find(item => item.id === order.id);
    if (existing) Object.assign(existing, order); else db.purchaseOrders.push(order);
  }
  for (const [index, action] of ['Seeded fictional catalog', 'Recorded demo sale', 'Prepared demo delivery', 'Created sample expense'].entries()) {
    const recordId = `DEMO-AUDIT-${index + 1}`;
    if (!db.audit.some(item => item.id === recordId)) db.audit.push({ id: recordId, at: stamp(-4 + index), by: 'Demo data', role: 'ceo', action, demo: true });
  }
  db.demoSampleDataVersion = 5;
  return true;
}

module.exports = { addDemoData };

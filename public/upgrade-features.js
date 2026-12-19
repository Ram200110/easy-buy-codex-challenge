(() => {
  const token = () => localStorage.getItem('t') || '';
  const user = () => { try { return JSON.parse(localStorage.getItem('u') || 'null'); } catch { return null; } };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const inr = value => '₹' + Number(value || 0).toLocaleString('en-IN');
  const request = async (url, body) => {
    const method = body ? 'POST' : 'GET';
    const response = await fetch('/api' + url, { method, headers: { Authorization: token(), 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
    const contentType = response.headers.get('content-type') || '';
    if (response.status === 401) {
      localStorage.removeItem('t'); localStorage.removeItem('u');
      setTimeout(() => location.reload(), 0);
      throw new Error('Your login session expired. Sign in again to continue.');
    }
    if (!response.ok) {
      const data = contentType.includes('json') ? await response.json() : {};
      throw new Error(data.error || `Request failed (${response.status}: ${method} /api${url})`);
    }
    return contentType.includes('application/pdf') ? response.blob() : response.json();
  };
  const download = (blob, name) => { const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = name; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 1000); };

  async function addOverdueCard() {
    const currentUser = user(), main = document.querySelector('#main'), grid = main?.querySelector('.dashboard-grid');
    if (!grid || main.querySelector('[data-overdue-card]') || !['ceo', 'manager'].includes(currentUser?.role)) return;
    const section = document.createElement('section'); section.className = 'dashboard-section'; section.dataset.overdueCard = '1';
    section.innerHTML = '<h3>Overdue customer credit</h3><div class="box">Loading overdue accounts…</div>'; grid.append(section);
    try {
      const data = await request('/khata/overdue');
      const rows = data.customers.slice(0, 4).map(customer => `<tr><td>${esc(customer.name)}</td><td>${esc(customer.oldestChargeDate)}</td><td>${customer.overdueDays} days</td><td>${inr(customer.overdueAmount)}</td></tr>`).join('');
      section.innerHTML = `<h3>Overdue customer credit</h3><div class="cards"><div class="card"><span>Accounts over ${data.days} days</span><b>${data.customers.length}</b></div></div><div class="box">${rows ? `<table><tr><th>Customer</th><th>Oldest charge</th><th>Age</th><th>Overdue</th></tr>${rows}</table>` : '<p>No overdue customer balances.</p>'}</div>`;
    } catch (error) { section.remove(); console.error('Could not load overdue credit:', error); }
  }

  function addStatementButtons() {
    const main = document.querySelector('#main');
    if (!main?.querySelector('h2')?.textContent.toLowerCase().includes('customers and khata')) return;
    main.querySelectorAll('button[data-k$="/ledger"]').forEach(button => {
      const row = button.closest('tr'), customerId = button.dataset.k.split('/')[0];
      if (!row || row.querySelector('[data-feature-statement]')) return;
      const pdfButton = document.createElement('button'); pdfButton.type = 'button'; pdfButton.className = 'g'; pdfButton.dataset.featureStatement = customerId; pdfButton.textContent = 'PDF Statement';
      button.parentElement.append(' ', pdfButton);
    });
  }

  async function renderSuppliers() {
    const main = document.querySelector('#main'); if (!main) return;
    document.querySelectorAll('#nav a').forEach(link => link.classList.toggle('on', link.hasAttribute('data-feature-suppliers')));
    main.innerHTML = '<h2>Suppliers and purchases</h2><p>Loading supplier records…</p>';
    try {
      const [suppliers, orders] = await Promise.all([request('/suppliers'), request('/purchase-orders')]);
      main.innerHTML = `<h2>Suppliers and purchases</h2>
        <div class="box"><h3>Add supplier</h3><form data-feature-supplier-form="supplier"><label>Name<input name="name" required></label><label>Phone<input name="phone"></label><label>Email<input name="email" type="email"></label><label>Address<input name="address"></label><button>Save supplier</button></form></div>
        <div class="box"><h3>Create purchase order</h3><form data-feature-supplier-form="order"><label>Supplier<select name="supplierId" required>${suppliers.map(item => `<option value="${esc(item.id)}">${esc(item.name)}</option>`).join('')}</select></label><label>Items (SKU:qty:unit cost, comma separated)<input name="items" required placeholder="CH-100:5:2500, DK-200:2:9000" style="min-width:320px"></label><button ${suppliers.length ? '' : 'disabled'}>Create purchase order</button></form></div>
        <div class="box"><h3>Suppliers</h3>${suppliers.length ? `<table><tr><th>Name</th><th>Phone</th><th>Email</th></tr>${suppliers.map(item => `<tr><td>${esc(item.name)}</td><td>${esc(item.phone)}</td><td>${esc(item.email)}</td></tr>`).join('')}</table>` : '<p>No suppliers yet.</p>'}</div>
        <div class="box"><h3>Purchase orders</h3>${orders.length ? `<table><tr><th>Order</th><th>Supplier</th><th>Items</th><th>Total cost</th><th>Status</th><th>Receipt</th></tr>${orders.slice().reverse().map(item => `<tr><td>${esc(item.id)}</td><td>${esc(item.supplier)}</td><td>${item.items.map(line => `${esc(line.sku)} × ${line.qty}`).join(', ')}</td><td>${inr(item.totalCost)}</td><td>${esc(item.status)}</td><td>${item.status === 'Received' ? `${esc(item.receivedAt)} by ${esc(item.receivedBy)}` : `<button data-feature-receive="${esc(item.id)}">Receive</button>`}</td></tr>`).join('')}</table>` : '<p>No purchase orders yet.</p>'}</div>`;
    } catch (error) { main.innerHTML = `<h2>Suppliers and purchases</h2><div class="err">${esc(error.message)}</div>`; }
  }

  async function renderEmailLog() {
    const main = document.querySelector('#main'); if (!main) return;
    document.querySelectorAll('#nav a').forEach(link => link.classList.toggle('on', link.hasAttribute('data-feature-email-log')));
    main.innerHTML = '<h2>PDF email log</h2><div class="box">Loading email history…</div>';
    try {
      const entries = await request('/email-log');
      const rows = entries.map(item => `<tr><td>${esc(item.completedAt || item.at)}</td><td>${esc(item.invoiceId || item.quoteId)}</td><td>${esc(item.customer)}</td><td>${esc(item.to)}</td><td>${esc(item.fileName)}</td><td>${esc(item.status)}</td><td>${esc(item.sentBy)} · ${esc(item.role)}</td><td>${esc(item.error || '')}</td></tr>`).join('');
      const canTest = ['ceo', 'manager'].includes(user()?.role);
      main.innerHTML = `<h2>PDF email log</h2><p>Each send attempt is recorded. "Accepted by mail server" confirms the recipient server accepted the message; it does not confirm inbox delivery.</p>${canTest ? '<div class="box"><h3>Email connection</h3><p>Check SMTP configuration and authentication without emailing a customer.</p><button type="button" data-feature-test-email>Test email connection</button><span data-feature-email-test-result></span></div>' : ''}<div class="box">${rows ? `<table><tr><th>Time</th><th>Invoice / quote</th><th>Customer</th><th>Recipient</th><th>PDF</th><th>Result</th><th>Sent by</th><th>Details</th></tr>${rows.map(item => { const details = [item.error, item.serverResponse, item.messageId && `Message ID: ${item.messageId}`, item.rejected?.length && `Rejected: ${item.rejected.join(', ')}`].filter(Boolean).join(' · '); return `<tr><td>${esc(item.completedAt || item.at)}</td><td>${esc(item.invoiceId || item.quoteId)}</td><td>${esc(item.customer)}</td><td>${esc(item.to)}</td><td>${esc(item.fileName)}</td><td>${esc(item.status)}</td><td>${esc(item.sentBy)} · ${esc(item.role)}</td><td>${esc(details)}</td></tr>`; }).join('')}</table>` : '<p>No PDF email attempts yet.</p>'}</div>`;
    } catch (error) { main.innerHTML = `<h2>PDF email log</h2><div class="err">${esc(error.message)}</div>`; }
  }

  const ensureSupplierLink = () => {
    const currentUser = user(), nav = document.querySelector('#nav');
    if (!nav || !['ceo', 'manager'].includes(currentUser?.role) || nav.querySelector('[data-feature-suppliers]')) return;
    const link = document.createElement('a'); link.href = '#suppliers'; link.dataset.featureSuppliers = '1'; link.textContent = 'Suppliers and purchases';
    const signOut = nav.querySelector('#lo'); if (signOut) nav.insertBefore(link, signOut); else nav.append(link);
  };
  const ensureEmailLogLink = () => {
    const currentUser = user(), nav = document.querySelector('#nav');
    if (!nav || !['ceo', 'manager', 'employee'].includes(currentUser?.role) || nav.querySelector('[data-feature-email-log]')) return;
    const link = document.createElement('a'); link.href = '#email-log'; link.dataset.featureEmailLog = '1'; link.textContent = 'PDF email log';
    const signOut = nav.querySelector('#lo'); if (signOut) nav.insertBefore(link, signOut); else nav.append(link);
  };
  const navObserver = new MutationObserver(ensureSupplierLink);
  navObserver.observe(document.querySelector('#nav') || document.body, { childList: true, subtree: true });
  const mainObserver = new MutationObserver(() => {
    const heading = document.querySelector('#main h2')?.textContent || '';
    if (heading === 'Dashboard') addOverdueCard();
    if (heading.toLowerCase().includes('customers and khata')) addStatementButtons();
  });
  mainObserver.observe(document.querySelector('#main') || document.body, { childList: true, subtree: true });

  document.addEventListener('click', async event => {
    const emailLogLink = event.target.closest('[data-feature-email-log]');
    if (emailLogLink) { event.preventDefault(); event.stopImmediatePropagation(); renderEmailLog(); return; }
    const orderPdf = event.target.closest('[data-feature-order-pdf]');
    if (orderPdf) {
      try { download(await request(`/quotes/${encodeURIComponent(orderPdf.dataset.featureOrderPdf)}/pdf`), `Easy_Buy_${orderPdf.dataset.featureOrderPdf}.pdf`); }
      catch (error) { alert(error.message); }
      return;
    }
    const sendOrder = event.target.closest('[data-feature-send-order]');
    if (sendOrder) {
      const button = sendOrder; button.disabled = true;
      try { const result = await request(`/quotes/${encodeURIComponent(button.dataset.featureSendOrder)}/send-pdf`, {}); alert(result.message); }
      catch (error) { alert(error.message); }
      finally { button.disabled = false; }
      return;
    }
    const testEmail = event.target.closest('[data-feature-test-email]');
    if (testEmail) {
      const result = document.querySelector('[data-feature-email-test-result]');
      testEmail.disabled = true; if (result) result.textContent = ' Checking…';
      try { const response = await request('/email-settings/test', {}); if (result) result.textContent = ` ${response.message}`; }
      catch (error) { if (result) result.textContent = ` ${error.message}`; }
      finally { testEmail.disabled = false; }
      return;
    }
    const supplierLink = event.target.closest('[data-feature-suppliers]');
    if (supplierLink) { event.preventDefault(); event.stopImmediatePropagation(); renderSuppliers(); return; }
    const statement = event.target.closest('[data-feature-statement]');
    if (statement) {
      try { download(await request(`/customers/${encodeURIComponent(statement.dataset.featureStatement)}/statement`), 'customer-statement.pdf'); }
      catch (error) { alert(error.message); }
      return;
    }
    const receive = event.target.closest('[data-feature-receive]');
    if (receive) {
      try { await request(`/purchase-orders/${encodeURIComponent(receive.dataset.featureReceive)}/receive`, {}); renderSuppliers(); }
      catch (error) { alert(error.message); }
      return;
    }
    const reorderReport = event.target.closest('[data-feature-reorder-report]');
    if (reorderReport) {
      try { download(await request('/report/reorder-list'), 'low-stock-reorder-list.pdf'); }
      catch (error) { alert(error.message); }
    }
  }, true);
  document.addEventListener('submit', async event => {
    const form = event.target.closest('[data-feature-supplier-form]'); if (!form) return;
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    try { await request(form.dataset.featureSupplierForm === 'supplier' ? '/suppliers' : '/purchase-orders', values); renderSuppliers(); }
    catch (error) { alert(error.message); }
  });

  const addReorderReportButton = () => {
    const main = document.querySelector('#main');
    if (!main?.querySelector('h2')?.textContent.includes('PDF reports') || main.querySelector('[data-feature-reorder-report]')) return;
    const button = document.createElement('button'); button.type = 'button'; button.dataset.featureReorderReport = '1'; button.style.margin = '4px'; button.textContent = 'Low stock reorder list';
    main.querySelector('.box')?.append(button);
  };
  const reportObserver = new MutationObserver(addReorderReportButton);
  reportObserver.observe(document.querySelector('#main') || document.body, { childList: true, subtree: true });
  ensureSupplierLink(); ensureEmailLogLink(); addOverdueCard(); addStatementButtons();
  addReorderReportButton();
})();

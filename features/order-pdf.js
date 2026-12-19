const PDF = require('pdfkit');
const { COLORS, drawPageHeader, addFooters } = require('./pdf-template');

const money = value => `Rs. ${Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const wordsUnder1000 = value => {
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  let n = Math.floor(value), text = '';
  if (n >= 100) { text += `${ones[Math.floor(n / 100)]} Hundred `; n %= 100; }
  if (n >= 20) text += `${tens[Math.floor(n / 10)]} ${ones[n % 10]}`;
  else if (n) text += ones[n];
  return text.trim();
};
const amountWords = value => {
  let n = Math.round(Number(value || 0) * 100), rupees = Math.floor(n / 100), paise = n % 100;
  const parts = [];
  for (const [size, name] of [[10000000, 'Crore'], [100000, 'Lakh'], [1000, 'Thousand'], [1, '']]) {
    if (rupees >= size) { const count = Math.floor(rupees / size); parts.push(wordsUnder1000(count) + (name ? ` ${name}` : '')); rupees %= size; }
  }
  return `${parts.join(' ')} Rupees${paise ? ` and ${wordsUnder1000(paise)} Paise` : ''} Only`;
};
const safe = value => String(value ?? '').replace(/[\r\n\t]+/g, ' ').trim();

function createOrderPdf({ quote, bill, delivery, customer, handledBy, products }) {
  return new Promise((resolve, reject) => {
    const doc = new PDF({ size: 'A4', margin: 42, bufferPages: true, info: { Title: `Easy Buy ${bill ? 'Tax Invoice' : 'Order Summary'} ${quote.id}`, Author: 'Easy Buy' } });
    const chunks = [];
    doc.on('data', chunk => chunks.push(chunk));
    doc.on('error', reject);
    doc.on('end', () => resolve(Buffer.concat(chunks)));

    const pageW = doc.page.width, left = 42, right = pageW - 42, width = right - left;
    const { ink, muted, accent, pale, rule } = {
      ink: COLORS.ink, muted: COLORS.muted, accent: COLORS.accent, pale: COLORS.pale, rule: COLORS.rule
    };
    const label = (title, value, x, y, w) => {
      doc.fillColor(muted).font('Helvetica-Bold').fontSize(8).text(title.toUpperCase(), x, y, { width: w });
      doc.fillColor(ink).font('Helvetica').fontSize(10).text(safe(value) || '—', x, y + 13, { width: w, height: 27, ellipsis: true });
    };
    const line = y => { doc.moveTo(left, y).lineTo(right, y).lineWidth(.7).strokeColor(rule).stroke(); };
    const pageTitle = bill ? 'Tax Invoice' : 'Order Summary', pageSubtitle = `Invoice ${bill?.id || 'not issued'} · Quote ${quote.id}`;
    const ensure = height => {
      if (doc.y + height <= doc.page.height - 62) return false;
      doc.addPage(); drawPageHeader(doc, pageTitle, pageSubtitle); return true;
    };
    const tableHeader = () => {
      const y = doc.y; doc.rect(left, y, width, 25).fill(ink);
      const columns = [left + 10, left + 224, left + 290, left + 345, left + 410];
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(8)
        .text('PRODUCT / SKU', columns[0], y + 8, { width: 205 })
        .text('HSN', columns[1], y + 8, { width: 60 })
        .text('QTY', columns[2], y + 8, { width: 45, align: 'right' })
        .text('UNIT PRICE', columns[3], y + 8, { width: 60, align: 'right' })
        .text('AMOUNT', columns[4], y + 8, { width: right - columns[4] - 10, align: 'right' });
      doc.y = y + 25;
    };
    const drawItems = items => {
      tableHeader();
      (items || []).forEach(item => {
        const product = products.find(entry => entry.sku === item.sku) || {};
        const components = item.components || [];
        const height = 34 + components.length * 12;
        if (ensure(height + 25)) tableHeader();
        const y = doc.y;
        doc.fillColor(ink).font('Helvetica-Bold').fontSize(9).text(safe(item.name || item.sku), left + 10, y + 7, { width: 205, height: 12, ellipsis: true });
        doc.fillColor(muted).font('Helvetica').fontSize(7).text(safe(item.sku), left + 10, y + 19, { width: 205, height: 10, ellipsis: true });
        doc.fillColor(ink).fontSize(8).text(safe(product.hsn || item.hsn), left + 224, y + 9, { width: 60, ellipsis: true });
        doc.text(String(item.qty ?? ''), left + 290, y + 9, { width: 45, align: 'right' });
        doc.text(money(item.price), left + 345, y + 9, { width: 60, align: 'right' });
        doc.font('Helvetica-Bold').text(money(item.amount), left + 410, y + 9, { width: right - left - 420, align: 'right' });
        let subY = y + 34;
        components.forEach(component => {
          const part = products.find(entry => entry.sku === component.sku) || {};
          doc.fillColor(muted).font('Helvetica').fontSize(7).text(`Includes: ${safe(part.name || component.sku)} × ${Number(component.qty || 0) * Number(item.qty || 0)}`, left + 16, subY, { width: width - 28, height: 9, ellipsis: true });
          subY += 12;
        });
        doc.y = Math.max(y + height, y + 31); line(doc.y); doc.y += 5;
      });
      if (!(items || []).length) doc.fillColor(muted).fontSize(9).text('No product lines recorded.');
    };

    // Use the same branded masthead and footer as the other Easy Buy PDFs.
    drawPageHeader(doc, pageTitle, pageSubtitle);
    doc.y = 132;

    doc.fillColor(ink).font('Helvetica-Bold').fontSize(11).text(bill ? bill.id : quote.id, left, doc.y);
    doc.fillColor(muted).font('Helvetica').fontSize(8).text(`Issued ${safe(bill?.date || quote.created || '')}   ·   Quote ${safe(quote.id)}`, left, doc.y + 17);
    doc.fillColor(accent).font('Helvetica-Bold').fontSize(9).text(safe(quote.status).toUpperCase(), left, doc.y + 2, { width, align: 'right' });
    doc.y += 39;

    const boxY = doc.y, boxH = 77, gap = 12, boxW = (width - gap) / 2;
    [[left, 'BILL TO', [quote.customer || customer?.name, quote.email || customer?.email, quote.phone || customer?.phone, quote.address || customer?.address]],
      [left + boxW + gap, 'DELIVER TO', [quote.customer, quote.address, `Delivery ${delivery?.id || 'not scheduled'}`, delivery ? `${delivery.status} · ${delivery.location || ''}` : 'Delivery not scheduled']]
    ].forEach(([x, heading, details]) => {
      doc.roundedRect(x, boxY, boxW, boxH, 7).fillAndStroke('#F5F7FA', '#E2E6EC');
      doc.fillColor(accent).font('Helvetica-Bold').fontSize(8).text(heading, x + 11, boxY + 10);
      doc.fillColor(ink).font('Helvetica').fontSize(9);
      details.filter(Boolean).slice(0, 4).forEach((value, i) => doc.text(safe(value), x + 11, boxY + 25 + i * 12, { width: boxW - 22, height: 11, ellipsis: true }));
    });
    doc.y = boxY + boxH + 17;
    label('Handled by', `${handledBy?.name || quote.createdBy || 'Easy Buy'}${handledBy?.role ? ` · ${handledBy.role}` : ''}`, left, doc.y, width / 2);
    label('Payment', `${bill?.payMethod || quote.payMethod || 'Not recorded'}${quote.paidOn ? ` · ${quote.paidOn}` : ''}`, left + width / 2, doc.y, width / 2);
    doc.y += 46;

    doc.fillColor(ink).font('Helvetica-Bold').fontSize(11).text('Products and services', left, doc.y);
    doc.y += 18;
    drawItems(bill?.items || quote.items);

    const total = bill?.total ?? quote.total;
    ensure(154);
    doc.y += 5;
    const totalsX = left + width - 225;
    const totalRow = (title, value, bold = false, highlight = false) => {
      const y = doc.y;
      if (highlight) doc.roundedRect(totalsX - 9, y - 4, 234, 27, 5).fill(pale);
      doc.fillColor(bold ? ink : muted).font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(bold ? 11 : 9).text(title, totalsX, y, { width: 126 });
      doc.fillColor(ink).font('Helvetica-Bold').fontSize(bold ? 11 : 9).text(money(value), totalsX + 126, y, { width: 96, align: 'right' });
      doc.y = y + (highlight ? 29 : 18);
    };
    totalRow('Items subtotal', bill?.subtotal ?? quote.subtotal);
    if (Number(bill?.discount ?? quote.discount)) totalRow(`Discount${quote.coupon ? ` (${quote.coupon})` : ''}`, -(bill?.discount ?? quote.discount));
    totalRow('Shipping', bill?.shipping ?? quote.shipping);
    totalRow('Taxable value', bill?.taxable ?? quote.taxable);
    totalRow('CGST', bill?.cgst ?? quote.cgst);
    totalRow('SGST', bill?.sgst ?? quote.sgst);
    totalRow('Total payable', total, true, true);
    doc.fillColor(muted).font('Helvetica').fontSize(8).text(`Amount in words: ${amountWords(total)}`, left, doc.y + 5, { width, height: 24 });
    doc.y += 31;

    ensure(95);
    doc.fillColor(ink).font('Helvetica-Bold').fontSize(11).text('Order and delivery tracking', left, doc.y);
    doc.y += 18;
    const timeline = [...(quote.history || [])];
    (delivery?.track || []).forEach(event => timeline.push({ ...event, source: 'Delivery' }));
    timeline.sort((a, b) => String(a.at || '').localeCompare(String(b.at || '')));
    if (!timeline.length) doc.fillColor(muted).font('Helvetica').fontSize(9).text('No order or delivery status history recorded.');
    timeline.forEach((event, index) => {
      ensure(28);
      const y = doc.y;
      doc.circle(left + 5, y + 6, 3).fill(index === timeline.length - 1 ? accent : '#9AA7B5');
      doc.fillColor(ink).font('Helvetica-Bold').fontSize(8).text(safe(event.status), left + 16, y, { width: 116, height: 12, ellipsis: true });
      doc.fillColor(muted).font('Helvetica').fontSize(8).text([event.location, event.by, event.source].filter(Boolean).map(safe).join(' · ') || 'Order update', left + 132, y, { width: 235, height: 12, ellipsis: true });
      doc.text(safe(event.at || ''), left + 370, y, { width: width - 370, height: 12, align: 'right', ellipsis: true });
      doc.y = y + 17;
    });
    if (quote.notes) { ensure(40); doc.y += 7; doc.fillColor(muted).font('Helvetica-Bold').fontSize(8).text('NOTES', left, doc.y); doc.fillColor(ink).font('Helvetica').fontSize(9).text(safe(quote.notes), left, doc.y + 12, { width, height: 28, ellipsis: true }); doc.y += 39; }

    const pages = doc.bufferedPageRange();
    for (let i = 0; i < pages.count; i++) {
      doc.switchToPage(i);
      doc.save().rect(20, 20, pageW - 40, doc.page.height - 40).lineWidth(.6).strokeColor('#E3E7EC').stroke().restore();
    }
    addFooters(doc, 'Easy Buy · This document reflects the order and invoice records stored at issue time');
    doc.end();
  });
}

module.exports = { createOrderPdf, amountWords };

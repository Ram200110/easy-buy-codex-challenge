const PDF = require('pdfkit');

const COLORS = Object.freeze({ ink: '#202833', accent: '#F79332', muted: '#687586', rule: '#DCE2E9', pale: '#FFF4E8', white: '#FFFFFF', alternate: '#F5F7FA' });
const clean = value => String(value ?? '').replace(/[\r\n\t]+/g, ' ').trim();
const money = value => `Rs. ${Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function drawPageHeader(doc, title, subtitle = 'Easy Buy · Company operations') {
  const width = doc.page.width, left = 42, contentW = width - 84;
  doc.save().rect(0, 0, width, 104).fill(COLORS.ink).restore();
  doc.roundedRect(left, 22, 43, 43, 9).fill(COLORS.accent);
  doc.fillColor(COLORS.white).font('Helvetica-Bold').fontSize(23).text('EB', left + 6, 31, { width: 31, align: 'center' });
  doc.fillColor(COLORS.white).font('Helvetica-Bold').fontSize(17).text('EASY BUY', left + 55, 23);
  doc.fillColor('#E5EAF1').font('Helvetica').fontSize(8).text(clean(subtitle), left + 55, 47, { width: contentW - 55, height: 20, ellipsis: true });
  doc.fillColor(COLORS.white).font('Helvetica-Bold').fontSize(13).text(clean(title).toUpperCase(), left, 74, { width: contentW, align: 'right', height: 16, ellipsis: true });
  doc.y = 120;
  return { left, right: width - 42, width: contentW };
}

function drawPageFooter(doc, page, pages, footerText = 'Easy Buy · Business document generated from saved records') {
  const left = 42, right = doc.page.width - 42, y = doc.page.height - 44;
  doc.save().moveTo(left, y - 7).lineTo(right, y - 7).lineWidth(.6).strokeColor(COLORS.rule).stroke().restore();
  doc.fillColor(COLORS.muted).font('Helvetica').fontSize(7).text(clean(footerText), left, y, { width: right - left - 74, height: 10, ellipsis: true });
  doc.text(`Page ${page} of ${pages}`, right - 68, y, { width: 68, align: 'right' });
}

function addFooters(doc, footerText) {
  const range = doc.bufferedPageRange();
  for (let index = 0; index < range.count; index++) {
    doc.switchToPage(range.start + index);
    drawPageFooter(doc, index + 1, range.count, footerText);
  }
  return range.count;
}

function valueFor(row, column) {
  const raw = row[column.key];
  if (typeof column.format === 'function') return clean(column.format(raw, row));
  if (raw === null || raw === undefined || raw === '') return '—';
  if (typeof raw === 'number' && column.currency) return money(raw);
  if (typeof raw === 'number' && column.number) return raw.toLocaleString('en-IN');
  if (Array.isArray(raw)) return raw.map(item => typeof item === 'object' ? Object.values(item).join(' · ') : item).join(', ');
  return clean(raw);
}

function createReportPdf({ title, subtitle, columns, rows, metadata = [], filename, orientation }) {
  const landscape = orientation ? orientation === 'landscape' : columns.length > 6;
  return new Promise((resolve, reject) => {
    const doc = new PDF({ size: 'A4', layout: landscape ? 'landscape' : 'portrait', margin: 42, bufferPages: true,
      info: { Title: clean(title), Author: 'Easy Buy' } });
    const chunks = [];
    doc.on('data', chunk => chunks.push(chunk));
    doc.on('error', reject);
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    const page = drawPageHeader(doc, title, subtitle);
    const usableW = page.width;

    if (metadata.length) {
      const gap = 9, count = Math.min(metadata.length, 4), cardW = (usableW - gap * (count - 1)) / count, cardY = doc.y;
      metadata.slice(0, 4).forEach((item, index) => {
        const x = page.left + index * (cardW + gap);
        doc.roundedRect(x, cardY, cardW, 48, 6).fillAndStroke(COLORS.alternate, COLORS.rule);
        doc.fillColor(COLORS.muted).font('Helvetica-Bold').fontSize(7).text(clean(item.label).toUpperCase(), x + 9, cardY + 8, { width: cardW - 18, height: 10, ellipsis: true });
        doc.fillColor(COLORS.ink).font('Helvetica-Bold').fontSize(11).text(clean(item.value) || '—', x + 9, cardY + 23, { width: cardW - 18, height: 15, ellipsis: true });
      });
      doc.y = cardY + 62;
    }

    const colWidth = usableW / columns.length;
    const drawHeaderRow = () => {
      const y = doc.y; doc.roundedRect(page.left, y, usableW, 24, 4).fill(COLORS.ink);
      columns.forEach((column, index) => doc.fillColor(COLORS.white).font('Helvetica-Bold').fontSize(8)
        .text(clean(column.label).toUpperCase(), page.left + index * colWidth + 7, y + 7, { width: colWidth - 14, height: 11, ellipsis: true }));
      doc.y = y + 24;
    };
    const drawTablePage = () => { drawPageHeader(doc, title, subtitle); doc.y = 120; drawHeaderRow(); };
    drawHeaderRow();
    if (!rows.length) {
      doc.fillColor(COLORS.muted).font('Helvetica').fontSize(10).text('No records found for this report.', page.left + 1, doc.y + 13);
      doc.y += 36;
    }
    rows.forEach((row, rowIndex) => {
      doc.font('Helvetica').fontSize(8);
      const values = columns.map(column => valueFor(row, column));
      const heights = values.map((value, index) => doc.heightOfString(value || '—', { width: colWidth - 14, font: 'Helvetica', fontSize: 8, lineGap: 1 }));
      const rowH = Math.max(27, Math.min(58, Math.max(...heights) + 14));
      if (doc.y + rowH > doc.page.height - 58) drawTablePage();
      const y = doc.y;
      if (rowIndex % 2 === 1) doc.rect(page.left, y, usableW, rowH).fill(COLORS.alternate);
      columns.forEach((column, index) => {
        const isTotal = String(row[column.key] || '').toUpperCase() === 'TOTAL';
        doc.fillColor(isTotal ? COLORS.ink : '#28313B').font(isTotal ? 'Helvetica-Bold' : 'Helvetica').fontSize(8)
          .text(values[index], page.left + index * colWidth + 7, y + 7, { width: colWidth - 14, height: rowH - 10, ellipsis: true, lineGap: 1 });
      });
      doc.moveTo(page.left, y + rowH).lineTo(page.right, y + rowH).lineWidth(.4).strokeColor(COLORS.rule).stroke();
      doc.y = y + rowH;
    });

    addFooters(doc, 'Easy Buy · Report values reflect the records stored when generated');
    doc.end();
  });
}

async function sendReportPdf(res, options) {
  const buffer = await createReportPdf(options);
  res.type('application/pdf').attachment(options.filename || `${clean(options.title).replace(/[^a-z0-9]+/gi, '_')}.pdf`).send(buffer);
}

module.exports = { COLORS, money, drawPageHeader, drawPageFooter, addFooters, createReportPdf, sendReportPdf };

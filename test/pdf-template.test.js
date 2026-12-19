const test = require('node:test');
const assert = require('node:assert/strict');
const { createReportPdf, money } = require('../features/pdf-template');

test('shared report template generates a branded PDF with readable values', async () => {
  const pdf = await createReportPdf({
    title: 'Dashboard Report', subtitle: 'Business reports · Easy Buy',
    metadata: [{ label: 'Generated', value: '16 Dec 2026' }, { label: 'Records', value: '3' }],
    columns: [{ key: 'metric', label: 'Metric' }, { key: 'value', label: 'Value' }],
    rows: [{ metric: 'Products', value: 8 }, { metric: 'Billed revenue', value: money(657614) }]
  });
  assert.ok(pdf.subarray(0, 5).equals(Buffer.from('%PDF-')));
  assert.ok(pdf.length > 1500);
});

test('shared report template paginates wide reports in landscape', async () => {
  const columns = Array.from({ length: 8 }, (_, index) => ({ key: `c${index}`, label: `Column ${index + 1}` }));
  const rows = Array.from({ length: 80 }, (_, row) => Object.fromEntries(columns.map(column => [column.key, `Record ${row + 1}`])));
  const pdf = await createReportPdf({ title: 'Delivery Report', columns, rows });
  assert.ok(pdf.subarray(0, 5).equals(Buffer.from('%PDF-')));
  assert.match(pdf.toString('latin1'), /\/Count 2/);
  assert.ok(pdf.length > 4000);
});

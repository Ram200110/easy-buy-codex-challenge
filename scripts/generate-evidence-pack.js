const fs = require('node:fs');
const path = require('node:path');
const PDFDocument = require('pdfkit');

const root = path.join(__dirname, '..');
const source = path.join(root, 'docs', 'PROJECT_EVIDENCE.md');
const output = path.join(root, 'docs', 'Easy_Buy_Codex_Evidence_Pack.pdf');
const markdown = fs.readFileSync(source, 'utf8');
const doc = new PDFDocument({ size: 'A4', margins: { top: 48, right: 48, bottom: 88, left: 48 }, info: {
  Title: 'Easy Buy - Codex Challenge Evidence Pack', Author: 'Easy Buy project owner'
} });
fs.mkdirSync(path.dirname(output), { recursive: true });
doc.pipe(fs.createWriteStream(output));

const navy = '#17324D', teal = '#247A9B', ink = '#24313C', muted = '#596875', line = '#D5E0E7';
const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;
let page = 1;
function footer(number) {
  const cursor = doc.y;
  const bottomMargin = doc.page.margins.bottom;
  doc.page.margins.bottom = 24;
  doc.save().strokeColor(line).moveTo(48, doc.page.height - 76).lineTo(doc.page.width - 48, doc.page.height - 76).stroke();
  doc.font('Helvetica').fontSize(8).fillColor(muted).text('Easy Buy | Build with Codex Challenge', 48, doc.page.height - 70, { lineBreak: false });
  doc.text(String(number), doc.page.width - 62, doc.page.height - 70, { width: 14, align: 'right', lineBreak: false });
  doc.restore();
  doc.page.margins.bottom = bottomMargin;
  doc.y = cursor;
}
footer(page);
doc.on('pageAdded', () => { page++; footer(page); });
doc.rect(0, 0, doc.page.width, 154).fill(navy);
doc.font('Helvetica-Bold').fontSize(24).fillColor('#FFFFFF').text('EASY BUY', 48, 48);
doc.font('Helvetica').fontSize(13).fillColor('#CFE6F0').text('Build with Codex Challenge | Evidence Pack', 48, 84);
doc.fontSize(9).fillColor('#FFFFFF').text('Lifecycle, sample data, capabilities, deployment, and evidence limits', 48, 114);
doc.y = 176;

function clean(text) {
  return text.replace(/\*\*/g, '').replace(/`/g, '').replace(/[–—]/g, '-').replace(/https?:\/\/\S+/g, url => url.length > 78 ? `${url.slice(0, 75)}...` : url).replace(/₹/g, 'INR ');
}
function heading(text, level) {
  if (level === 1) doc.moveDown(0.8);
  else doc.moveDown(0.45);
  doc.font('Helvetica-Bold').fontSize(level === 1 ? 15 : level === 2 ? 12 : 10).fillColor(level === 1 ? navy : teal).text(clean(text));
  const y = doc.y + 3;
  doc.strokeColor(line).lineWidth(0.7).moveTo(48, y).lineTo(doc.page.width - 48, y).stroke();
  doc.moveDown(0.35);
}
function paragraph(text, size = 8.7, color = ink) {
  doc.font('Helvetica').fontSize(size).fillColor(color).text(clean(text), { width, lineGap: 2, paragraphGap: 3 });
}
function tableLine(lineText) {
  const cells = lineText.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(value => clean(value.trim()));
  if (cells.every(value => /^:?-{3,}:?$/.test(value))) return;
  if (cells.length <= 1) return paragraph(lineText, 8.2);
  doc.font('Helvetica').fontSize(7.7).fillColor(ink).text(cells.join('   |   '), { width, lineGap: 2, paragraphGap: 3 });
  doc.moveDown(0.12);
}

const lines = markdown.split(/\r?\n/).slice(1);
for (const raw of lines) {
  const value = raw.trim();
  if (!value) { doc.moveDown(0.18); continue; }
  if (/^\|/.test(value)) { tableLine(value); continue; }
  const h = value.match(/^(#{1,3})\s+(.*)$/);
  if (h) { heading(h[2], h[1].length); continue; }
  if (/^---+$/.test(value)) continue;
  if (/^-\s+/.test(value)) { paragraph(`- ${value.slice(2)}`, 8.4); continue; }
  paragraph(value);
}
doc.on('end', () => console.log(output));
doc.end();

// Builds a one-page PDF invoice in the browser (no libraries) and downloads it.
// Uses the built-in Helvetica fonts, so text is limited to plain ASCII.

const WIDTHS = {
  ' ': 278, '!': 278, '"': 355, '#': 556, $: 556, '%': 889, '&': 667, "'": 191, '(': 333, ')': 333, '*': 389, '+': 584,
  ',': 278, '-': 333, '.': 278, '/': 278, ':': 278, ';': 278, '<': 584, '=': 584, '>': 584, '?': 556, '@': 1015,
  A: 667, B: 667, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722, I: 278, J: 500, K: 667, L: 556, M: 833, N: 722,
  O: 778, P: 667, Q: 778, R: 722, S: 667, T: 611, U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611, '[': 278, '\\': 278,
  ']': 278, '^': 469, _: 556, '`': 333, a: 556, b: 556, c: 500, d: 556, e: 556, f: 278, g: 556, h: 556, i: 222, j: 222,
  k: 500, l: 222, m: 833, n: 556, o: 556, p: 556, q: 556, r: 333, s: 500, t: 278, u: 556, v: 500, w: 722, x: 500,
  y: 500, z: 500, '{': 334, '|': 260, '}': 334, '~': 584,
};

// Helvetica-Bold advance widths (only where they differ from Helvetica)
const BOLD = {
  '!': 333, '"': 474, '&': 722, "'": 238, ':': 333, ';': 333, '?': 611, '@': 975, A: 722, B: 722, J: 556, K: 722,
  L: 611, '[': 333, ']': 333, '^': 584, b: 611, c: 556, d: 611, f: 333, g: 611, h: 611, i: 278, j: 278, k: 556,
  l: 278, m: 889, n: 611, o: 611, p: 611, q: 611, r: 389, s: 556, t: 333, u: 611, v: 556, w: 778, x: 556, y: 556,
  '{': 389, '|': 280, '}': 389,
};

const toAscii = (text) =>
  String(text ?? '')
    .replace(/₹\s?/g, 'Rs. ')
    .replace(/[–—]/g, '-')
    .replace(/×/g, 'x')
    .replace(/…/g, '...')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\x20-\x7E]/g, '?');

const esc = (t) => t.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

const textWidth = (t, size, bold) => {
  let w = 0;
  for (const ch of t) w += (bold ? BOLD[ch] : undefined) ?? WIDTHS[ch] ?? 556;
  return (w / 1000) * size;
};

const wrap = (t, size, maxWidth) => {
  const words = toAscii(t).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  words.forEach((word) => {
    const next = line ? `${line} ${word}` : word;
    if (textWidth(next, size) <= maxWidth || !line) line = next;
    else {
      lines.push(line);
      line = word;
    }
  });
  if (line) lines.push(line);
  return lines;
};

const money = (n) => `Rs. ${Math.round(n).toLocaleString('en-IN')}`;

function buildPdf(ops) {
  const content = ops.join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((o) => {
    pdf += `${String(o).padStart(10, '0')} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return pdf;
}

export function invoicePdf(order, customer = {}) {
  const ops = [];
  const text = (x, y, t, { size = 10, bold = false, color = '0.08 0.13 0.24', align = 'left' } = {}) => {
    const s = toAscii(t);
    const w = textWidth(s, size, bold);
    const tx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
    ops.push(`BT ${color} rg /${bold ? 'F2' : 'F1'} ${size} Tf ${tx.toFixed(2)} ${y.toFixed(2)} Td (${esc(s)}) Tj ET`);
  };
  const line = (x1, y1, x2, y2, color = '0.86 0.89 0.91') => ops.push(`${color} RG 0.8 w ${x1} ${y1} m ${x2} ${y2} l S`);
  const rect = (x, y, w, h, color) => ops.push(`${color} rg ${x} ${y} ${w} ${h} re f`);

  const L = 48;
  const R = 547;

  // Header band
  rect(0, 772, 595, 70, '0.043 0.365 0.388');
  text(L, 800, 'shopease', { size: 24, bold: true, color: '1 1 1' });
  text(R, 806, 'TAX INVOICE', { size: 15, bold: true, color: '1 1 1', align: 'right' });
  text(R, 789, `Invoice INV-${order.id}`, { size: 10, color: '0.86 0.92 0.92', align: 'right' });

  // Seller and invoice facts
  let y = 744;
  text(L, y, 'Sold by', { size: 9, color: '0.4 0.44 0.54' });
  text(L, y - 14, 'ShopEase Retail Pvt. Ltd.', { bold: true });
  text(L, y - 28, '3rd Floor, Indiqube Orion, 24th Main Road, HSR Layout');
  text(L, y - 41, 'Bengaluru, Karnataka 560102');
  text(L, y - 54, 'CIN U52100KA2021PTC145872');

  const facts = [
    ['Order ID', order.id],
    ['Order date', new Date(`${order.date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })],
    ['Payment', order.payment || '-'],
    ['Status', order.status || '-'],
  ];
  facts.forEach(([k, v], i) => {
    text(380, y - i * 14, `${k}:`, { size: 9.5, color: '0.4 0.44 0.54' });
    text(R, y - i * 14, v, { size: 9.5, bold: true, align: 'right' });
  });

  y -= 84;
  line(L, y, R, y);
  y -= 20;
  text(L, y, 'Billed to', { size: 9, color: '0.4 0.44 0.54' });
  text(300, y, 'Ship to', { size: 9, color: '0.4 0.44 0.54' });
  text(L, y - 14, customer.name || 'ShopEase customer', { bold: true });
  if (customer.email) text(L, y - 28, customer.email);
  if (customer.phone) text(L, y - 41, `+91 ${customer.phone}`);
  text(300, y - 14, order.address || '-', { bold: true });

  // Items table
  y -= 70;
  rect(L, y - 6, R - L, 22, '0.93 0.95 0.95');
  const cols = { n: L + 8, item: L + 30, qty: 370, unit: 460, amt: R - 8 };
  text(cols.n, y, '#', { size: 9, bold: true });
  text(cols.item, y, 'Item', { size: 9, bold: true });
  text(cols.qty, y, 'Qty', { size: 9, bold: true, align: 'right' });
  text(cols.unit, y, 'Unit price', { size: 9, bold: true, align: 'right' });
  text(cols.amt, y, 'Amount', { size: 9, bold: true, align: 'right' });
  y -= 24;

  const items = order.items || [];
  let itemsTotal = 0;
  items.forEach((it, i) => {
    const lines = wrap(it.name, 9.5, 300).slice(0, 3);
    const variant = [it.size && `Size ${it.size}`, it.color && `Colour ${it.color}`].filter(Boolean).join(', ');
    if (variant) lines.push(variant);
    const amount = it.price * it.qty;
    itemsTotal += amount;
    text(cols.n, y, String(i + 1), { size: 9.5 });
    lines.forEach((l, li) => text(cols.item, y - li * 12, l, { size: li === lines.length - 1 && variant ? 8.5 : 9.5, color: li === lines.length - 1 && variant ? '0.4 0.44 0.54' : '0.08 0.13 0.24' }));
    text(cols.qty, y, String(it.qty), { size: 9.5, align: 'right' });
    text(cols.unit, y, money(it.price), { size: 9.5, align: 'right' });
    text(cols.amt, y, money(amount), { size: 9.5, bold: true, align: 'right' });
    y -= Math.max(1, lines.length) * 12 + 10;
    line(L, y + 4, R, y + 4, '0.92 0.94 0.95');
    y -= 8;
  });

  // Totals
  y -= 6;
  const diff = Math.round((order.total || 0) - itemsTotal);
  const rows = [['Items total', money(itemsTotal)]];
  if (diff > 0) rows.push(['Delivery charges', money(diff)]);
  if (diff < 0) rows.push(['Discounts', `- ${money(-diff)}`]);
  rows.forEach(([k, v]) => {
    text(400, y, k, { size: 10, color: '0.24 0.29 0.4' });
    text(R, y, v, { size: 10, align: 'right' });
    y -= 16;
  });
  line(380, y + 6, R, y + 6);
  y -= 12;
  text(400, y, 'Grand total', { size: 12, bold: true });
  text(R, y, money(order.total || 0), { size: 12, bold: true, align: 'right' });
  text(R, y - 14, 'Inclusive of all taxes', { size: 8.5, color: '0.4 0.44 0.54', align: 'right' });

  if (order.status === 'Cancelled') {
    text(L, y, 'Order cancelled. The full amount was refunded to the original payment method.', { size: 9, bold: true, color: '0.78 0.16 0.16' });
  }

  // Footer
  line(L, 92, R, 92);
  text(L, 74, 'Thank you for shopping with ShopEase. Need help? care@shopease.in or 1800 123 4567 (toll-free).', { size: 9, color: '0.24 0.29 0.4' });
  text(L, 60, 'This invoice was generated by the ShopEase demo store for practice purposes. No real payment was taken.', { size: 8, color: '0.4 0.44 0.54' });

  return buildPdf(ops);
}

export function downloadInvoice(order, customer) {
  const pdf = invoicePdf(order, customer);
  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i += 1) bytes[i] = pdf.charCodeAt(i) & 0xff;
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ShopEase-Invoice-${order.id}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

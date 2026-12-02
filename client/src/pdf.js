// The browser draws the Tamil text on a canvas (so letters join correctly),
// then each page image is placed into an A4 PDF.
import { PDFDocument } from 'pdf-lib';
import { money, tamilDate, tamilDay, totals } from './utils.js';

const W = 1240, H = 1754, M = 60, SCALE = 2, PER_PAGE = 12;
const FONT = "'Mukta Malar', 'Noto Sans Tamil', 'Latha', FreeSans, sans-serif";
export const COLUMNS = [
  { key: 'nameTamil', title: 'பெயர்', color: '#6a2c91', tint: '#f4ecf8', w: 320 },
  { key: 'principal', title: 'அசல்', color: '#0b5cab', tint: '#e9f2fc', w: 200 },
  { key: 'monthly', title: 'மாத வட்டி', color: '#0f7b45', tint: '#e8f6ee', w: 190 },
  { key: 'yearly', title: 'ஆண்டு வட்டி', color: '#b45309', tint: '#fdf1e3', w: 190 },
  { key: 'total', title: 'மொத்தம்', color: '#b3123f', tint: '#fcebf0', w: 220 },
];

const loadImage = (src) => new Promise((ok, fail) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = fail;
  img.src = src;
});

// Draw text, shrinking the size until it fits so nothing is cut off
function text(ctx, str, x, y, { size = 26, weight = 800, color = '#222', align = 'center', max = W - 2 * M, font = FONT } = {}) {
  do { ctx.font = `${weight} ${size}px ${font}`; size -= 1; } while (ctx.measureText(str).width > max && size > 10);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

const box = (ctx, x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };

function drawPage(rows, logo, page, pages, grand) {
  const canvas = document.createElement('canvas');
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const ctx = canvas.getContext('2d');
  ctx.scale(SCALE, SCALE);
  box(ctx, 0, 0, W, H, '#fffdf7');
  ctx.strokeStyle = '#c99a2e';
  ctx.lineWidth = 4; ctx.strokeRect(22, 22, W - 44, H - 44);
  ctx.lineWidth = 1; ctx.strokeRect(32, 32, W - 64, H - 64);

  box(ctx, M, M, W - 2 * M, 200, '#0c2c5c');
  ctx.drawImage(logo, M + 18, M + 14, 176, 171);
  const cx = M + 200 + (W - 2 * M - 200) / 2;
  text(ctx, 'அடைக்கல மாதா ஆலயம்', cx, M + 70, { size: 54, color: '#ffd770', max: 880 });
  text(ctx, 'ராமுடையான்பட்டி', cx, M + 142, { size: 36, color: '#ffffff' });

  text(ctx, 'வட்டிக் கணக்கு அறிக்கை', W / 2, 320, { size: 40, color: '#0c2c5c' });
  text(ctx, `தேதி: ${tamilDate()}`, M, 385, { size: 28, align: 'left' });
  text(ctx, `கிழமை: ${tamilDay()}`, W - M, 385, { size: 28, align: 'right' });

  const left = (W - COLUMNS.reduce((s, c) => s + c.w, 0)) / 2;
  let y = 425;
  const row = (h, draw) => {
    let x = left;
    COLUMNS.forEach((c) => {
      draw(c, x, y);
      ctx.strokeStyle = '#d9c690';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, c.w, h);
      x += c.w;
    });
    y += h;
  };
  row(72, (c, x) => {
    box(ctx, x, y, c.w, 72, c.color);
    text(ctx, c.title, x + c.w / 2, y + 36, { size: 30, color: '#fff', max: c.w - 20 });
  });
  rows.forEach((r) => row(70, (c, x) => {
    box(ctx, x, y, c.w, 70, c.tint);
    const value = typeof r[c.key] === 'number' ? money(r[c.key]) : r[c.key];
    text(ctx, value, x + c.w / 2, y + 35, { size: 28, color: c.color, max: c.w - 20 });
  }));

  // separate box at the end: everyone's money added together
  if (grand) {
    y += 30;
    box(ctx, left, y, W - 2 * left, 60, '#0c2c5c');
    text(ctx, `அனைவரின் மொத்தக் கணக்கு (${grand.count} பதிவுகள்)`, W / 2, y + 30, { size: 30, color: '#ffd770' });
    const w = (W - 2 * left) / 4;
    COLUMNS.slice(1).forEach((c, i) => {
      const x = left + i * w;
      box(ctx, x, y + 60, w, 110, c.tint);
      ctx.strokeRect(x, y + 60, w, 110);
      text(ctx, c.title, x + w / 2, y + 90, { size: 24, color: c.color, max: w - 20 });
      text(ctx, money(grand[c.key]), x + w / 2, y + 137, { size: 36, color: c.color, max: w - 20 });
    });
  }

  if (page === pages) {
    text(ctx, 'கையொப்பம்: ______________________', W - M, H - 170, { size: 26, align: 'right' });
  }
  text(ctx, 'அடைக்கல மாதாவே, எங்களுக்காக வேண்டிக்கொள்ளும்', W / 2, H - 105, { size: 28, color: '#0c2c5c' });
  text(ctx, `பக்கம் ${page} / ${pages}`, W / 2, H - 60, { size: 20, weight: 600, color: '#666' });
  return canvas;
}

export async function downloadPdf(records) {
  // make sure the Tamil font has arrived before drawing
  await Promise.all(["600 28px 'Mukta Malar'", "800 28px 'Mukta Malar'", "800 28px 'Noto Serif Tamil'"].map((f) => document.fonts.load(f, 'அ₹1'))).catch(() => {});
  const logo = await loadImage('/logo.png');
  const pages = Math.ceil(records.length / PER_PAGE);
  const pdf = await PDFDocument.create();
  pdf.setTitle('வட்டிக் கணக்கு அறிக்கை', { showInWindowTitleBar: true });
  for (let i = 0; i < pages; i++) {
    const grand = i === pages - 1 ? { ...totals(records), count: records.length } : null;
    const canvas = drawPage(records.slice(i * PER_PAGE, (i + 1) * PER_PAGE), logo, i + 1, pages, grand);
    const png = await pdf.embedPng(canvas.toDataURL('image/png'));
    pdf.addPage([595.28, 841.89]).drawImage(png, { x: 0, y: 0, width: 595.28, height: 841.89 });
  }
  const url = URL.createObjectURL(new Blob([await pdf.save()], { type: 'application/pdf' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `வட்டி-கணக்கு-${new Date().toLocaleDateString('en-CA')}.pdf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

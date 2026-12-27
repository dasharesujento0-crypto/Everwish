import qrcode from 'qrcode-generator';

// Draws a QR code (black on white, with the quiet border scanners need).
export function drawQr(c, text, x, y, size) {
  const qr = qrcode(0, 'M');
  qr.addData(text); qr.make();
  const n = qr.getModuleCount(), cell = Math.floor(size / (n + 8)), off = Math.floor((size - cell * n) / 2);
  c.fillStyle = '#fff'; c.fillRect(x, y, size, size);
  c.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qr.isDark(r, k)) c.fillRect(x + off + k * cell, y + off + r * cell, cell, cell);
}

export function qrUrl(text) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 800, height: 800 });
  drawQr(canvas.getContext('2d'), text, 0, 0, 800);
  return canvas.toDataURL('image/png');
}

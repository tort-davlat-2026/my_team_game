// 3×5 raqamlar Phaser Graphics qatlamida chiziladi.
const glyphs = {
  0: [7,5,5,5,7], 1: [2,6,2,2,7], 2: [7,1,7,4,7], 3: [7,1,7,1,7],
  4: [5,5,7,1,1], 5: [7,4,7,1,7], 6: [7,4,7,5,7], 7: [7,1,2,2,2],
  8: [7,5,7,5,7], 9: [7,5,7,1,7], '%': [5,1,2,4,5],
};

export function drawStatusBar(g, center, bottom, width, height, ratio, color, bg) {
  const value = Math.max(0, Math.min(1, ratio));
  const label = (value === 1 ? 100 : Math.floor(value * 100)) + '%';
  const w = Math.max(34, Math.round(width));
  const x = Math.round(center - w / 2);
  const y = Math.round(bottom - height);
  g.fillStyle(bg, 0.96);
  g.fillRect(x - 2, y - 13, w + 4, height + 15);
  g.fillStyle(0x38465b, 1);
  g.fillRect(x, y, w, height);
  g.fillStyle(color, 1);
  g.fillRect(x, y, Math.round(w * value), height);
  let left = Math.round(center) - label.length * 4 + 1;
  g.fillStyle(0xffffff, 1);
  for (const char of label) {
    const rows = glyphs[char];
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 3; col++) {
        if (rows[row] & (4 >> col)) g.fillRect(left + col * 2, y - 12 + row * 2, 2, 2);
      }
    }
    left += 8;
  }
}

export function drawVeterancy(g, x, y, level) {
  for (let i = 0; i < level; i++) {
    const top = y - i * 5;
    g.lineStyle(4, 0x171e25, 0.95);
    g.lineBetween(x - 4, top + 3, x, top);
    g.lineBetween(x, top, x + 4, top + 3);
    g.lineStyle(2, 0xffd36a, 1);
    g.lineBetween(x - 4, top + 3, x, top);
    g.lineBetween(x, top, x + 4, top + 3);
  }
}

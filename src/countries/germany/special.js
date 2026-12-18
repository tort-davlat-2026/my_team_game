export function drawSpecial(g, colors) {
  g.fillStyle(colors.secondary, 1);
  g.fillRect(-14, -10, 24, 20);
  for (const y of [-10, 6]) {
    g.fillStyle(0x111920, 1);
    g.fillRect(-15, y, 27, 4);
  }
  g.fillStyle(0x88959c, 1);
  g.fillRect(-9, -6, 14, 12);
  g.fillStyle(colors.primary, 1);
  for (const y of [-4, 2]) g.fillRect(-4, y, 20, 2);
}

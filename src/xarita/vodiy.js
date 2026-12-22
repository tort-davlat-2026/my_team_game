// "Sakkiz ko'prik" — 256×256 xaritaning shimoli-g'arbiy choragi.
// Yo'l koordinatalari plitka chegarasidan hisoblanadi. Yo'l osti oddiy
// o'tligicha qoladi: qurilish, guruh tezligi va kema qoidalari o'zgarmaydi.
export function valleyPlan({ half, origin, baseSize, crossings, riverReach, plateau, shift, ruinCount }) {
  if (half !== 128 || origin !== 6 || baseSize !== 24 || plateau || riverReach > 11 ||
      crossings.length !== 2 || crossings[0] !== 38 || crossings[1] !== 73) return null;

  const roads = [];
  const road = (points, dirt = false) => roads.push({ points, dirt });
  const pair = (points, dirt) => {
    road(points, dirt);
    road(points.map(([x, y]) => [y, x]), dirt);
  };
  pair([[18, 18], [38, 18], [58, 38], [half, 38]]);
  pair([[73, 73], [half, 73]]);
  road([[18, 18], [36, 36], [36, 46], [63, 73], [73, 73], [102, 102]]);
  pair([[102, 102], [110, 94], [110, 73]], true);
  pair([[68, 38], [68, 55], [73, 60], [73, 73]], true);
  road([[18, 28], [14, 32], [11, 32]], true);
  road([[30, 18], [30, 12]], true);
  road([[36, 44], [41, 44]], true);
  if (shift) {
    // Beshinchi davlatga alohida chiqish. Boshqa uch chorakda takrorlanmaydi.
    roads.push({ points: [[shift + 18, 15], [shift + 18, 38]], north: true });
    roads.push({ points: [[shift + 18, 27], [shift + 13, 32], [shift + 11, 32]], north: true, dirt: true });
  }

  // Yo'l va yelkasiga tasodifiy to'siq tushmasligi uchun bir martalik niqob.
  const clear = new Uint8Array(half * half);
  for (const { points, dirt } of roads) {
    const r = dirt ? 2 : 3;
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1];
      const dx = points[i][0] - x;
      const dy = points[i][1] - y;
      const steps = Math.max(Math.abs(dx), Math.abs(dy));
      for (let k = 0; k <= steps; k++) {
        const cx = Math.round(x + dx * k / steps);
        const cy = Math.round(y + dy * k / steps);
        for (let row = cy - r; row < cy + r; row++) {
          clear.fill(1, row * half + cx - r, row * half + Math.min(half, cx + r));
        }
      }
    }
  }
  const fullRoads = [];
  for (const { points, dirt, north } of roads) {
    for (const [mx, my] of [[false, false], [true, false], [false, true], [true, true]]) {
      if (north && (mx || my)) continue;
      fullRoads.push({
        dirt: Boolean(dirt),
        points: points.map(([x, y]) => [mx ? half * 2 - x : x, my ? half * 2 - y : y]),
      });
    }
  }
  // Ko'priklar, chorraha va ko'l atrofi.
  const sites = [
    [103, 32, 'relay'], [32, 103, 'relay'], [104, 67, 'garage'], [67, 104, 'garage'],
    [83, 77, 'ruin'], [77, 65, 'relay'], [65, 77, 'garage'],
    [104, 88, 'ruin'], [88, 104, 'ruin'], [95, 101, 'relay'],
    [90, 77, 'garage'], [77, 87, 'ruin'],
  ].slice(0, ruinCount).map(([x, y, style]) => ({
    x, y, style, w: style === 'relay' ? 2 : 3, h: style === 'garage' ? 2 : 3,
  }));
  // Kirish va chiqish uchun bino atrofida bir plitkalik ochiq halqa qoldiramiz.
  for (const { x, y, w, h } of sites) {
    for (let row = y - 1; row <= y + h; row++) {
      clear.fill(1, row * half + x - 1, row * half + x + w + 1);
    }
  }
  return { clear, roads: fullRoads, sites };
}

// Bir-biriga tutashgan qoyalar o'rtasida yon yo'laklar qoladi.
export function valleyRidges(rng, place) {
  for (const [x, y, dx, dy] of [[42, 8, 17, 9], [17, 49, 8, 16], [45, 84, 14, 13],
    [82, 46, 14, 12], [81, 111, 10, 3], [12, 85, 9, 19]]) {
    const length = Math.max(dx, dy);
    const offset = rng.int(-2, 2);
    for (let i = 0; i <= length; i++) {
      const cx = Math.round(x + dx * i / length);
      const cy = Math.round(y + dy * i / length) + offset;
      const r = 1 + Math.sin(Math.PI * i / length) * 1.6 + rng.int(0, 7) / 10;
      for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) {
        if (u * u + v * v < r * r) place(cx + u, cy + v);
      }
    }
  }
}

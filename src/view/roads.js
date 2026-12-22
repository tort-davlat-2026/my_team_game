// Bitta reja uch joyda ishlatiladi: yer teksturasi, 2D ko'rinish va radar.
export function drawRoadLines(g, roads, scale, radar = false) {
  for (const { points, dirt } of roads ?? []) {
    const width = radar ? Math.max(0.8, scale * (dirt ? 1 : 2)) : scale * (dirt ? 1.55 : 3.2);
    g.lineStyle(width, radar ? 0xe5d5ad : dirt ? 0x94734d : 0x514f48, dirt ? 0.52 : 0.84);
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1];
      const [u, v] = points[i];
      g.lineBetween(x * scale, y * scale, u * scale, v * scale);
    }
  }
}

export function paintRoads(c, world, px) {
  if (!world.roads?.length) return;
  c.save();
  c.scale(px, px);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const asphalt = new Path2D();
  const gravel = new Path2D();
  for (const { points, dirt } of world.roads) {
    const path = dirt ? gravel : asphalt;
    path.moveTo(...points[0]);
    for (const p of points.slice(1)) path.lineTo(...p);
  }
  const stroke = (path, width, color) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke(path);
  };
  // Qumli chetlar, ikki g'ildirak izi va o'rtadagi quruq tuproq.
  stroke(gravel, 2.1, '#70563b47');
  stroke(gravel, 1.65, '#c5a17691');
  stroke(gravel, 1.08, '#64432469');
  stroke(gravel, 0.72, '#b69a71c9');
  stroke(asphalt, 4.35, '#604b3838');
  stroke(asphalt, 3.95, '#a5906ab0');
  stroke(asphalt, 3.52, '#393833bf');
  stroke(asphalt, 3.36, '#d3c8a6db');
  stroke(asphalt, 3.2, '#474847');
  stroke(asphalt, 2.75, '#655e546e');
  stroke(asphalt, 2.35, '#35363252');
  stroke(asphalt, 2.02, '#585650');
  stroke(asphalt, 1.25, '#43433f');
  stroke(asphalt, 0.94, '#53514b');
  c.lineCap = 'butt';
  c.setLineDash([0.86, 0.68]);
  stroke(asphalt, 0.105, '#e5d4a3');
  c.setLineDash([]);
  // Parchali yamoq va toshlar. Kadrma-kadr chizilmaydi.
  for (const { points, dirt } of world.roads) {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1];
      const dx = points[i][0] - x;
      const dy = points[i][1] - y;
      const length = Math.hypot(dx, dy);
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(dy, dx));
      for (let j = 1; j < length * 9; j++) {
        const h = Math.imul(j + x * 41 + y * 31, 0x5bd1e995) >>> 0;
        c.fillStyle = h & 1 ? '#211e191f' : '#dacda515';
        c.fillRect(j / 9, ((h >>> 16) / 65536 - 0.5) * (dirt ? 2 : 4), 0.07 + (h % 29) / 100, 0.085);
      }
      c.restore();
    }
  }
  c.restore();
}

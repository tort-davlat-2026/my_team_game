// Ikki qanotli mudofaa. Markazda texnika uchun ochiq yo'lak.
const walls = [];
// Ikkita qanot orasida to'rt plitkali yo'lak.
for (const mirror of [false, true]) {
  const x = n => mirror ? 23 - n : n;
  for (let i = 0; i < 8; i++) walls.push([x(2 + i), 19], [x(2), 11 + i]);
  for (let i = 0; i < 4; i++) walls.push([x(2 + i), 3]);
}
export default {
  buildings: [
    { type: 'hq', tx: 10, ty: 5 },
    { type: 'barracks', tx: 4, ty: 10 },
    { type: 'tower', tx: 7, ty: 16 },
    { type: 'tower', tx: 15, ty: 16 },
  ],
  walls,
  decor: [
    { kind: 'helipad', tx: 16, ty: 5, w: 3, h: 3 },
    ...[5, 6, 16, 17].map(tx => ({ kind: 'crates', tx, ty: 8 })),
    ...[7, 15].flatMap(tx => [
      { kind: 'emblemPole', tx: tx + 1, ty: 9 },
      { kind: 'sandbags', tx, ty: 14, w: 2 },
      { kind: 'sandbags', tx: tx - 1, ty: 18, w: 4 },
    ]),
  ],
};

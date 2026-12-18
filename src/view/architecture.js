// Har zona o'zining qo'shimcha me'moriy qismlarini berishi mumkin.
// x va z bino markazidan, kenglik va chuqurlik bino o'lchamiga nisbatan.
// Balandlik plitkada. Bir xil chizma 2D va 3D ko'rinishda ishlaydi.
const styles = {
  usa: [[-0.39, -0.36, 0.17, 0.19, 0.64], [0.39, -0.36, 0.17, 0.19, 0.64]],
  russia: [[-0.42, 0, 0.13, 0.86, 0.52], [0.42, 0, 0.13, 0.86, 0.52]],
  britain: [-0.41, -0.21, 0, 0.21, 0.41].map(x => [x, -0.42, 0.14, 0.13, 0.74]),
  uzbekistan: [[-0.4, 0.32, 0.15, 0.15, 0.86], [0.4, 0.32, 0.15, 0.15, 0.86], [0, -0.4, 0.52, 0.12, 0.48]],
};

export function facade(owner, zona, type) {
  const custom = zona?.architecture;
  return custom?.[type] ?? custom?.default ?? styles[owner] ?? [];
}

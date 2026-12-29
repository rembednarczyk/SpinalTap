const v = (x, y, z) => ({ x, y, z });
export const C = {
  k10: { oko: v(315.3, .95, -83.8), cel: v(314.6, 14.2, -94), fov: 44 },
  k40: { oko: v(284, .95, -74), cel: v(314.5, 13, -94), fov: 24 },
  dach: { oko: v(322, 17.4, -73.4), cel: v(315, 14.8, -94), fov: 34 },
  // przelot: z deptaka spod kliniki, 10, 40 i 80 m od jego środka, i z dachu kliniki
  l10: { oko: v(306, .95, -78), cel: v(316, 12.5, -86.5), fov: 72 },
  l40: { oko: v(276, .95, -80), cel: v(315, 12.5, -86), fov: 40 },
  l80: { oko: v(238, .95, -72), cel: v(314, 12.5, -86), fov: 26 },
  ld: { oko: v(309, 21, -66), cel: v(316, 11.5, -86), fov: 62 },
  front: { oko: v(330, .95, -78.5), cel: v(315, 9.5, -92), fov: 62 },
  bruk: { oko: v(300, 1.6, -80), cel: v(318, 2.5, -86.5), fov: 56 },
};

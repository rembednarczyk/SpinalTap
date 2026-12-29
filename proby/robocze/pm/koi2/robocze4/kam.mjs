const v = (x, y, z) => ({ x, y, z });
export const C = {
  kl: { oko: v(322, 1.7, -76), cel: v(312, 13, -88), fov: 65 },
  g30: { oko: v(284, 2.6, -82), cel: v(312, 9, -86), fov: 50 },
  zbl: { oko: v(300, 1.7, -78), cel: v(306, 15, -84), fov: 50 },
  k10: { oko: v(315.3, .95, -83.8), cel: v(314.6, 14.2, -94), fov: 44 },
  k40: { oko: v(284, .95, -74), cel: v(314.5, 13, -94), fov: 24 },
  dach: { oko: v(322, 17.4, -73.4), cel: v(315, 14.8, -94), fov: 34 },
  // przelot: z deptaka spod kliniki, 10, 40 i 80 m od jego środka, i z dachu kliniki
  l10: { oko: v(306, .95, -78), cel: v(316, 12.5, -86.5), fov: 72 },
  l40: { oko: v(276, .95, -80), cel: v(315, 12.5, -86), fov: 40 },
  l80: { oko: v(238, .95, -72), cel: v(312, 12.5, -86), fov: 22 },
  // drugie miejsce w poprzek deptaka i zwykły kąt gry; dalej: poświata pod przelotem i bok ryby z 40 m
  l80b: { oko: v(238, 1.6, -67), cel: v(312, 12.5, -85), fov: 22 },
  l80g: { oko: v(238, 1.6, -67), cel: v(312, 11, -85), fov: 50 },
  pod: { oko: v(309, 1.7, -76.5), cel: v(320, 1.5, -89), fov: 70 },
  // filmy drugiej rundy: z deptaka 35 m na zachód i z dachu kliniki
  f3: { oko: v(280, 1.7, -81), cel: v(311, 13.6, -86), fov: 52 },
  f4: { oko: v(300, 19.5, -69.5), cel: v(310, 12, -87), fov: 72 },
  l10r: { oko: v(311, .95, -80), cel: v(298, 12.5, -84), fov: 76 },
  ld: { oko: v(309, 21, -66), cel: v(316, 11.5, -86), fov: 62 },
  fd: { oko: v(293, 1.1, -76.5), cel: v(314, 11.8, -87.5), fov: 66 },
  fr: { oko: v(300, 19.5, -69.5), cel: v(313.5, 11.8, -87), fov: 66 },
  fg: { oko: v(286, 1.1, -86), cel: v(310, 10.8, -87), fov: 62 },
  fh: { oko: v(334, 1.1, -87), cel: v(314, 11, -86.5), fov: 66 },
  front: { oko: v(330, .95, -78.5), cel: v(315, 9.5, -92), fov: 62 },
  p50: { oko: v(261, 1.6, -76), cel: v(313, 14.5, -84), fov: 24 },
  p55: { oko: v(256, 1.6, -76), cel: v(313, 14.5, -84), fov: 24 },
  p63: { oko: v(248, 1.6, -76), cel: v(313, 14.5, -84), fov: 24 },
  g45: { oko: v(258, 1.6, -78), cel: v(312, 11, -85), fov: 45 },
  nos: { oko: v(334, 1.1, -87), cel: v(319.6, 14.2, -93.6), fov: 24 },
  bruk: { oko: v(300, 1.6, -80), cel: v(318, 2.5, -86.5), fov: 56 },
};

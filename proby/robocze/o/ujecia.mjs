const M = { x: 346, z: -93, yaw: Math.PI / 2 };
const K = ['hina', 'nao', 'mei', 'kenta', 'ren'];
const rzad = (o = {}, odst = .8) => K.map((cast, i) => ({ cast, bok: (i - 2) * odst, ...o }));
export const UJECIA = {
  przodb: { miejsce: M, kto: [{ cast: 'hina', bok: -.95, obrot: .45 }, { cast: 'nao', bok: -.35, obrot: -.35 }, { cast: 'kenta', bok: .35, obrot: .5 }, { cast: 'ren', bok: 1.05, obrot: -.5 }], oko: [0, 1.4, 2.1], cel: [0, 1.05, 0], fov: 42 },
  biegp: { miejsce: M, kto: rzad(), predkosc: 4.2, kroki: 78, oko: [2.0, 1.4, 3.4], cel: [.15, .95, 0], fov: 38 },
  biegb: { miejsce: M, kto: K.map((cast, i) => ({ cast, bok: 0, wprzod: (i - 2) * 1.15 })), predkosc: 4.2, kroki: 86, oko: [-3.8, 1.35, 0], cel: [0, .95, 0], fov: 32 },
  kucab: { miejsce: M, kto: rzad({ pola: { posture: { prevAmount: 1, amount: 1 } }, obrot: Math.PI / 2 }, 1.05), kroki: 60, oko: [0, 1.35, -3.6], cel: [0, .75, 0], fov: 32 },
  chod10a: { miejsce: M, kto: rzad(), predkosc: 1.4, kroki: 60, oko: [0, 1.6, -8], cel: [0, .95, 0], fov: 50 },
  chod10b: { miejsce: M, kto: rzad(), predkosc: 1.4, kroki: 64, oko: [0, 1.6, -8], cel: [0, .95, 0], fov: 50 },
};

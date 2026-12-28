const M = { x: 346, z: -93, yaw: Math.PI / 2 };
const K = ['hina', 'nao', 'mei', 'kenta', 'ren', 'hana'];
const rzad = (o = {}, odst = .95) => K.map((cast, i) => ({ cast, bok: (i - 2.5) * odst, ...(typeof o === 'function' ? o(i, cast) : o) }));
export const UJECIA = {
  tyl: { miejsce: M, kto: rzad(), oko: [0, 1.35, -4.6], cel: [0, .95, 0], fov: 30 },
  przod: { miejsce: M, kto: rzad({ obrot: -.7 }), oko: [0, 1.35, 4.6], cel: [0, .95, 0], fov: 30 },
  bok: { miejsce: M, kto: rzad({ obrot: Math.PI / 2 }), oko: [0, 1.35, -4.6], cel: [0, .95, 0], fov: 30 },
  chod: { miejsce: M, kto: rzad(), predkosc: 1.4, kroki: 90, oko: [-2.6, 1.35, -4.2], cel: [.1, .9, 0], fov: 31 },
  bieg: { miejsce: M, kto: rzad(), predkosc: 4.2, kroki: 90, oko: [-2.6, 1.35, -4.2], cel: [.1, .9, 0], fov: 31 },
  siad: { miejsce: M, kto: rzad({ robi: 'sit', obrot: .6 }), oko: [0, 1.35, -4.6], cel: [0, .75, 0], fov: 30 },
  kuca: { miejsce: M, kto: rzad({ pola: { posture: { prevAmount: 1, amount: 1 } }, obrot: .9 }), kroki: 60, oko: [0, 1.35, -4.6], cel: [0, .75, 0], fov: 30 },
  pada: { miejsce: M, kto: rzad({ pola: { unconscious: true }, obrot: .6 }, 1.3), kroki: 48, oko: [0, 2.1, -5.4], cel: [0, .5, 0], fov: 32 },
  blisko: { miejsce: M, kto: [{ cast: 'hina', bok: -.75, obrot: .35 }, { cast: 'nao', bok: -.1, obrot: -.3 }, { cast: 'kenta', bok: .65, obrot: .35 }, { cast: 'ren', bok: 1.35, obrot: -.2 }], oko: [.3, 1.25, -1.75], cel: [.3, .98, 0], fov: 50 },
  m10: { miejsce: M, kto: rzad((i) => ({ obrot: i % 2 ? .4 : -.3 })), oko: [0, 1.6, -10], cel: [0, .95, 0], fov: 60 },
  m30: { miejsce: M, kto: rzad((i) => ({ obrot: i % 2 ? .4 : -.3 })), oko: [0, 1.6, -30], cel: [0, .95, 0], fov: 60 },
  tlum: { miejsce: M, kto: Array.from({ length: 24 }, (_, i) => ({ cast: K[i % 5], klucz: K[i % 5] + (i < 5 ? '' : i), bok: (i % 8 - 3.5) * .8 + (i % 3) * .15, wprzod: Math.floor(i / 8) * 1.8, obrot: (i % 3 - 1) * .3 })), predkosc: 1.4, kroki: 40, oko: [0, 1.75, -4.4], cel: [0, 1, 1], fov: 48 },
};

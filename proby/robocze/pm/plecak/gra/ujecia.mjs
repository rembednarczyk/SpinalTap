const M = { x: 352, z: -93, yaw: Math.PI / 2 };
const K = ['hina', 'nao', 'mei', 'kenta', 'ren', 'hana'];
const rzad = (o = {}, odst = 1.05) => K.map((cast, i) => ({ cast, bok: (i - 2.5) * odst, ...(typeof o === 'function' ? o(i, cast) : o) }));
export const UJECIA = {
  tyl: { miejsce: M, kto: rzad(), oko: [0, 1.35, -4.6], cel: [0, .95, 0], fov: 27 },
  przod: { miejsce: M, kto: rzad({ obrot: -.7 }), oko: [0, 1.35, 4.6], cel: [0, .95, 0], fov: 27 },
  bok: { miejsce: M, kto: rzad({ obrot: Math.PI / 2 }), oko: [0, 1.35, -4.6], cel: [0, .95, 0], fov: 27 },
};

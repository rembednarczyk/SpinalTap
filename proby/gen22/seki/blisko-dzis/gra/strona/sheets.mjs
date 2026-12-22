const O = { x: 0, y: 0, z: 0 }; const v = (x, y, z) => ({ x, y, z });
const f = (face, a = 0, d = 0.95, fov = 0.42) => ({ label: "", pos: v(0, 1.6, 1), target: v(0, 1.6, 0), head: { d, a }, fov, who: { heroine: { at: O, activity: "talk" } }, steps: 20, face });
const miny = [{}, { blink: 1 }, { a: 1 }, { i: 1 }, { u: 1 }, { e: 1 }, { o: 1 }];
export const sheets = {
  dzien: { w: 480, h: 480, cols: 4, day: 1, cells: [f({}), f({}, 38), f({}, 88), f({}, 180, 0.8, 0.36)] },
  noc: { w: 480, h: 480, cols: 4, day: 0, cells: [f({}), f({}, 38), f({}, 88), f({}, 180, 0.8, 0.36)] },
  miny: { w: 300, h: 300, cols: 7, day: 1, cells: miny.map((m) => f(m, 0, 0.8, 0.27)) },
};
const b = (a, o, n, d = 1.3) => ({ label: "", pos: v(Math.sin(a * Math.PI / 180) * d, 1.55, Math.cos(a * Math.PI / 180) * d), target: v(0, 1.45, 0), fov: 0.42, who: { heroine: { at: O, ...o } }, steps: n });
sheets.ruch = { w: 360, h: 360, cols: 6, day: 1, cells: [b(90, {}, 20), b(90, { speed: 5.5 }, 14), b(90, { speed: 5.5 }, 20), b(150, { speed: 5.5 }, 17), b(180, { speed: 5.5 }, 23), b(0, { speed: 5.5 }, 26)] };
export const far = [];

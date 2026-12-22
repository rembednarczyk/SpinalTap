const O = { x: 0, y: 0, z: 0 };
const v = (x, y, z) => ({ x, y, z });
const M = (o = {}) => ({ mori: { at: O, ...o } });
const f = (label, face, a = 0, d = 0.95, fov = 0.42) => ({ label, pos: v(0, 1.6, 1), target: v(0, 1.6, 0), head: { d, a }, fov, who: M({ activity: 'talk' }), steps: 20, face });
export const sheets = {
  odleglosci: {},
  twarz: { w: 480, h: 480, cols: 5, day: 1, cells: [f("dzien, przod", {}), f("dzien, 3/4", {}, 38), f("dzien, bok", {}, 88), f("mrugniecie", { blink: 1 }), f("samogloska a", { a: 1 })] },
  noc: { w: 480, h: 480, cols: 2, day: 0, cells: [f("noc, przod", {}), f("noc, 3/4", {}, 38)] },
  rozmowa: { seki: true, w: 960, h: 540, cols: 1, cells: [
    { label: "noc, 1,6 m", pos: v(0, 1.62, 1.6), target: v(0, 1.52, 0), who: M({ activity: "talk" }), steps: 40, face: { a: 0.4 } }] },
};
export const far = [3, 10].map((d) => ({ w: 480, h: 540, cols: 1, day: 1, rw: 1280, rh: 720, crop: Math.round(1900 / d), cells: [{ label: `${d} m, wycinek x${(480 / Math.round(1900 / d)).toFixed(1)}`, pos: v(0.0, 1.5, d), target: v(0, 0.9, 0), who: M({ activity: "talk" }), steps: 20, face: {} }] }));

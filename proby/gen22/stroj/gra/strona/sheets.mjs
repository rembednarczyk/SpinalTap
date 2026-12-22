const O = { x: 0, y: 0, z: 0 }, v = (x, y, z) => ({ x, y, z }), deg = Math.PI / 180;
const around = (a, d, y = 1.1, ty = 0.92) => ({ pos: v(Math.sin(a * deg) * d, y, Math.cos(a * deg) * d), target: v(0, ty, 0) });
export const gar = { bez: {}, hebi: { torso: { tint: "jacket-hebi", attachments: [{ point: "chest", mesh: "jacket-techwear" }] } }, kagami: { torso: { tint: "vest", attachments: [{ point: "chest", mesh: "vest-plate" }] } }, kagamiPelny: { torso: { tint: "vest", attachments: [{ point: "chest", mesh: "vest-plate" }] }, legs: { tint: "kevlar" }, head: { attachments: [{ point: "head", mesh: "helmet" }] } } };
const app = (g = {}, w = {}) => ({ weapons: { primary: null, secondary: "pistol", melee: null, active: "secondary", ...w }, garments: g, implants: [] });
const nic = app({}, { secondary: null, active: "melee" }), kar = app({}, { primary: "rifle", active: "primary" }), pis = app();
const H = (o = {}) => ({ heroine: { at: O, app: nic, ...o } });
const c = (label, a, o, steps = 30, d = 3.1, more = {}) => ({ label, ...around(a, d), fov: 0.62, who: H(o), steps, ...more });
const obr = (day) => ({ w: 400, h: 600, cols: 4, day, cells: [0, 35, 90, 180].map((a, i) => ({ ...c("", a, { activity: "talk" }, i ? 1 : 30), same: i > 0 })) });
const eq = (g, w, dr) => [0, 40, 180].map((a, i) => ({ ...c("", a, { app: app(g, w), drawn: !!dr, activity: dr ? null : "talk" }, i ? 1 : 30, 3.1), same: i > 0 }));
export const sheets = {
  obrot: obr(1), obrotnoc: obr(0),
  ruch: { w: 400, h: 600, cols: 7, day: 1, cells: [c("", 25, {}, 30), c("", 80, { speed: 1.4 }, 25), c("", 200, { speed: 1.4 }, 32), c("", 60, { speed: 5.5 }, 25), c("", 150, { speed: 5.5 }, 31), c("", 40, { crouch: 1 }, 40), c("", 150, { crouch: 1 }, 40)] },
  cel: { w: 400, h: 600, cols: 4, day: 1, cells: [c("", 35, { app: pis, drawn: true, aim: 1 }, 40), c("", 200, { app: pis, drawn: true, aim: 1 }, 40), c("", 40, { app: kar, drawn: true, aim: 1 }, 40), c("", 60, { app: kar, drawn: true, aim: 1, crouch: 1 }, 45)] },
  ekw: { w: 400, h: 600, cols: 9, day: 1, cells: [...eq(gar.hebi), ...eq(gar.kagami), ...eq(gar.kagamiPelny, { primary: "rifle", secondary: "pistol" })] },
  noc: { w: 1280, h: 720, cols: 1, day: 0, cells: [{ label: "", pos: v(0.5, 1.45, 2.3), target: v(0, 1.05, 0), who: H({ activity: "talk" }), steps: 30 }] },
  fpp: { w: 960, h: 540, cols: 2, day: 1, cells: [{ label: "", fpp: true, pos: O, target: O, who: { heroine: { at: O, app: pis, drawn: true } }, steps: 40 }, { label: "", fpp: true, pos: O, target: O, who: { heroine: { at: O, app: app({}, { secondary: null, active: "melee", melee: "baton" }), drawn: true, guard: 1 } }, steps: 40 }] },
  odleglosci: {},
};
export const far = [1, 0].flatMap((day) => [3, 10, 25].map((d) => ({ w: 480, h: 540, cols: 1, day, rw: 1280, rh: 720, crop: Math.round(1900 / d), cells: [{ label: "", pos: v(0.0, 1.5, d), target: v(0, 0.9, 0), who: H({ activity: "talk", yaw: 0.5 }), steps: 20 }] })));

import * as W from "../../ocena-wykonanie/strona/sheets.mjs";
import * as S from "../../../ocena-wykonanie/strona/sheets.mjs";
import * as B from "../../../gra/strona/sheets.mjs";
export const far = B.far;
const v = (x, y, z) => ({ x, y, z }), O = v(0, 0, 0), deg = Math.PI / 180;
const app = (g = {}, w = {}, im = ["arms"]) => ({ weapons: { primary: null, secondary: null, melee: null, active: "melee", ...w }, garments: g, implants: im });
const c = (a, o, steps = 30, d = 3.1, y = 1.1, ty = 0.92, fov = 0.62, tx = 0) => ({ label: "", pos: v(Math.sin(a * deg) * d, y, Math.cos(a * deg) * d), target: v(tx, ty, 0), fov, who: { heroine: { at: O, app: app(), activity: "talk", ...o } }, steps });
const T = (cells, day, w = 500, h = 600) => ({ w, h, cols: cells.length, day, cells });
const Z = (day) => T([c(20, {}, 30, 1.35, 1.35, 1.15), c(-40, {}, 30, 1.35, 1.35, 1.15), c(180, {}, 30, 1.35, 1.5, 1.2), c(180, {}, 30, 0.62, 1.62, 1.42), c(-55, {}, 30, 1.0, 1.1, 0.95, 0.5), c(30, {}, 30, 1.7, 0.6, 0.42)], day);
export const sheets = { ...B.sheets, ...S.sheets, ...W.sheets, zd: Z(1), zn: Z(0),
  mini: { w: 400, h: 600, cols: 6, day: 1, cells: [c(0, {}), c(35, {}), c(180, {})] }, mininoc: { w: 400, h: 600, cols: 6, day: 0, cells: [c(0, {}), c(35, {}), c(180, {})] },
  obrotw: { w: 400, h: 600, cols: 4, day: 1, cells: [c(0, {}), c(35, {}), c(-90, {}), c(180, {})] }, obrotwn: { w: 400, h: 600, cols: 4, day: 0, cells: [c(0, {}), c(35, {}), c(-90, {}), c(180, {})] } ,
  biegy: { w: 300, h: 420, cols: 12, day: 1, cells: [16, 19, 22, 25, 28, 31].flatMap((n) => [c(90, { speed: 5.5, activity: null }, n, 2.3, 1.0, 0.75), c(-90, { speed: 5.5, activity: null }, n, 2.3, 1.0, 0.75)]) },
  chodn: { w: 400, h: 600, cols: 6, day: 0, cells: [25, 30].flatMap((n) => [c(80, { speed: 1.4, activity: null }, n), c(200, { speed: 1.4, activity: null }, n), c(20, { speed: 1.4, activity: null }, n)]) },
  twd: { w: 480, h: 480, cols: 5, day: 1, cells: [0, 35, -40, -90, 180].map((a) => ({ ...c(a, {}, 30, 0.62, 1.52, 1.50) })) },
  twn: { w: 480, h: 480, cols: 5, day: 0, cells: [0, 35, -40, -90, 180].map((a) => ({ ...c(a, {}, 30, 0.62, 1.52, 1.50) })) },
};

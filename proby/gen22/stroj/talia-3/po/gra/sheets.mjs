import * as W from "../../../ostatni-kurs/ocena-wykonanie/strona/sheets.mjs";
import * as S from "../../../ocena-wykonanie/strona/sheets.mjs";
import * as B from "../../../gra/strona/sheets.mjs";
import { PS } from "./kadry.mjs";
import { sheets as OC } from "./sheets-o.mjs";
export const far = B.far;
const v = (x, y, z) => ({ x, y, z }), O = v(0, 0, 0), deg = Math.PI / 180;
const app = (g = {}, w = {}, im = ["arms"]) => ({ weapons: { primary: null, secondary: null, melee: null, active: "melee", ...w }, garments: g, implants: im });
const c = (a, o, steps = 30, d = 3.1, y = 1.1, ty = 0.92, fov = 0.62, tx = 0) => ({ label: "", pos: v(Math.sin(a * deg) * d, y, Math.cos(a * deg) * d), target: v(tx, ty, 0), fov, who: { heroine: { at: O, app: app(), activity: "talk", ...o } }, steps });
const T = (cells, day, w = 500, h = 600) => ({ w, h, cols: cells.length, day, cells });
const Z = (day) => T([c(20, {}, 30, 1.35, 1.35, 1.15), c(-40, {}, 30, 1.35, 1.35, 1.15), c(180, {}, 30, 1.35, 1.5, 1.2), c(180, {}, 30, 0.62, 1.62, 1.42), c(-55, {}, 30, 1.0, 1.1, 0.95, 0.5), c(30, {}, 30, 1.7, 0.6, 0.42)], day);
const w2 = (k, a, o, steps = 30) => ({ ...c(a, {}, steps), who: { [k]: { at: O, activity: "talk", ...o } } });
const NPC = [["kaito", 0], ["kaito", 180], ["mori", 35], ["mori", 180], ["ume", 0], ["ume", 180], ["genzo", 35], ["kurosawa", 180]];
const obsada = (day) => ({ w: 400, h: 600, cols: 8, day, obs: true, cells: NPC.map(([k, a]) => w2(k, a, {})) });
const TL = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ look: 1000 + i * 7919, at: v(-3.15 + i * 0.9, 0, (i % 2) * 0.7), yaw: i % 3 === 0 ? 3.1 : 0.3 * i, speed: i % 2 ? 1.3 : 0 }));
const LU = [{ npc: "civilian" }, { npc: "fixer" }, { enemy: "ganger" }, { enemy: "corpo" }].map((e, i) => ({ ...e, at: v(-1.5 + i, 0, 0), yaw: i % 2 ? 2.6 : 0.3, speed: 0 }));
const grupa = (day, tl) => ({ w: 1200, h: 600, cols: 1, day, cells: [{ label: "", pos: v(0.4, 1.5, 4.6), target: v(0, 0.95, 0), fov: 0.75, who: {}, steps: 26, tlum: tl }] });
export const sheets = { ...PS,
  hel8: { w: 460, h: 460, cols: 8, day: 1, cells: [0, 45, 90, 135, 180, -135, -90, -45].map((a) => ({ ...OC.hel.cells[0], pos: v(Math.sin(a * deg) * 0.85, 1.55, Math.cos(a * deg) * 0.85) })) },
  zgieb: { w: 420, h: 420, cols: 6, day: 1, cells: [16, 19, 22, 25, 28, 31].flatMap((n) => [c(90, { speed: 5.5, activity: null }, n, 1.4, 0.75, 0.55), c(-120, { speed: 5.5, activity: null }, n, 1.4, 0.75, 0.55)]) },
  obsd: obsada(1), obsn: obsada(0), tlumd: grupa(1, TL), tlumn: grupa(0, TL), ludzied: grupa(1, LU), ludzien: grupa(0, LU),
  nogi: { w: 420, h: 560, cols: 8, day: 1, cells: [0, 35, -90, 180].map((a) => c(a, {}, 30, 1.9, 0.8, 0.55)).concat([c(90, {}, 30, 1.9, 0.8, 0.55), c(145, {}, 30, 1.9, 0.8, 0.55), c(90, { crouch: 1, activity: null }, 40, 1.9, 0.7, 0.35), c(-90, { crouch: 1, activity: null }, 40, 1.9, 0.7, 0.35)]) },
  kol: { w: 420, h: 420, cols: 8, day: 1, cells: [c(0, {}, 30, 1.1, 0.6, 0.5), c(-90, {}, 30, 1.1, 0.6, 0.5), c(90, {}, 30, 1.1, 0.6, 0.5), c(180, {}, 30, 1.1, 0.6, 0.5), c(-90, { crouch: 1, activity: null }, 40, 1.4, 0.6, 0.35), c(90, { crouch: 1, activity: null }, 40, 1.4, 0.6, 0.35), c(180, { crouch: 1, activity: null }, 40, 1.7, 0.6, 0.35), c(-60, { activity: "sit" }, 40, 1.4, 0.7, 0.4)] }, ...B.sheets, ...S.sheets, ...W.sheets, zd: Z(1), zn: Z(0),
  mini: { w: 400, h: 600, cols: 6, day: 1, cells: [c(0, {}), c(35, {}), c(180, {})] }, mininoc: { w: 400, h: 600, cols: 6, day: 0, cells: [c(0, {}), c(35, {}), c(180, {})] },
  obrotw: { w: 400, h: 600, cols: 4, day: 1, cells: [c(0, {}), c(35, {}), c(-90, {}), c(180, {})] }, obrotwn: { w: 400, h: 600, cols: 4, day: 0, cells: [c(0, {}), c(35, {}), c(-90, {}), c(180, {})] } ,
  biegy: { w: 300, h: 420, cols: 12, day: 1, cells: [16, 19, 22, 25, 28, 31].flatMap((n) => [c(90, { speed: 5.5, activity: null }, n, 2.3, 1.0, 0.75), c(-90, { speed: 5.5, activity: null }, n, 2.3, 1.0, 0.75)]) },
  biegx: { w: 420, h: 560, cols: 6, day: 1, cells: [90, -90].flatMap((a) => [16, 19, 22, 25, 28, 31].map((n) => c(a, { speed: 5.5, activity: null }, n, 2.9, 1.1, 0.88))) },
  ekz: { w: 480, h: 480, cols: 8, day: 1, cells: [["kagami", 0], ["kagami", -90], ["kagami", 180], ["kagami", 35], ["kagamiPelny", 0], ["kagamiPelny", -90], ["kagamiPelny", 180], ["kagamiPelny", 90]].map(([g, a], i) => c(a, { app: app(B.gar[g]) }, 30, i < 4 ? 1.35 : 0.8, i < 4 ? 1.2 : 1.5, i < 4 ? 1.12 : 1.47)) },
  chodn: { w: 400, h: 600, cols: 6, day: 0, cells: [25, 30].flatMap((n) => [c(80, { speed: 1.4, activity: null }, n), c(200, { speed: 1.4, activity: null }, n), c(20, { speed: 1.4, activity: null }, n)]) },
  twd: { w: 480, h: 480, cols: 5, day: 1, cells: [0, 35, -40, -90, 180].map((a) => ({ ...c(a, {}, 30, 0.62, 1.52, 1.50) })) },
  twn: { w: 480, h: 480, cols: 5, day: 0, cells: [0, 35, -40, -90, 180].map((a) => ({ ...c(a, {}, 30, 0.62, 1.52, 1.50) })) },
  ...OC,
};

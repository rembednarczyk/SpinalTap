import * as W from "../../../ostatni-kurs/ocena-wykonanie/strona/sheets.mjs";
import * as S from "../../../ocena-wykonanie/strona/sheets.mjs";
import * as B from "../../../gra/strona/sheets.mjs";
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
export const sheets = {
  zgieb: { w: 420, h: 420, cols: 6, day: 1, cells: [16, 19, 22, 25, 28, 31].flatMap((n) => [c(90, { speed: 5.5, activity: null }, n, 1.4, 0.75, 0.55), c(-120, { speed: 5.5, activity: null }, n, 1.4, 0.75, 0.55)]) },
  obsd: obsada(1), obsn: obsada(0), tlumd: grupa(1, TL), tlumn: grupa(0, TL), ludzied: grupa(1, LU), ludzien: grupa(0, LU),
  nogi: { w: 420, h: 560, cols: 8, day: 1, cells: [0, 35, -90, 180].map((a) => c(a, {}, 30, 1.9, 0.8, 0.55)).concat([c(90, {}, 30, 1.9, 0.8, 0.55), c(145, {}, 30, 1.9, 0.8, 0.55), c(90, { crouch: 1, activity: null }, 40, 1.9, 0.7, 0.35), c(-90, { crouch: 1, activity: null }, 40, 1.9, 0.7, 0.35)]) },
  kol: { w: 420, h: 420, cols: 8, day: 1, cells: [c(0, {}, 30, 1.1, 0.6, 0.5), c(-90, {}, 30, 1.1, 0.6, 0.5), c(90, {}, 30, 1.1, 0.6, 0.5), c(180, {}, 30, 1.1, 0.6, 0.5), c(-90, { crouch: 1, activity: null }, 40, 1.4, 0.6, 0.35), c(90, { crouch: 1, activity: null }, 40, 1.4, 0.6, 0.35), c(180, { crouch: 1, activity: null }, 40, 1.7, 0.6, 0.35), c(-60, { activity: "sit" }, 40, 1.4, 0.7, 0.4)] }, ...B.sheets, ...S.sheets, ...W.sheets, zd: Z(1), zn: Z(0),
  mini: { w: 400, h: 600, cols: 6, day: 1, cells: [c(0, {}), c(35, {}), c(180, {})] }, mininoc: { w: 400, h: 600, cols: 6, day: 0, cells: [c(0, {}), c(35, {}), c(180, {})] },
  obrotw: { w: 400, h: 600, cols: 4, day: 1, cells: [c(0, {}), c(35, {}), c(-90, {}), c(180, {})] }, obrotwn: { w: 400, h: 600, cols: 4, day: 0, cells: [c(0, {}), c(35, {}), c(-90, {}), c(180, {})] } ,
  biegy: { w: 300, h: 420, cols: 12, day: 1, cells: [16, 19, 22, 25, 28, 31].flatMap((n) => [c(90, { speed: 5.5, activity: null }, n, 2.3, 1.0, 0.75), c(-90, { speed: 5.5, activity: null }, n, 2.3, 1.0, 0.75)]) },
  chodn: { w: 400, h: 600, cols: 6, day: 0, cells: [25, 30].flatMap((n) => [c(80, { speed: 1.4, activity: null }, n), c(200, { speed: 1.4, activity: null }, n), c(20, { speed: 1.4, activity: null }, n)]) },
  twd: { w: 480, h: 480, cols: 5, day: 1, cells: [0, 35, -40, -90, 180].map((a) => ({ ...c(a, {}, 30, 0.62, 1.52, 1.50) })) },
  twn: { w: 480, h: 480, cols: 5, day: 0, cells: [0, 35, -40, -90, 180].map((a) => ({ ...c(a, {}, 30, 0.62, 1.52, 1.50) })) },
};
Object.assign(sheets, (() => {
  const C = (cells, cols, day = 1, w = 420, h = 560) => ({ w, h, cols, day, cells });
  const n8 = [24, 27, 30, 33, 36, 39], b8 = [17, 20, 23, 26, 29, 32];
  const A = [90, -90, 160];
  return {
    ochod: C(A.flatMap((a) => n8.map((n) => c(a, { speed: 1.4, activity: null }, n, 2.3, 1.0, 0.75))), 6),
    obieg: C(A.flatMap((a) => b8.map((n) => c(a, { speed: 5.5, activity: null }, n, 2.3, 1.0, 0.75))), 6),
    okuc: C([0, 45, 90, 135, 180, -135, -90, -45].map((a) => c(a, { crouch: 1, activity: null }, 40, 2.3, 1.0, 0.6)).concat([90, 180].flatMap((a) => [30, 36].map((n) => c(a, { crouch: 1, speed: 1.5, activity: null }, n, 2.3, 1.0, 0.6)))), 4),
    osiad: C([30, 90, 180, -90, -45, 150].map((a) => c(a, { activity: "sit" }, 40, 2.3, 1.0, 0.65)), 6),
    otyl: C([180, 150, -150, 90].map((a) => c(a, {}, 30, 2.6, 1.3, 0.75)), 4, 1, 520, 760),
    otyln: C([180, 150, -150, 90].map((a) => c(a, {}, 30, 2.6, 1.3, 0.75)), 4, 0, 520, 760),
    fppx2: { w: 960, h: 540, cols: 4, day: 1, cells: [[-0.9,{}],[-1.4,{}],[0.9,{}],[1.4,{}],[-1.2,{speed:5.5}],[-1.2,{crouch:1}],[1.2,{speed:5.5}],[1.2,{crouch:1}]].map(([p,o]) => ({ label: "", fpp: true, pos: O, target: O, who: { heroine: { at: O, pitch: p, app: app({}, { secondary: "pistol", active: "secondary" }), drawn: true, ...o } }, steps: 25 })) },
    dlon: C([-90, -60, -150, 0, 90].map((a) => c(a, {}, 30, 0.95, 1.0, 0.86)).concat([-90, -60, -150, 0, 90].map((a) => c(a, { activity: null }, 30, 0.95, 1.0, 0.86))), 5, 1, 480, 480),
    kucz: C([[180, 0.62, 0], [135, 0.62, 0], [-120, 0.6, 0], [60, 0.55, 0], [0, 0.6, 0]].map(([a, ty]) => c(a, { crouch: 1, activity: null }, 40, 1.0, 1.0, ty)).concat([[180], [150], [-90], [30], [-30]].map(([a]) => c(a, { activity: "sit" }, 40, 1.0, 1.0, 0.6))), 5, 1, 480, 480),
    mig: C([0,1,2,3,4,5,6,7].map((i) => ({ ...c(150 + i * 0.15, {}, i ? 0 : 30, 5, 1.4, 0.9, 0.35), same: i > 0 })), 8, 0, 300, 600),
    mzoom: C([c(180, {}, 30, 1.2, 1.1, 0.85), c(135, {}, 30, 1.2, 1.1, 0.85), c(90, {}, 30, 1.2, 1.0, 0.85), c(0, {}, 30, 1.2, 1.0, 0.85), c(160, { speed: 5.5, activity: null }, 20, 1.3, 1.0, 0.75), c(160, { speed: 5.5, activity: null }, 26, 1.3, 1.0, 0.75), c(0, { speed: 5.5, activity: null }, 20, 1.3, 0.9, 0.75), c(150, { crouch: 1, activity: null }, 40, 1.3, 1.0, 0.6)], 4, 1, 640, 640),
    fppd: { w: 960, h: 540, cols: 3, day: 1, cells: [0, -0.8, -1.3].map((p) => ({ label: "", fpp: true, pitch: p, pos: O, target: O, who: { heroine: { at: O, app: app({}, { secondary: "pistol", active: "secondary" }), drawn: true } }, steps: 40 })).concat([0.8, 1.3].map((p) => ({ label: "", fpp: true, pitch: p, pos: O, target: O, who: { heroine: { at: O, app: app({}, { secondary: "pistol", active: "secondary" }), drawn: true } }, steps: 40 }))) },
  };
})());

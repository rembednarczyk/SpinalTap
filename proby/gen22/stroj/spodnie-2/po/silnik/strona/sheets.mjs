import * as S from "/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/ocena-wykonanie/strona/sheets.mjs";
import * as B from "/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/gra/strona/sheets.mjs";
export const far = B.far;
const v = (x, y, z) => ({ x, y, z }), O = v(0, 0, 0), deg = Math.PI / 180, gar = B.gar;
const app = (g = {}, w = {}, im = ["arms"]) => ({ weapons: { primary: null, secondary: null, melee: null, active: "melee", ...w }, garments: g, implants: im });
const c = (a, o, steps = 30, d = 2.3, y = 1.0, ty = 0.75, fov = 0.62, x = {}) => ({ label: "", pos: v(Math.sin(a * deg) * d, y, Math.cos(a * deg) * d), target: v(0, ty, 0), fov, who: { heroine: { at: O, app: app(), ...o } }, steps, ...x });
const T = (cells, cols = cells.length, day = 1, w = 420, h = 560) => ({ w, h, cols, day, cells });
const R = { speed: 5.5 }, sw = (s) => ({ 24: { kind: "melee", strike: s, windup: 0.3, recovery: 0.4 } }), pal = { app: app({}, { melee: "baton" }), drawn: true };
const kick = (g) => ({ bones: [["J_Bip_R_UpperLeg", [1, 0, 0], g], ["J_Bip_R_LowerLeg", [1, 0, 0], 20]] });
export const sheets = { ...B.sheets, ...S.sheets,
  biegx: T([16, 19, 22, 25, 28, 31].map((n) => c(90, R, n)).concat([16, 19, 22, 25, 28, 31].map((n) => c(-90, R, n)), [16, 19, 22, 25, 28, 31].map((n) => c(180, R, n))), 6),
  kucx: T([c(0, { crouch: 1 }, 40), c(90, { crouch: 1 }, 40), c(-90, { crouch: 1 }, 40), c(180, { crouch: 1 }, 40), c(140, { crouch: 1 }, 40, 1.3, .9, .6), c(20, { crouch: 1 }, 40, 1.3, .6, .45)]),
  siadx: T([c(30, { activity: "sit" }, 40), c(90, { activity: "sit" }, 40), c(-90, { activity: "sit" }, 40), c(180, { activity: "sit" }, 40), c(30, { activity: "sit" }, 40, 1.2, 1, .65), c(170, { activity: "sit" }, 40, 1.2, 1, .75)]),
  cios: T([c(40, { drawn: true, guard: 0 }, 33, 2.3, 1, .85, .62, { fx: sw(2) }), c(40, { drawn: true }, 36, 2.3, 1, .85, .62, { fx: sw(2) }), c(-120, { drawn: true }, 34, 2.3, 1, .85, .62, { fx: sw(2) }), c(40, pal, 32, 2.3, 1, .85, .62, { fx: sw(2) }), c(160, pal, 32, 2.3, 1, .85, .62, { fx: sw(2) }), c(40, pal, 36, 2.3, 1, .85, .62, { fx: sw(1) })]),
  kop: T([c(60, {}, 30, 2.5, 1, .8, .62, kick(-90)), c(90, {}, 30, 2.5, 1, .8, .62, kick(-90)), c(-90, {}, 30, 2.5, 1, .8, .62, kick(-90)), c(180, {}, 30, 2.5, 1, .8, .62, kick(-90)), c(0, {}, 30, 2.5, .6, .8, .62, kick(-90)), c(60, {}, 30, 2.5, 1, .8, .62, kick(90))]),
};

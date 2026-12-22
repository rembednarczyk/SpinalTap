import * as B from "/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/gra/strona/sheets.mjs";
const v = (x, y, z) => ({ x, y, z }), O = v(0,0,0), deg = Math.PI/180;
const gar = B.gar;
const app = (g = {}, w = {}, im = []) => ({ weapons: { primary: null, secondary: "pistol", melee: null, active: "secondary", ...w }, garments: g, implants: im });
const nic = app({}, { secondary: null, active: "melee" });
const c = (a, o, steps = 30, d = 3.1, y = 1.1, ty = 0.92, fov = .62) => ({ label: "", pos: v(Math.sin(a*deg)*d, y, Math.cos(a*deg)*d), target: v(0, ty, 0), fov, who: { heroine: { at: O, app: nic, ...o } }, steps });
const S = (cells, cols = cells.length, x = {}) => ({ w: 400, h: 600, cols, day: 1, cells, ...x });
const t = { ...gar };
export const sheets = {
  zblizenia: S([c(20,{activity:"talk"},30,1.35,1.35,1.15), c(-70,{activity:"talk"},30,1.35,1.35,1.15), c(180,{activity:"talk"},30,1.35,1.5,1.2), c(180,{activity:"talk"},30,.8,1.75,1.38), c(30,{activity:"talk"},30,1.35,.9,.75), c(180,{activity:"talk"},30,1.35,.9,.75), c(30,{activity:"talk"},30,1.35,.5,.25), c(150,{activity:"talk"},30,1.35,.5,.25)], 8, { w: 500, h: 600 }),
  bieg: S([18,21,24,27,30,33].flatMap(n=>[c(20,{speed:5.5},n)]).concat([18,21,24,27,30,33].map(n=>c(170,{speed:5.5},n,2.6))), 6),
  kuc: S([c(0,{crouch:1},40,2.2,1,.6), c(90,{crouch:1},40,2.2,1,.6), c(-90,{crouch:1},40,2.2,1,.6), c(180,{crouch:1},40,2.2,1.2,.6), c(20,{crouch:1},40,1.6,.5,.45), c(200,{crouch:1,speed:1.5},36,2.2,1,.6)]),
  siad: S([c(30,{activity:"sit"},40,2.4,1.1,.7), c(90,{activity:"sit"},40,2.4,1.1,.7), c(190,{activity:"sit"},40,2.4,1.1,.7), c(30,{activity:"phone"},40,2.2,1.2,1), c(30,{activity:"carry_box"},40,2.2,1.2,1), c(40,{unconscious:true},60,2.6,1.6,.2), c(30,{dead:true},60,2.6,1.6,.2)]),
  bron: S([c(30,{app:app({}, {melee:"baton",secondary:null,active:"melee"}),drawn:true,guard:1},40,1.9,1.4,1.1), c(200,{app:app({}, {melee:"blade",secondary:"pistol",primary:"rifle",active:"secondary"})},30,1.9,1.4,1.05), c(180,{app:app({}, {primary:"rifle"})},30,1.9,1.4,1.05), c(-70,{app:app({}, {primary:"rifle",melee:"baton"})},30,1.9,1.1,.95), c(35,{app:app({}, {primary:"rifle",active:"primary"}),drawn:true,aim:1},40,1.6,1.4,1.2), c(215,{app:app({}, {primary:"rifle",active:"primary"}),drawn:true,aim:1},40,1.6,1.4,1.2)]),
  wszczepy: S([c(-60,{app:app({}, {secondary:null},["optics","arms"]),activity:"talk"},30,1.2,1.1,.9), c(-120,{app:app({}, {secondary:null},["optics","arms"]),activity:"talk"},30,1.2,1.1,.9), c(-30,{app:app({}, {}, ["optics","arms"]),drawn:true,aim:1},40,1.5,1.4,1.2), c(60,{app:app({}, {}, ["optics","arms"]),drawn:true,aim:1},40,1.5,1.4,1.2)]),
  hebi: S([c(20,{app:app(gar.hebi),activity:"talk"},30,1.4,1.35,1.12), c(180,{app:app(gar.hebi),activity:"talk"},30,1.0,1.6,1.3), c(-80,{app:app(gar.hebi),activity:"talk"},30,1.4,1.2,1.0), c(25,{app:app(gar.hebi),speed:5.5},25,2,1.2,1), c(200,{app:app(gar.hebi),speed:5.5},28,2,1.2,1), c(40,{app:app(gar.hebi),crouch:1},40,2,1,.6), c(35,{app:app(gar.hebi),drawn:true,aim:1},40,1.6,1.4,1.2)]),
  kamiz: S([c(20,{app:app(gar.kagami),activity:"talk"},30,1.4,1.35,1.12), c(180,{app:app(gar.kagami),activity:"talk"},30,1.0,1.6,1.3), c(-80,{app:app(gar.kagami),activity:"talk"},30,1.4,1.2,1.0), c(25,{app:app(gar.kagami),speed:5.5},25,2,1.2,1), c(200,{app:app(gar.kagami),speed:5.5},28,2,1.2,1), c(40,{app:app(gar.kagami),crouch:1},40,2,1,.6), c(35,{app:app(gar.kagami),drawn:true,aim:1},40,1.6,1.4,1.2)]),
  fppx: { w: 960, h: 540, cols: 3, day: 1, cells: [["pistol",{}],["rifle",{primary:"rifle",active:"primary"}],["shotgun",{primary:"shotgun",active:"primary"}],["baton",{secondary:null,melee:"baton",active:"melee"}],["baton+garda",{secondary:null,melee:"baton",active:"melee"},1],["piesci",{secondary:null,active:"melee"},1]].map(([n,w,g])=>({label:n,fpp:true,pos:O,target:O,who:{heroine:{at:O,app:app({},w,["arms"]),drawn:true,guard:g??0}},steps:40})) },
};
export const far = B.far;

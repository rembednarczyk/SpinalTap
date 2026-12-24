import { DRESS_FLAG, type Rgba, hexColor } from "../../mesh-sink";
import { type Edge, LIFT, RIM_LIGHT, dim, edgeLine, tube } from "./crown-parts";
import type { FrontColors } from "./family";
import type { Corner } from "./front";
import type { Crown } from "./story";

/** A capsule's crown (ADR-0143, P3a-2): a parapet patched of steel sheets, and the machines behind it. */

/** A turbine's head: its radius over the roof (m); its top is the crown's own (`Crown.turbine`). */
export const TURBINE = { radius: 0.45 } as const;
/** The tank's radius, how far in its middle stands, its foot and top over the roof (m). */
export const TANK = { radius: 0.95, out: -0.72, y0: 0.85, y1: 2.6 } as const;
/** The vanes' bare steel, whatever the building's metal: dark, they were lost on the night sky. */
const VANES = hexColor("#d3dde4");
/** Between them, a turbine's dark inside: by turns they read as vanes. */
const GAPS = hexColor("#4c5964");
/** The light vanes from under, towards the street, in the light that comes up from it: at night all of a turbine a pavement sees was a dark cap. No darker by day than their steel was, no lamp at night. */
const BELLY = hexColor("#6c7aa8", DRESS_FLAG.lit);
/** The mast by the tank: its top over the roof (m). */
export const MAST = 3.7;

/** The sheets' own colours over the building's metal, by turns: cold, light, rusted, dark. */
export const tints = ({ metal, light }: FrontColors): readonly Rgba[] => [light, metal, hexColor("#94603f"), [metal[0] * 0.8, metal[1] * 0.8, metal[2] * 0.8, metal[3]], hexColor("#8fa0ab")];
/** How high they stand over the roof (m), by turns: low where the machines behind must be seen, high elsewhere. */
const LOW: readonly number[] = [0.2, 0.36, 0.12];
const TALL: readonly number[] = [0.82, 0.56, 0.9, 0.68];

/** A capsule's roof along the front: its sheets, low by the side its machines stand on, and the machines' places, measured from that side. */
export const plantLayout = (e: Edge, c: Crown & { kind: "plant" }) => {
  const long = e.fr.w.length;
  const n = Math.max(3, Math.round(long / 1.3));
  const u = (s: number) => (c.side > 0 ? long - s : s);
  const machines = Math.min(3.9, long / 2);
  return {
    u,
    sheets: Array.from({ length: n }, (_, k) => {
      const [a, b] = [(long * k) / n, (long * (k + 1)) / n];
      return { a, b, y: e.top + (Math.abs((a + b) / 2 - u(0)) < machines ? LOW[k % LOW.length]! : TALL[k % TALL.length]!) };
    }),
    turbines: (c.tank ? [3.15] : [0.7, 1.9, 3.1]).map(u),
    tank: c.tank ? u(1.75) : null,
  };
};

/** A sheet of the parapet, of two plates one over the other where it is tall: a flange between them, two ribs pressed in it, a line of light on its edge, and rust run down the edge of one in three. */
const sheet = (e: Edge, k: number, a: number, b: number, y: number, out: number): void => {
  const { fr, colors, foot } = e;
  const own = tints(colors);
  const high = y - foot;
  const seam = high > 0.9 ? foot + high * (k % 2 ? 0.42 : 0.56) : foot;
  fr.box("roof-sheet", a, b, foot, y, out, own[k % own.length]!, { from: 0.02, faces: "lrt" });
  if (seam > foot) {
    fr.box("roof-sheet", a, b, foot, seam, out + 0.02, own[(k + 2) % own.length]!, { from: out, faces: "t" });
    fr.box("roof-sheet", a, b, seam, seam + 0.07, out + 0.05, colors.dark, { from: out, faces: "b" });
  }
  // On a sheet cut low the cornice stands before them.
  if (high > 0.5) for (const s of [0.36, 0.7]) fr.box("roof-sheet", a + s * (b - a) - 0.05, a + s * (b - a) + 0.05, seam > foot ? seam + 0.07 : foot, y - 0.12, out + LIFT, dim(own[k % own.length]!, 0.55), { from: out, faces: "" });
  if (k % 3 === 1) fr.box("rust", a + 0.18, a + 0.3, Math.max(seam + 0.1, y - 0.75), y - 0.24, out + LIFT, hexColor("#6b3d22"), { from: out, faces: "" });
  edgeLine(fr, a, b, y, out, colors.glow);
};

/** The parapet, low where the machines stand: three turbines, or a tank on its legs and a mast where no tower stands behind. */
export const plant = (e: Edge, c: Crown & { kind: "plant" }): void => {
  const { fr, colors, foot, top } = e;
  const { u, sheets, turbines, tank } = plantLayout(e, c);
  for (const [k, { a, b, y }] of sheets.entries()) {
    const next = sheets[k + 1];
    sheet(e, k, a, b, y, k % 2 ? 0.27 : 0.22);
    if (next) fr.box("roof-sheet", b - 0.05, b + 0.05, foot, Math.min(y, next.y) - 0.06, 0.34, colors.dark, { from: 0.2, faces: "lrt" });
  }
  for (const at of turbines) turbine(e, at, top + 0.1, top + c.turbine);
  if (tank === null) return;
  const { radius: r, out: o } = TANK;
  const [y0, y1] = [top + TANK.y0, top + TANK.y1];
  for (const [s, d] of [[-1, 0.6], [1, 0.6], [-1, -0.6], [1, -0.6]] as const) fr.box("tank", tank + s * 0.62 - 0.07, tank + s * 0.62 + 0.07, top - 0.3, y0, o + d + 0.07, colors.dark, { from: o + d - 0.07, faces: "lrk" });
  tube(fr, "tank", tank, o, r, y0, y1, colors.metal, 10);
  tube(fr, "tank", tank, o, r + 0.05, y1, y1 + 0.42, colors.light, 10, 0);
  for (const y of [y0 + 0.1, y1 - 0.2]) tube(fr, "tank", tank, o, r + 0.04, y, y + 0.1, colors.dark, 10);
  tube(fr, "glow", tank, o, r + 0.03, y0 + 0.9, y0 + 0.97, colors.glow, 10);
  const m = u(0.42);
  fr.box("mast", m - 0.05, m + 0.05, top, top + MAST, 0.05, colors.dark, { from: -0.05, faces: "lrtk" });
  for (const [y, half] of [[1.1, 0.55], [0.7, 0.42], [0.3, 0.28]] as const) fr.box("mast", m - half, m + half, top + MAST - y, top + MAST - y + 0.06, 0.03, colors.dark, { from: -0.03, faces: "tbk" });
};

/** A turbine ventilator: a neck and a head of vanes wider than it. */
const turbine = (e: Edge, u: number, y0: number, y1: number): void => {
  const { fr, colors } = e;
  const { radius: r } = TURBINE;
  const o = -0.1;
  const neck = y0 + 0.36 * (y1 - y0);
  tube(fr, "turbine", u, o, 0.22, y0, neck, colors.dark, 4);
  tube(fr, "turbine", u, o, 0.6 * r, neck, neck + 0.24, VANES, 8, r, (k) => (k % 2 ? GAPS : k === 0 || k === 6 ? BELLY : VANES));
  tube(fr, "turbine", u, o, r, neck + 0.24, y1, VANES, 8, 0, (k) => (k % 2 ? GAPS : VANES));
  // The sky's light along its brim, on the four sides that face the street.
  const at = (k: number, y: number): Corner => [u + (r + LIFT) * Math.sin((Math.PI * k) / 4), y, o + (r + LIFT) * Math.cos((Math.PI * k) / 4)];
  for (let k = -2; k < 2; k++) fr.face([at(k, neck + 0.2), at(k + 1, neck + 0.2), at(k + 1, neck + 0.26), at(k, neck + 0.26)], [Math.sin((Math.PI * (k + 0.5)) / 4), 0, Math.cos((Math.PI * (k + 0.5)) / 4)], RIM_LIGHT);
};

import { frameWallMeta } from "../facade-frame";
import { wallDecoded } from "../door-slots";
import { hexColor } from "../../mesh-sink";
import { SURE, hashes } from "./capsule";
import { tube } from "./crown-parts";
import type { FrontColors } from "./family";
import type { Front } from "./front";
import type { StoryDesign } from "./story";

/** What only the story's own buildings have on their fronts (ADR-0143, P3a-2): the ramen's flue, the window of Neon Koi kept lit. */

/** The kitchen's flue: its radius, how far out its middle stands (past the cornice) and its foot over the ledge (m). */
export const FLUE = { radius: 0.16, out: 0.7, over: 0.75 } as const;

const flueSpan = (fr: Front, over: number) => ({ y0: fr.f.ground + FLUE.over, y1: fr.f.top - fr.f.b.base + over });

/** What the flue holds of the wall: the street's cables and the balconies keep off it, the windows' frames go on behind. */
export const holdFlue = (fr: Front, { u, over }: NonNullable<StoryDesign["flue"]>): void =>
  fr.taken.hold({ what: "flue", u0: u - FLUE.radius, u1: u + FLUE.radius, ...flueSpan(fr, over), from: FLUE.out - FLUE.radius, to: FLUE.out + FLUE.radius });

/** A flue out of the kitchen's wall, up before the cornice and over the roof, on a bracket at every storey; a ring of light under its cowl. */
export const flue = (fr: Front, { u, over }: NonNullable<StoryDesign["flue"]>, colors: FrontColors, lite: boolean): void => {
  const { y0, y1 } = flueSpan(fr, over);
  const { radius: r, out } = FLUE;
  const n = lite ? 4 : 8;
  tube(fr, "flue", u, out, r, y0, y1 - 0.4, colors.light, n);
  tube(fr, "flue", u, out, r + 0.08, y1 - 0.3, y1, colors.dark, n, 0);
  if (lite) return;
  tube(fr, "glow", u, out, r + 0.02, y1 - 0.5, y1 - 0.42, colors.glow, n);
  // Its elbow into the wall, beside the frame of the window there.
  fr.box("flue", u - 0.14, u + 0.03, y0 - 0.02, y0 + 0.24, out, colors.metal);
  for (let y = y0 + 1.6; y < fr.f.eave - fr.f.b.base - 0.8; y += fr.f.storey) {
    fr.box("flue", u - 0.03, u + 0.03, y, y + 0.06, out - r, colors.dark, { faces: "lrtb" });
    tube(fr, "flue", u, out, r + 0.02, y - 0.04, y + 0.1, colors.dark, n);
  }
};

/** Does the shader leave the shop window of bay `c` open and lit at night (`facadeGlass`: its shutter over 0.8), and in pink? */
const openPink = (seed: number, c: number): boolean =>
  hashes(c, Math.fround(seed * 7)).every((h) => h < 0.8 - SURE) && hashes(c, Math.fround(seed * 53)).every((h) => h > 0.66 + SURE && h < 0.82 - SURE);

/** A bay of the shader's own row whose window is open and pink at night: what is drawn on the pane kept lit. */
export const openBay = (seed: number): number => Array.from({ length: 400 }, (_, k) => k + 8).find((c) => openPink(seed, c)) ?? 0;

/** How far before the wall the pane kept lit stands (m): past what a depth buffer confuses from across the street, behind the frames round it. */
export const PANE_OUT = 0.02;

/** The shop window over `u` again, a hair before the wall, painted as another bay whose shutter is up. */
export const openPane = (fr: Front, u: number): void => {
  const g = fr.ground.find((p) => !p.gate && p.u0 < u && p.u1 > u);
  if (!g) return;
  const { seed } = wallDecoded(fr.f, fr.w);
  // The bay of a shop window, its glass the middle nine tenths.
  const wide = fr.ground[1]!.u0 - fr.ground[0]!.u0;
  const shift = (openBay(seed) - Math.floor(u / wide)) * wide;
  const [a, b] = [g.u0 + shift, g.u1 + shift];
  fr.face([[g.u0, g.y0, PANE_OUT], [g.u1, g.y0, PANE_OUT], [g.u1, g.y1, PANE_OUT], [g.u0, g.y1, PANE_OUT]], [0, 0, 1], hexColor(fr.f.style.plaster), { uv: [[a, g.y0], [b, g.y0], [b, g.y1], [a, g.y1]], meta: frameWallMeta(fr.f, fr.w) });
  fr.keep("pane", g.u0, g.u1, g.y0, g.y1, 0, PANE_OUT);
};

import { EAVES, WORN_SPOTS } from "../../../npr/worn-mark";
import type { FacadeFrame, Wall } from "../facade-frame";
import { drainpipes } from "../wall-clutter";
import { wallState } from "./state";
import type { WallGrid } from "./window-grid";

/** A place without plaster on a front of 2077: its bounds on the wall, over the ground floor's foot (m). */
export interface Spot {
  readonly u0: number;
  readonly u1: number;
  readonly y0: number;
  readonly y1: number;
}

/** The broad places of a bare house, as `wearBroad` has them; pane = the window's foot and head over its floor (m), at = metres in from the end they begin at. */
const broadSpots = (w: Wall, g: WallGrid, [sill, head]: readonly [number, number], at: (u: number) => number): Spot[] => {
  const S = WORN_SPOTS;
  const floors = Math.min(3, g.rows);
  const band = (line: number): readonly [number, number] => [
    line === 0 ? S.off.ledge : (line - 1) * g.storey + head + S.off.head,
    line === floors ? floors * g.storey + EAVES - S.off.cornice : line * g.storey + sill - S.off.sill,
  ];
  const spot = (u: number, half: number, [y0, y1]: readonly [number, number]): Spot => ({ u0: Math.max(0, u - half), u1: Math.min(w.length, u + half), y0: g.ground + y0, y1: g.ground + y1 });
  // As wide as it leans.
  const wide = (half: number, lean: number, [y0, y1]: readonly [number, number]): number => Math.hypot(half, (lean * (y1 - y0)) / 2);
  const out = [spot(at(S.side.u), S.side.half[0], [Math.max(S.off.ledge, S.side.y - S.side.half[1]), S.side.y + S.side.half[1]])];
  const line = floors - (floors < 2 ? 0 : 1);
  // The one along the ledge goes a fifth of its half over its band.
  const foot = [S.off.ledge, band(0)[1] + 0.1 * (band(0)[1] - S.off.ledge)] as const;
  const bands: readonly (readonly [number, number, readonly [number, number]])[] = [[at(S.run.u), wide(S.run.half, S.run.lean, foot), foot], [g.bay + S.high.u, wide(S.high.half, S.high.lean, band(line)), band(line)], [2 * g.bay + S.low.u, wide(S.low.half, S.low.lean, band(line - 1)), band(line - 1)]];
  for (const [i, [u, half, b]] of bands.entries()) if (b[1] - b[0] > S.least && (i > 0 || floors < 2)) out.push(spot(u, half, b));
  return out;
};

/** The places `wearSpots` in the shader leaves bare (`npr/wall-spots.ts`), for the plan to keep off; pane = the window's share of its bay and storey. */
export const wornSpots = (f: FacadeFrame, w: Wall, g: WallGrid, pane: readonly [number, number, number, number]): Spot[] => {
  const S = WORN_SPOTS;
  const state = wallState(f);
  const pipe = drainpipes(f).find((p) => p.wall === w);
  if (state < S.kept || w.length < S.short) return [];
  const last = pipe ? pipe.u >= w.length / 2 : Math.floor(f.style.seed * 256) % 2 > 0.5;
  const in0 = pipe ? S.pipe : 0;
  const at = (u: number): number => (last ? w.length - u - in0 : u + in0);
  const spot = (u: number, y: number, half: readonly [number, number]): Spot => ({ u0: u - half[0], u1: u + half[0], y0: y - half[1], y1: y + half[1] });
  if (state > S.open) return broadSpots(w, g, [pane[2] * g.storey, pane[3] * g.storey], at);
  if (state < S.aged) return pipe ? [spot(at(S.foot.u), g.ground + S.foot.y, S.small)] : [];
  const out = [spot(at(S.foot.u), g.ground + S.foot.y, S.foot.half)];
  const floors = Math.min(3, g.rows);
  if (floors > 1) out.push(spot(at(S.top.u), g.ground + floors * g.storey - S.top.y, S.top.half));
  const inner = g.bay - pane[0] * g.bay - S.sill.u;
  out.push(spot(last ? inner : w.length - inner, g.ground + (floors - 1) * g.storey + pane[2] * g.storey - S.sill.y, S.sill.half));
  return out;
};

import { WORN_SPOTS } from "../../../npr/worn-mark";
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

/** The places `wearSpots` in the shader leaves bare (`npr/wall-spots.ts`), for the plan to keep off; pane = the window's share of its bay and storey. */
export const wornSpots = (f: FacadeFrame, w: Wall, g: WallGrid, pane: readonly [number, number, number, number]): Spot[] => {
  const S = WORN_SPOTS;
  const state = wallState(f);
  const pipe = drainpipes(f).find((p) => p.wall === w);
  if (state < S.kept || w.length < S.short) return [];
  const last = pipe ? pipe.u >= w.length / 2 : Math.floor(f.style.seed * 256) % 2 > 0.5;
  const at = (u: number): number => (last ? w.length - u : u);
  const spot = (u: number, y: number, half: readonly [number, number]): Spot => ({ u0: u - half[0], u1: u + half[0], y0: y - half[1], y1: y + half[1] });
  if (state < S.aged) return pipe ? [spot(at(S.foot.u), g.ground + S.foot.y, S.small)] : [];
  const out = [spot(at(S.foot.u), g.ground + S.foot.y, S.foot.half)];
  const floors = Math.min(3, g.rows);
  if (floors > 1) out.push(spot(at(S.top.u), g.ground + floors * g.storey - S.top.y, S.top.half));
  const inner = g.bay - pane[0] * g.bay - S.sill.u;
  out.push(spot(last ? inner : w.length - inner, g.ground + (floors - 1) * g.storey + pane[2] * g.storey - S.sill.y, S.sill.half));
  return out;
};

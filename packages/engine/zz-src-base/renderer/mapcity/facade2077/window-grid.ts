import { type FacadeFrame, type Wall, hiddenWall } from "../facade-frame";
import { WINDOW_RECT, wallDecoded } from "../door-slots";

/**
 * Where the facade shader paints the windows over the ground floor (ADR-0143, P3), in metres on the wall: the one
 * source of the places of what is built round them. `groundGlass` beside it has the ground floor.
 */

/** A window over the ground floor: its bay (from 0) and storey (from 1), metres along the wall and over the ground floor. */
export interface UpperGlass {
  readonly bay: number;
  readonly row: number;
  readonly u0: number;
  readonly u1: number;
  readonly y0: number;
  readonly y1: number;
}

/** The storeys and bays of a wall as the shader reads them back from the wall's UV2 (rounded there, so not the frame's own). */
export interface WallGrid {
  readonly storey: number;
  /** The ground floor's top. */
  readonly ground: number;
  readonly bay: number;
  readonly bays: number;
  /** Whole storeys over the ground floor, under the eave. */
  readonly rows: number;
}

/** Null on a wall without windows. The bays are as many as the wall was cut into: the last one ends with the wall, with none past it. */
export const wallGrid = (f: FacadeFrame, w: Wall): WallGrid | null => {
  const { storey, bay } = wallDecoded(f, w);
  if (storey < 0.05 || bay <= 0 || hiddenWall(f, w)) return null;
  const ground = storey * 1.25;
  return { storey, ground, bay, bays: Math.round(w.length / bay), rows: Math.max(0, Math.floor((f.eave - f.b.base - ground) / storey + 1e-6)) };
};

/** The windows of the storeys over the ground floor, from the lowest row, bay by bay. */
export const upperGlass = (f: FacadeFrame, w: Wall): UpperGlass[] => {
  const g = wallGrid(f, w);
  const r = WINDOW_RECT[f.style.window];
  if (!g || !r) return [];
  const out: UpperGlass[] = [];
  for (let row = 1; row <= g.rows; row++) {
    for (let bay = 0; bay < g.bays; bay++) {
      const floor = g.ground + (row - 1) * g.storey;
      out.push({ bay, row, u0: (bay + r[0]) * g.bay, u1: (bay + r[1]) * g.bay, y0: floor + r[2] * g.storey, y1: floor + r[3] * g.storey });
    }
  }
  return out;
};

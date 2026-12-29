import { NET_FIELD } from "../../../npr/worn-mark";
import type { FacadeDesign } from "./family";
import type { WallGrid } from "./window-grid";

/** The fields of Lublin's net in their frames on a front of 2077 (ADR-0143 P3a-3): the shader draws them (`npr/wall-net.ts`), the plan keeps the rest off them. */

export interface FieldPlan {
  /** Storeys with fields, a bit each. */
  readonly rows: number;
  readonly under: boolean;
}

/** Neon Koi is the calm one: one row. A comb but the clinic has its radiators between the first storey's windows; between an order's windows stand its pilasters. */
export const fieldPlan = (d: FacadeDesign): FieldPlan => {
  if (d.family === "order") return { rows: 4, under: true };
  if (d.id === "w66330644" || (d.family === "comb" && d.id !== "w67499277")) return { rows: 2, under: false };
  return { rows: 7, under: false };
};

export interface Field {
  /** Which pier (from 1) or bay (from 0), and the storey from 1. */
  readonly at: number;
  readonly row: number;
  readonly u0: number;
  readonly u1: number;
  readonly y0: number;
  readonly y1: number;
  /** How high one of its motifs is, and how many of them it has. */
  readonly motif: number;
  readonly count: number;
}

/** The fields between the windows as `wearField` in the shader has them: `pane` is the window's share of its bay and storey (`WINDOW_RECT`). */
export const fieldsOn = (g: WallGrid, d: FacadeDesign, pane: readonly [number, number, number, number]): Field[] => {
  const { rows, under } = fieldPlan(d);
  if (under) return [];
  const high = (pane[3] - pane[2]) * g.storey;
  const count = Math.max(1, Math.floor(high / NET_FIELD.least));
  const motif = Math.min(high / count, (1 - pane[1] + pane[0]) * g.bay - NET_FIELD.off);
  const [half, tall] = [motif / 2 + NET_FIELD.frame + NET_FIELD.gap, (motif * count) / 2 + NET_FIELD.frame + NET_FIELD.gap];
  const out: Field[] = [];
  for (let row = 1; row <= g.rows; row++) {
    if (!((rows >> (row - 1)) & 1)) continue;
    const mid = g.ground + (row - 1 + (pane[2] + pane[3]) / 2) * g.storey;
    for (let at = 1; at < g.bays; at++) out.push({ at, row, u0: at * g.bay - half, u1: at * g.bay + half, y0: mid - tall, y1: mid + tall, motif, count });
  }
  return out;
};

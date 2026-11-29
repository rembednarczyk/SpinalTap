import { type StreetPropItem, figureLayout, isSitting } from "../../../packages/core/src";

/**
 * `prop-sunk` (G-258): a piece of street furniture whose foot stands more than `SUNK` under the
 * paving drawn at its point (the terrain and the surface's lift, `groundY`): a bench's legs in the
 * slab, its seat 0.29 m over the sidewalk instead of 0.45. A door keeps the foot the import measured
 * on the paving under its facade, a sitter its seat's piece's foot (ADR-0058 stages 8-9): neither is
 * counted. A finding is a piece, keyed by its metre.
 */

type Finding = { readonly at: string; readonly what: string };

/** How far under the paving a foot may stand (m): the table's rounding and a slope under a wide base. */
export const SUNK = 0.05;

const measuredOwn = (p: StreetPropItem): boolean => p.prop === "door" || (p.prop === "figure" && isSitting(figureLayout(p.variant).pose));

/** Every piece of `props` standing more than `SUNK` under the paving `groundY` gives at its point. */
export const propsSunk = (props: readonly StreetPropItem[], groundY: (x: number, z: number) => number): Finding[] =>
  props.flatMap((p) => {
    if (measuredOwn(p)) return [];
    const d = groundY(p.x, p.z) - p.y;
    return d > SUNK ? [{ at: `${p.x.toFixed(1)},${p.z.toFixed(1)}`, what: `${p.prop} ${d.toFixed(2)} m under the paving` }] : [];
  });

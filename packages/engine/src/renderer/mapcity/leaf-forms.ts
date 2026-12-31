import type { MeshSink, Rgba, Vec } from "../mesh-sink";
import { face, vertex } from "./sink-ops";

/**
 * The outlines of the generator's leaves (ADR-0143 P3g, the user's words of 31.12: leaves that look like
 * leaves, few triangles): each a fan of four triangles from the stalk, so a species is told by its leaf up
 * close and the ink draws a leaf, not a card. Along the leaf from its stalk (-0.6) to its tip (1), and across.
 */
export interface LeafForm {
  /** One half from the stalk to the tip, the stalk and the tip left out; the other half mirrors it. */
  readonly half: readonly [readonly [number, number], readonly [number, number]];
  /** How far its edges hang under its middle rib. */
  readonly fold: number;
}

/** By species (`TREE_KIND`): the lime's heart, the maple's side lobes, the chestnut's and the oak's widening to the tip, the poplar's wedge. */
export const TREE_LEAVES: readonly LeafForm[] = [
  { half: [[-0.5, 0.52], [0.25, 0.62]], fold: 0.16 },
  { half: [[0.3, 0.92], [0.32, 0.36]], fold: 0.12 },
  { half: [[0.1, 0.45], [0.62, 0.6]], fold: 0.2 },
  { half: [[0.05, 0.42], [0.72, 0.46]], fold: 0.14 },
  { half: [[-0.42, 0.62], [0.12, 0.56]], fold: 0.12 },
];
/** The small pointed leaf of the shrubs and the hedges. */
export const SMALL_LEAF: LeafForm = { half: [[-0.25, 0.42], [0.3, 0.46]], fold: 0.16 };

/** A leaf's place: its middle, the way to its tip and the way across (unit), and the way its face looks. */
export interface LeafPlace {
  readonly p: Vec;
  readonly along: Vec;
  readonly across: Vec;
  readonly face: Vec;
}

/** One leaf of half length `size`, lit as a surface facing `out`. */
export const formedLeaf = (sink: MeshSink, form: LeafForm, { p, along, across, face: up }: LeafPlace, size: number, out: Vec, colour: Rgba): void => {
  const at = (s: number, t: number): number => {
    const [a, b, h] = [s * size, t * size, -Math.abs(t) * form.fold * size];
    return vertex(sink, { x: p.x + along.x * a + across.x * b + up.x * h, y: p.y + along.y * a + across.y * b + up.y * h, z: p.z + along.z * a + across.z * b + up.z * h }, out, colour);
  };
  const [[s1, t1], [s2, t2]] = form.half;
  const rim = [at(s1, t1), at(s2, t2), at(1, 0), at(s2, -t2), at(s1, -t1)];
  const stalk = at(-0.6, 0);
  for (let i = 0; i < 4; i++) face(sink, stalk, rim[i]!, rim[i + 1]!, out);
};

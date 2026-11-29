import type { StreetPropItem } from "../../../packages/core/src";
import { placePoint } from "../../../packages/engine/src/renderer/mapcity/prop-batch";
import { tree } from "../../../packages/engine/src/renderer/mapcity/prop-green";
import { propModel } from "../../../packages/engine/src/renderer/mapcity/prop-models";
import { scaleOf, shapeOf, spreadOf } from "../../../packages/engine/src/renderer/mapcity/prop-shapes";

/**
 * `lamp-in-crown` (G-267): a street lamp whose lantern (a light of the renderer's model, placed as
 * the piece is drawn) hangs inside a tree's drawn crown: the light buried in the leaves. Inside is
 * nearer the trunk than `INSIDE` of the crown's reach at the lantern's height (the model's farthest
 * vertex within `BAND` of that height, at the piece's size and spread), and off the trunk itself
 * (`TRUNK`). A finding is a lamp, keyed by its metre. Wall lanterns hang on facades and are not counted.
 */

type Finding = { readonly at: string; readonly what: string };

/** The crown's reach is read within this of the lantern's height, in the model's units (size 1). */
const BAND = 0.35;
/** Inside: nearer the trunk than this share of the crown's reach there. */
const INSIDE = 0.85;
/** Nearer the trunk than this (model units) is the trunk, no crown. */
const TRUNK = 0.3;
/** Trees are looked for this far from a lantern (m): the widest crown. */
const NEAR = 9;

const MODELS = new Map<number, ArrayLike<number>>();
const treeModel = (shape: number): ArrayLike<number> => {
  let m = MODELS.get(shape);
  if (!m) {
    m = tree(shape).positions;
    MODELS.set(shape, m);
  }
  return m;
};

/** The crown's reach of a model at height `rel` (model units), 0 where it has none. */
const reachAt = (p: ArrayLike<number>, rel: number): number => {
  let r = 0;
  for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i + 1]! - rel) < BAND) r = Math.max(r, Math.hypot(p[i]!, p[i + 2]!));
  return r;
};

const lit = (p: StreetPropItem): boolean => p.prop.startsWith("lamp-") && p.prop !== "lamp-wall-lantern";

/** Every lamp of `props` with a lantern inside a tree's crown of `props`. */
export const lampsInCrown = (props: readonly StreetPropItem[]): Finding[] => {
  const bins = new Map<string, StreetPropItem[]>();
  const key = (x: number, z: number) => `${Math.floor(x / NEAR)},${Math.floor(z / NEAR)}`;
  for (const t of props) if (t.prop === "tree") bins.set(key(t.x, t.z), [...(bins.get(key(t.x, t.z)) ?? []), t]);
  const around = (x: number, z: number): StreetPropItem[] => {
    const [i, j] = [Math.floor(x / NEAR), Math.floor(z / NEAR)];
    return [-1, 0, 1].flatMap((a) => [-1, 0, 1].flatMap((b) => bins.get(`${i + a},${j + b}`) ?? []));
  };
  return props.filter(lit).flatMap((l) => {
    const piece = { prop: l.prop, x: l.x, y: l.y, z: l.z, yaw: l.yaw, shape: shapeOf(l.prop, l.variant), scale: scaleOf(l.prop, l.variant) };
    for (const light of propModel(l.prop, piece.shape).lights) {
      const a = placePoint(piece, light.at);
      for (const t of around(a.x, a.z)) {
        const s = scaleOf("tree", t.variant);
        const off = Math.hypot(a.x - t.x, a.z - t.z) / (s * spreadOf("tree", t.variant));
        const reach = reachAt(treeModel(shapeOf("tree", t.variant)), (a.y - t.y) / s);
        if (off > TRUNK && off < reach * INSIDE) return [{ at: `${l.x.toFixed(1)},${l.z.toFixed(1)}`, what: `${l.prop}'s lantern in the crown of the tree at ${t.x.toFixed(1)},${t.z.toFixed(1)}` }];
      }
    }
    return [];
  });
};

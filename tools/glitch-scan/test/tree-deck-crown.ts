import type { StreetPropItem } from "../../../packages/core/src";
import { tree } from "../../../packages/engine/src/renderer/mapcity/prop-green";
import { scaleOf, shapeOf, spreadOf } from "../../../packages/engine/src/renderer/mapcity/prop-shapes";
import { DECK_DEPTH, type GroundDeck, deckAt } from "../../../packages/sim/src/world/deck";

/**
 * `tree-crown-through-deck` (G-070): a tree standing under a bridge's deck or beside it, its foot
 * below the deck's underside, whose drawn crown (the renderer's model at the piece's size and
 * spread) reaches up into the deck: a crown through the walk of Zamkowa's viaduct. A tree on the
 * deck is not counted. A finding is a tree, keyed by its metre.
 * Only the trees whose crown reaches a deck's box are walked vertex by vertex, each model built
 * once per shape: the city has some ten thousand trees and a few dozen decks.
 */

type Finding = { readonly at: string; readonly what: string };

/** How far a crown's point may stand into the deck's underside (m): the model's rounding. */
const SLACK = 0.05;

/** A tree model's vertices at size 1 and how far they reach from the trunk across. */
interface Model {
  readonly positions: ArrayLike<number>;
  readonly reach: number;
}
const MODELS = new Map<number, Model>();
const modelOf = (shape: number): Model => {
  const known = MODELS.get(shape);
  if (known) return known;
  const positions = tree(shape).positions;
  let reach = 0;
  for (let i = 0; i < positions.length; i += 3) reach = Math.max(reach, Math.hypot(positions[i]!, positions[i + 2]!));
  const m = { positions, reach };
  MODELS.set(shape, m);
  return m;
};

/** Every tree of `props` whose drawn crown reaches into a deck of `decks` over it. */
export const treesThroughDeck = (decks: readonly GroundDeck[], props: readonly StreetPropItem[]): Finding[] =>
  props.flatMap((t) => {
    if (t.prop !== "tree") return [];
    const s = scaleOf("tree", t.variant);
    const w = spreadOf("tree", t.variant);
    const { positions: p, reach } = modelOf(shapeOf("tree", t.variant));
    const r = reach * s * w;
    const near = decks.filter((d) => t.x + r >= d.box.minX && t.x - r <= d.box.maxX && t.z + r >= d.box.minZ && t.z - r <= d.box.maxZ);
    if (near.length === 0) return [];
    let worst = SLACK;
    for (let i = 0; i < p.length; i += 3) {
      const d = deckAt(near, t.x + p[i]! * s * w, t.z + p[i + 2]! * s * w);
      if (d === null || t.y > d - DECK_DEPTH) continue;
      worst = Math.max(worst, t.y + p[i + 1]! * s - (d - DECK_DEPTH));
    }
    return worst > SLACK ? [{ at: `${t.x.toFixed(1)},${t.z.toFixed(1)}`, what: `tree's crown ${worst.toFixed(2)} m into a bridge's deck` }] : [];
  });

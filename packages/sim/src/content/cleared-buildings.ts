import { type StaticProp } from "./builders";
import { CAR_WASH_PROPS } from "./district-car-wash";
import { W3_PROPS } from "./tessen-w3";
import { type GroundRect, rectOverlap } from "./lublin/shape";
import { CAR_WASH_AREA, CLEARED_BUILDINGS, W3_CLEARED } from "./lublin/sites";
import { groundY } from "./lublin/terrain";
import { lazy } from "./lazy";
import type { LublinBuildingData } from "./lublin/types";

/**
 * Which of the map's buildings give way to the set pieces that clear them (ADR-0045, G-008):
 * W-3 (ADR-0082) and the car wash. Only their own props count here; the rest of the
 * game's content finds its places by the buildings that stay (`lublin/places.ts`).
 */

/** Share of a building's outline over the set pieces past which the building goes. */
const OVER_SET_PIECE = 0.25;

const ANYWHERE: GroundRect = { minX: -Infinity, maxX: Infinity, minZ: -Infinity, maxZ: Infinity };

/**
 * The footprints of the set pieces' solid blocks, each with whether it stands on the ground (their walls, stalls,
 * crates; not awnings or decks). The ground under a block is read only for a building whose box it meets (ADR-0115
 * B3b3): a building elsewhere in the city reads no terrain of the set pieces' chunks.
 */
export type SetPieceBlock = GroundRect & { readonly onGround: () => boolean };
const blocksOf = (props: readonly StaticProp[]): readonly SetPieceBlock[] =>
  props.flatMap((p: StaticProp) => {
    if (p.view.kind !== "block" || !p.solid) return [];
    const { x, y, z } = p.view.size;
    const onGround = lazy(() => p.center.y - y / 2 - groundY(p.center.x, p.center.z) <= 0.5);
    return [{ minX: p.center.x - x / 2, maxX: p.center.x + x / 2, minZ: p.center.z - z / 2, maxZ: p.center.z + z / 2, onGround }];
  });

/**
 * A set piece by its site (ADR-0115 B3c2): the box of the rectangles it clears, from the plan alone, and its blocks,
 * laid the first time a building whose box meets the site asks. Every block lies in the site (a test pins it), so a
 * building off the site meets none of them, and the set piece is not laid for it: W-3's props, on the quay's terrain,
 * only for a building of the quay's tiles, the car wash's for one by it on Krakowskie.
 */
export interface SetPiece {
  readonly site: GroundRect;
  readonly blocks: () => readonly SetPieceBlock[];
}
const setPiece = (squares: readonly GroundRect[], props: () => readonly StaticProp[]): SetPiece => ({
  site: { minX: Math.min(...squares.map((r) => r.minX)), maxX: Math.max(...squares.map((r) => r.maxX)), minZ: Math.min(...squares.map((r) => r.minZ)), maxZ: Math.max(...squares.map((r) => r.maxZ)) },
  blocks: lazy(() => blocksOf(props())),
});
/** W-3 (ADR-0082): its site is the box of its own cleared rectangles, which holds its props too (`game-scenes.ts`). */
export const W3_SET_PIECE: SetPiece = setPiece(W3_CLEARED, () => W3_PROPS);
/** W-3 and the car wash, in the order their blocks were always tested. */
export const SET_PIECES: readonly SetPiece[] = [W3_SET_PIECE, setPiece([CAR_WASH_AREA], () => CAR_WASH_PROPS)];

/** What tells a building cleared: its outline and where it stands (the map's layer holds no more, ADR-0115 B3). */
type PlacedOutline = Pick<LublinBuildingData, "outline" | "x" | "z">;

/**
 * Is a building of the map taken away for a set piece? When its outline reaches into one of the
 * set piece's blocks (it would stand through a wall), or a quarter of it stands over the set
 * piece. A building only overlapping the edge of a square stays: its centre alone decided
 * before, and a building centred just outside stood through the walls (G-008).
 */
export const clearedBuilding = (b: PlacedOutline): boolean => {
  const box = outlineBox(b);
  return clearedIn(
    SET_PIECES.filter((s) => meets(s.site, box)).flatMap((s) => s.blocks()),
    CLEARED_BUILDINGS,
    b,
    box,
  );
};

/** `clearedBuilding` with the set pieces' blocks and squares given (a test's own, laid by hand). */
export const clearedBy = (blocks: readonly SetPieceBlock[], squares: readonly GroundRect[], b: PlacedOutline): boolean => clearedIn(blocks, squares, b, outlineBox(b));

/** `clearedBy` with the outline's box given. */
const clearedIn = (blocks: readonly SetPieceBlock[], squares: readonly GroundRect[], b: PlacedOutline, box: GroundRect): boolean => {
  // A rectangle off the outline's box overlaps none of it: only those meeting it are clipped (ADR-0114 E1b).
  if (blocks.some((r) => meets(r, box) && r.onGround() && rectOverlap(r, b.outline, b.x, b.z) > 0.01)) return true;
  const over = squares.reduce((s, r) => (meets(r, box) ? s + rectOverlap(r, b.outline, b.x, b.z) : s), 0);
  return over > 0 && over > OVER_SET_PIECE * rectOverlap(ANYWHERE, b.outline, b.x, b.z);
};

/** The box of a building's outline, its points placed as `rectOverlap` places them. */
const outlineBox = (b: PlacedOutline): GroundRect => {
  let [minX, maxX, minZ, maxZ] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i + 1 < b.outline.length; i += 2) {
    const [x, z] = [b.outline[i]! + b.x, b.outline[i + 1]! + b.z];
    [minX, maxX, minZ, maxZ] = [Math.min(minX, x), Math.max(maxX, x), Math.min(minZ, z), Math.max(maxZ, z)];
  }
  return { minX, maxX, minZ, maxZ };
};

/** Do the rectangles meet (closed)? */
const meets = (r: GroundRect, box: GroundRect): boolean => r.minX <= box.maxX && r.maxX >= box.minX && r.minZ <= box.maxZ && r.maxZ >= box.minZ;

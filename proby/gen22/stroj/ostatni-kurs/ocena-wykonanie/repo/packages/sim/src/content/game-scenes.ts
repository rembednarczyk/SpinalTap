import type { Rect, StaticProp } from "./builders";
import { DISTRICT_M0_PROPS } from "./district-m0";
import { KANAL_PROPS } from "./district-kanal";
import { ALCHEMIA_MARKET_PROPS } from "./alchemia/market";
import { W3_PROPS } from "./tessen-w3";
import { W3_SET_PIECE } from "./cleared-buildings";

/**
 * The game's own props by scene (ADR-0115 B3c2b), in the order their entity ids are reserved (`GAME_PROPS`): each with
 * its site, a rectangle that holds every prop's centre and every block's footprint (a test pins it, naming a prop
 * outside), known before the props are made. A reader of one place takes the scenes whose site comes near it, and the
 * others' props, on their own terrain, are not made for it: a chunk's props and the furniture's clearance on
 * Krakowskie read no terrain of the quay under W-3. Pattern: Spatial Partition with a broad phase over bounding boxes
 * (Nystrom, "Game Programming Patterns"), the boxes baked from the scenes as `cleared-buildings.ts` takes W-3's from
 * its plan; a scene moved past its site fails the test, not the game.
 */
export interface GameScene {
  readonly name: string;
  /**
   * What the site's readers need, and no more: each prop's centre (it picks the prop's chunk) and each block's footprint
   * (the furniture's clearance, `nearGame`). A prop drawn only, with a size and no block (W-3's basin water, 1.5 m past
   * the rectangles it clears), may reach past it, within the bounds of the chunk it streams in (the scene's own, else its
   * centre's; tested): no reader of the site takes its footprint, and the renderer draws it whole with its chunk.
   */
  readonly site: Rect;
  readonly props: readonly StaticProp[];
  /** Its props stream in a chunk of their own (W-3, ADR-0082), not in the map's chunks under them. */
  readonly ownChunk: boolean;
}

export const GAME_SCENES: readonly GameScene[] = [
  // Krakowskie Przedmieście from Plac Litewski's wreck and van to the car wash behind Plac Łokietka (ADR-0045).
  { name: "M0", site: { minX: 95, maxX: 425, minZ: -125, maxZ: -15 }, props: DISTRICT_M0_PROPS, ownChunk: false },
  // The Old Town from the Rynek to Grodzka: its neons and lamps, Tetsu's table, the crates by the Hebi post.
  { name: "kanal", site: { minX: 545, maxX: 670, minZ: -90, maxZ: 85 }, props: KANAL_PROPS, ownChunk: false },
  // Alchemia's market (ADR-0063, ADR-0074): Hana's cart, the Hebi stash in the shelter, the lamp on T2.
  { name: "alchemia-market", site: { minX: 420, maxX: 450, minZ: 60, maxZ: 105 }, props: ALCHEMIA_MARKET_PROPS, ownChunk: false },
  // W-3 on the quay (ADR-0082): the box of the rectangles it clears.
  { name: "w3", site: W3_SET_PIECE.site, props: W3_PROPS, ownChunk: true },
];

/** Do the rectangles come within `reach` of each other (closed)? */
export const rectsMeet = (a: Rect, b: Rect, reach = 0): boolean => a.minX <= b.maxX + reach && a.maxX >= b.minX - reach && a.minZ <= b.maxZ + reach && a.maxZ >= b.minZ - reach;

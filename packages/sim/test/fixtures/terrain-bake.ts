import { type TerrainGrid, terrainHeightAt } from "@seki/core";
import { ALCHEMIA_RAMPS } from "../../src/content/alchemia/terraces";
import { CASTLE_CELL, CASTLE_RAMPS } from "../../src/content/lublin/castle-stairs";
import { abutmentRamps, deckEndRamps, flightSegments, flightTopRamps, underDecks } from "../../src/content/lublin/abutments";
import { DeckGround } from "../../src/content/lublin/decks";
import { MAP_CHUNKS, rawHeight } from "../../src/content/lublin/map-chunks";
import { stitchSeams } from "../../src/content/lublin/seams";
import { type Ramp, fineUnder, flightGrid, flightRamps, stepRamps } from "../../src/content/lublin/shape";
import { type WayRamp, shapeWays, steepWays, wayRamps, waySegments } from "../../src/content/lublin/steep-ways";
import type { TERRAIN_BAKE } from "../../src/content/lublin/terrain-bake.generated";
import { laidWith } from "../../src/content/lublin/terrain";
import { type GroundDeck, makeDeck } from "../../src/world/deck";

/**
 * The pass over the whole map the terrain by chunk is to the bit (ADR-0115), from the map's data alone, none of it
 * baked: every grid laid with the whole map's ramps, the steep ways on that ground, `underDecks` over every grid and
 * `stitchSeams` over every seam. With it what a chunk's terrain takes of its neighbourhood baked (B3c6d1e,
 * `terrain-bake.generated.ts`): its decks and their abutments' ramps, the steep ways' heights and the points the decks
 * and the seams move. Pattern: baking with a test of equality, as the other tables of `baked-terrain.test.ts`.
 */

type Bake = typeof TERRAIN_BAKE;
const fail = (message: string): never => {
  throw new Error(message);
};

export interface WholeTerrain {
  /** By chunk, the decks it lists first (`mapDecks`' order), each with its piece's outline and axis. */
  readonly decks: ReadonlyMap<string, readonly { readonly outline: readonly number[]; readonly axis: readonly number[]; readonly deck: GroundDeck }[]>;
  /** By chunk, its decks' abutments' ramps (`deckEndRamps` among every deck and flight). */
  readonly abutments: ReadonlyMap<string, readonly Ramp[]>;
  /** By steep way, its ramp, or null where the terrain lets a walker up it. */
  readonly ways: ReadonlyMap<string, WayRamp | null>;
  /** By chunk, its grid laid with the steep ways, before the decks and the seams. */
  readonly shaped: ReadonlyMap<string, TerrainGrid>;
  /** By chunk, its grid with the decks and the seams too, as `chunkTerrain` gives it. */
  readonly stitched: ReadonlyMap<string, TerrainGrid>;
  /** By chunk, its grid as the game has it. */
  readonly terrain: ReadonlyMap<string, TerrainGrid>;
}

export const wholeTerrain = (): WholeTerrain => {
  const decks = new Map<string, { outline: readonly number[]; axis: readonly number[]; deck: GroundDeck }[]>();
  const seen = new Set<string>();
  for (const c of MAP_CHUNKS) {
    for (const g of c.ground) {
      if (!g.deck || seen.has(g.outline.join(","))) continue;
      seen.add(g.outline.join(","));
      decks.set(c.id, [...(decks.get(c.id) ?? []), { outline: g.outline, axis: g.deck, deck: makeDeck(g.outline, g.deck, rawHeight) }]);
    }
  }
  const every = [...decks.values()].flat().map((d) => d.deck);
  const allOutlines = [...decks.values()].flat().map((d) => d.outline.join(","));
  const flights = flightSegments(MAP_CHUNKS);
  const abutments = new Map(MAP_CHUNKS.map((c) => [c.id, deckEndRamps((decks.get(c.id) ?? []).map((d) => d.deck), every, flights, rawHeight)] as const));
  const ramps = [...stepRamps(MAP_CHUNKS, 3, 1.5, rawHeight), ...abutmentRamps(MAP_CHUNKS), ...flightTopRamps(MAP_CHUNKS), ...ALCHEMIA_RAMPS];
  const laid = new Map(MAP_CHUNKS.map((c) => [c.id, laidWith(c, ramps, flightRamps(MAP_CHUNKS))]));
  const height = (x: number, z: number) => {
    const c = MAP_CHUNKS.find((k) => x >= k.bounds.minX && x <= k.bounds.maxX && z >= k.bounds.minZ && z <= k.bounds.maxZ);
    return c ? terrainHeightAt(laid.get(c.id)!, x, z) : 0;
  };
  // The ground over the decks as the game has it, from the map's data alone: never the table the bake writes (v1617).
  const byOutline = new Map(every.map((d, i) => [allOutlines[i]!, [d.ya, d.yb] as const]));
  const ground = new DeckGround({
    bridges: () => every,
    heights: (outline) => byOutline.get(outline.join(",")) ?? fail(`a bridge's piece at ${outline[0]}, ${outline[1]} is not on the map`),
  });
  const ways = new Map(steepWays(MAP_CHUNKS).map((w) => [w.id, wayRamps([w], height, (x, z, t) => ground.deckGroundAt(x, z, t))[0] ?? null]));
  const laidWays = [...ways.values()].flatMap((r) => r ?? []);
  const shaped = new Map([...laid].map(([id, g]) => [id, shapeWays(flightGrid(g, waySegments(laidWays)), laidWays)]));
  const stitched = stitchSeams(MAP_CHUNKS, underDecks(MAP_CHUNKS, shaped));
  // The castle's stairs in cells of their own, over the rest (G-849).
  return { decks, abutments, ways, shaped, stitched, terrain: new Map([...stitched].map(([id, g]) => [id, fineUnder(g, CASTLE_RAMPS, CASTLE_CELL)])) };
};

/** The table from the whole map's pass: the points the decks and the seams move are those its grids differ at from the shaped ones. */
export const terrainBake = (whole: WholeTerrain): Bake => {
  const patches: Record<string, number[]> = {};
  for (const [id, g] of whole.terrain) {
    const before = whole.shaped.get(id)!.heights;
    const moved = g.heights.flatMap((h, i) => (Object.is(h, before[i]) ? [] : [i, h]));
    if (moved.length > 0) patches[id] = moved;
  }
  const rows = <T>(m: ReadonlyMap<string, readonly T[]>): Record<string, readonly T[]> => Object.fromEntries([...m].filter(([, v]) => v.length > 0));
  return {
    decks: rows(new Map([...whole.decks].map(([id, ds]) => [id, ds.map((d) => [d.outline, d.axis, d.deck.ya, d.deck.yb] as const)]))),
    abutments: rows(
      new Map(
        [...whole.abutments].map(([id, rs]) => [
          id,
          rs.map((r) => {
            if (!r.square || r.over || r.fill || r.ceiling) throw new Error(`an abutment's ramp of ${id} is not a plain square one: the table holds no more`);
            return [r.a.x, r.a.z, r.b.x, r.b.z, r.ya, r.yb, r.width, r.blend] as const;
          }),
        ]),
      ),
    ),
    ways: Object.fromEntries([...whole.ways].flatMap(([id, r]) => (r ? [[id, [r.yFoot, r.yTop] as const]] : []))),
    patches,
  };
};

/** A number as the table holds it: the shortest text that reads back to it, −0 kept. */
const num = (v: number): string => (Object.is(v, -0) ? "-0" : String(v));
const list = (vs: readonly number[]): string => `[${vs.map(num).join(", ")}]`;

/** The table's text. */
export const terrainBakeText = (t: Bake): string =>
  [
    "// Generated by `pnpm map:bake` (packages/sim/test/baked-terrain.test.ts) from the terrain on Lublin's map. Do not edit.",
    "// What a chunk's terrain takes of its neighbourhood, baked with the chunk (ADR-0115 B3c6d1e, `terrain-items.ts`, `chunk-terrain.ts`),",
    "// so it reads the content of the chunks near it alone. The type written out: the table imports nothing.",
    "export const TERRAIN_BAKE: {",
    "  /** By chunk, the bridges' decks it lists first: outline, axis, and the map's terrain at the axis's ends. */",
    "  readonly decks: Readonly<Record<string, readonly (readonly [readonly number[], readonly number[], number, number])[]>>;",
    "  /** By chunk, its decks' abutments' ramps (square, none over the pads): a, b, their heights, width and blend. */",
    "  readonly abutments: Readonly<Record<string, readonly (readonly [number, number, number, number, number, number, number, number])[]>>;",
    "  /** By steep way, the heights of the laid ground at its foot and top, where it is laid. */",
    "  readonly ways: Readonly<Record<string, readonly [number, number]>>;",
    "  /** By chunk, the points of its grid the decks and the seams move: index, height, index, height… */",
    "  readonly patches: Readonly<Record<string, readonly number[]>>;",
    "} = {",
    "  decks: {",
    ...Object.entries(t.decks).flatMap(([id, ds]) => [`    ${JSON.stringify(id)}: [`, ...ds.map(([o, a, ya, yb]) => `      [${list(o)}, ${list(a)}, ${num(ya)}, ${num(yb)}],`), "    ],"]),
    "  },",
    "  abutments: {",
    ...Object.entries(t.abutments).flatMap(([id, rs]) => [`    ${JSON.stringify(id)}: [`, ...rs.map((r) => `      ${list(r)},`), "    ],"]),
    "  },",
    "  ways: {",
    ...Object.entries(t.ways).map(([id, w]) => `    ${JSON.stringify(id)}: ${list(w)},`),
    "  },",
    "  patches: {",
    ...Object.entries(t.patches).flatMap(([id, p]) => [`    ${JSON.stringify(id)}: [`, ...Array.from({ length: Math.ceil(p.length / 16) }, (_, i) => `      ${p.slice(i * 16, i * 16 + 16).map(num).join(", ")},`), "    ],"]),
    "  },",
    "};",
    "",
  ].join("\n");

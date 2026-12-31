import { type GroundPoint, type TerrainGrid, pointInRingEvenOdd, terrainHeightAt } from "@seki/core";
import { ALCHEMIA_RAMPS } from "../../src/content/alchemia/terraces";
import { CASTLE_CELL, CASTLE_RAMPS } from "../../src/content/lublin/castle-stairs";
import { abutmentRamps, deckEndRamps, flightSegments, flightTopRamps, underDecks } from "../../src/content/lublin/abutments";
import { DeckGround } from "../../src/content/lublin/decks";
import { MAP_CHUNKS, rawHeight } from "../../src/content/lublin/map-chunks";
import { PADS } from "../../src/content/lublin/sites";
import { stitchSeams } from "../../src/content/lublin/seams";
import { type Ramp, fineUnder, flightGrid, flightRamps, stepRamps } from "../../src/content/lublin/shape";
import { LEVEL, type StepBand, bandReach, crossFall, levelBands, stationsOf } from "../../src/content/lublin/step-bands";
import { type RunGround, bendGround, outerCorner, runHeight } from "../../src/content/lublin/step-landings";
import { boxesMeet } from "../../src/content/lublin/chunk-reach";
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
  /** By chunk, the flights whose ground is level across them (G-2278), as the table holds them. */
  readonly steps: ReadonlyMap<string, Bake["steps"][string]>;
  /** By chunk, its grid as the game has it. */
  readonly terrain: ReadonlyMap<string, TerrainGrid>;
}

/** How far off a run's box a point of its steps may lie (m): the tables round to 0.1 m. */
const ROUNDED = 0.15;
/** How much farther a run counts that its steps lie across (m): past one as near that they lie along, not past one they are off the end of. */
const ACROSS = 1;

/** The ground a path or a street goes off a flight's end on. */
const WALKED: ReadonlySet<string> = new Set(["road", "sidewalk", "square", "cobble", "footway", "crossing"]);
/** How far past a flight's end and off its side it is looked for (m). */
const ROUND_CORNER = 0.4;
/** Ground a pad digs this much under the import's at a flight's end is a cellar's, not the slope the flight climbs (m). */
const DUG = 0.1;
/** Whether a building's or a yard's levelled ground (`PADS`) reaches (x, z), its cells of the import's 5 m too. */
const onPad = (x: number, z: number): boolean => PADS.some(({ rect: r, blend }) => x > r.minX - blend - 5 && x < r.maxX + blend + 5 && z > r.minZ - blend - 5 && z < r.maxZ + blend + 5);
const walkedAt = (x: number, z: number): boolean =>
  MAP_CHUNKS.some(({ bounds: b, ground }) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && ground.some((g) => WALKED.has(g.surface) && pointInRingEvenOdd(x, z, Array.from({ length: g.outline.length >> 1 }, (_, i) => ({ x: g.outline[2 * i]!, z: g.outline[2 * i + 1]! })))));

/**
 * The map's runs of steps whose ground is laid level across them (G-2278), each with the pieces of steps drawn on it
 * in every chunk: those whose ground falls across them by more than a tread bears (`LEVEL`), off the castle's stairs
 * (their own ramps, `castle-stairs.ts`) and the bridges' decks, on which a flight is walked as the deck's (G-255).
 * At a way's bends their ground is a landing (`bendGround`).
 */
export const levelledRuns = (grids: ReadonlyMap<string, TerrainGrid>, onDeck: (x: number, z: number) => boolean): StepBand[] => {
  const height = (x: number, z: number) => {
    const c = MAP_CHUNKS.find((k) => x >= k.bounds.minX && x <= k.bounds.maxX && z >= k.bounds.minZ && z <= k.bounds.maxZ);
    return c ? terrainHeightAt(grids.get(c.id)!, x, z) : null;
  };
  const runs = new Map(MAP_CHUNKS.flatMap((c) => c.stepRuns ?? []).map((r) => [r.id, r.run]));
  const rings = new Map<string, GroundPoint[][]>();
  for (const ring of MAP_CHUNKS.flatMap((c) => c.ground.filter((g) => g.surface === "steps").map((g) => Array.from({ length: g.outline.length >> 1 }, (_, i) => ({ x: g.outline[2 * i]!, z: g.outline[2 * i + 1]! }))))) {
    // The run it is cut along, as the renderer takes it (`stepRunOf`, tested there): the one it lies on from end to end,
    // nearest its axis, before one across its long side. At a bend a strip of one flight lies across the next one's axis, as near it as its own.
    let best: { id: string; off: number } | null = null;
    for (const [id, [ax, az, bx, bz]] of runs as ReadonlyMap<string, readonly number[]>) {
      const len = Math.hypot(bx! - ax!, bz! - az!);
      const [ux, uz] = [(bx! - ax!) / len, (bz! - az!) / len];
      const ts = ring.map((p) => (p.x - ax!) * ux + (p.z - az!) * uz);
      const vs = ring.map((p) => (p.z - az!) * ux - (p.x - ax!) * uz);
      const across = Math.max(...vs) - Math.min(...vs) > Math.max(...ts) - Math.min(...ts);
      const off = Math.max(0, -Math.min(...ts) - ROUNDED, Math.max(...ts) - len - ROUNDED) * 10 + Math.max(...vs.map(Math.abs)) + (across ? ACROSS : 0);
      if (!best || off < best.off) best = { id, off };
    }
    if (best) rings.set(best.id, [...(rings.get(best.id) ?? []), ring]);
  }
  // Half as wide as its steps lie to the narrower side of its axis: a corner piece goes farther to the other.
  const halfOf = (id: string, [ax, az, bx, bz]: readonly number[]): number => {
    const len = Math.hypot(bx! - ax!, bz! - az!);
    const vs = (rings.get(id) ?? []).flat().map((p) => ((p.z - az!) * (bx! - ax!) - (p.x - ax!) * (bz! - az!)) / len);
    return vs.length > 0 ? Math.max(0, Math.min(Math.max(...vs), -Math.min(...vs))) : 0;
  };
  // A way by the cellars under the Trybunał climbs the Rynek's ground, the import's: it took the slope to their floor for that.
  const dug = new Set([...runs].flatMap(([id, [ax, az, bx, bz]]) => ([[ax!, az!], [bx!, bz!]] as const).some(([x, z]) => onPad(x, z) && rawHeight(x, z) - (height(x, z) ?? Infinity) > DUG) ? [id.split("/")[0]!] : []));
  const heightBy = (id: string) => (dug.has(id.split("/")[0]!) ? rawHeight : height);
  const grounds = new Map<string, RunGround>();
  const outer = new Map<string, GroundPoint[][]>();
  for (const way of new Set([...runs.keys()].map((id) => id.split("/")[0]!))) {
    const own = [...runs].filter(([id]) => id.startsWith(`${way}/`)).sort(([p], [q]) => Number(p.split("/")[1]) - Number(q.split("/")[1]));
    const climbed = heightBy(way);
    const corners = own.flatMap(([, r], i) => (i === 0 ? [climbed(r[0]!, r[1]!), climbed(r[2]!, r[3]!)] : [climbed(r[2]!, r[3]!)]));
    // A way with a gap between its runs, or off the map, keeps the map's ground.
    if (corners.includes(null) || own.some(([, r], i) => i > 0 && Math.hypot(r[0]! - own[i - 1]![1][2]!, r[1]! - own[i - 1]![1][3]!) > ROUNDED)) continue;
    const bent = own.map(([id, r]) => ({ a: { x: r[0]!, z: r[1]! }, b: { x: r[2]!, z: r[3]! }, half: halfOf(id, r) }));
    bendGround(bent, corners.map((y) => y!)).forEach((g, i) => grounds.set(own[i]![0], g));
    // A landing's outer corner is both its flights': one of them may lie on level ground and have none laid.
    bent.slice(1).forEach((q, i) => {
      const corner = outerCorner(bent[i]!, q);
      if (corner) for (const [id] of [own[i]!, own[i + 1]!]) outer.set(id, [...(outer.get(id) ?? []), corner]);
    });
  }
  // By the cellars as much is cut as filled under a way: its landing alone lay 0.16 m under the ground by the Trybunał's walls.
  const raised = new Map([...dug].map((way) => {
    const off = [...grounds].filter(([id]) => id.startsWith(`${way}/`)).flatMap(([id, g]) => {
      const [ax, az, bx, bz] = runs.get(id)! as readonly [number, number, number, number];
      const len = Math.hypot(bx - ax, bz - az);
      const on = (t: number) => rawHeight(ax + ((bx - ax) * t) / len, az + ((bz - az) * t) / len);
      return (rings.get(id) ?? []).flat().map((p) => rawHeight(p.x, p.z) - runHeight(g, len, on, Math.max(0, Math.min(len, ((p.x - ax) * (bx - ax) + (p.z - az) * (bz - az)) / len)))!);
    });
    return [way, off.length > 0 ? off.reduce((s, d) => s + d, 0) / off.length : 0] as const;
  }));
  // An end is open where no other run ends, and walked ground goes on round a corner of it; not one of a run that is all a landing.
  const ends = [...runs.values()].flatMap((r) => [[r[0]!, r[1]!], [r[2]!, r[3]!]] as const);
  const openAt = (at: GroundPoint, from: GroundPoint, own: readonly (readonly GroundPoint[])[], landings: readonly [number, number] = [0, 0]) => {
    const len = Math.hypot(at.x - from.x, at.z - from.z);
    if (landings[0] + landings[1] > len - 1e-6 || ends.filter(([x, z]) => Math.hypot(x - at.x, z - at.z) < ROUNDED).length > 1) return false;
    const [ux, uz] = [(at.x - from.x) / len, (at.z - from.z) / len];
    const vs = own.flat().map((p) => (p.z - at.z) * ux - (p.x - at.x) * uz);
    return [Math.min(...vs) - ROUND_CORNER, Math.max(...vs) + ROUND_CORNER].some((v) => walkedAt(at.x + ux * ROUND_CORNER - uz * v, at.z + uz * ROUND_CORNER + ux * v));
  };
  return [...rings].flatMap(([id, own]) => {
    const [ax, az, bx, bz] = runs.get(id)! as readonly [number, number, number, number];
    const [a, b] = [{ x: ax, z: az }, { x: bx, z: bz }];
    if (own.some((r) => CASTLE_RAMPS.some((c) => pointInRingEvenOdd((c.a.x + c.b.x) / 2, (c.a.z + c.b.z) / 2, r)) || r.filter((p) => onDeck(p.x, p.z)).length * 2 > r.length)) return [];
    return crossFall({ a, b, rings: own }, height) > LEVEL ? [{ a, b, ys: stationsOf(a, b, heightBy(id), grounds.get(id)).map((y) => Math.round((y + (raised.get(id.split("/")[0]!) ?? 0)) * 1000) / 1000), rings: [...own, ...(outer.get(id) ?? [])], open: [openAt(a, b, own, grounds.get(id)?.level), openAt(b, a, own, grounds.get(id)?.level)] as const }] : [];
  });
};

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
  // The castle's stairs in cells of their own, over the rest (G-849), then the ground level across the other flights (G-2278).
  const castle = new Map([...stitched].map(([id, g]) => [id, fineUnder(g, CASTLE_RAMPS, CASTLE_CELL)] as const));
  const bands = levelledRuns(castle, (x, z) => ground.bridgeDeckAt(x, z) !== null);
  const steps = new Map(MAP_CHUNKS.map((c) => [c.id, bands.filter((s) => boxesMeet(bandReach(s), c.bounds, 0)).map((s) => [[s.a.x, s.a.z, s.b.x, s.b.z], s.ys, s.rings.map((r) => r.flatMap((p) => [p.x, p.z])), s.open ?? [false, false]] as Bake["steps"][string][number])] as const));
  return { decks, abutments, ways, shaped, stitched, steps, terrain: new Map([...castle].map(([id, g]) => [id, levelBands(g, bands.filter((s) => boxesMeet(bandReach(s), MAP_CHUNKS.find((c) => c.id === id)!.bounds, 0)))])) };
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
    steps: Object.fromEntries([...whole.steps].filter(([, v]) => v.length > 0)),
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
    "  /** By chunk, the flights whose ground is level across them and reaches into it (G-2278): the run's ends, the ground along it, the outlines of its steps, whether the way's steps end at each end. */",
    "  readonly steps: Readonly<Record<string, readonly (readonly [readonly [number, number, number, number], readonly number[], readonly (readonly number[])[], readonly [boolean, boolean]])[]>>;",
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
    "  steps: {",
    ...Object.entries(t.steps).flatMap(([id, ss]) => [`    ${JSON.stringify(id)}: [`, ...ss.map(([run, ys, rings, open]) => `      [${list(run)}, ${list(ys)}, [${rings.map(list).join(", ")}], [${open.join(", ")}]],`), "    ],"]),
    "  },",
    "};",
    "",
  ].join("\n");

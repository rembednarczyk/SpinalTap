import { afterEach, describe, expect, it, vi } from "vitest";
import { type GroundPoint, segmentDistance } from "@seki/core";
import type * as WorldMap from "../src/content/world-map";
import type * as StreetProps from "../src/content/street-props";
import type * as BarrierRoom from "../src/content/barrier-room";
import { ALCHEMIA_CHUNK, WORLD_CHUNKS } from "../src/content/world-map";
import { LUBLIN_STREET_PROPS } from "../src/content/lublin";
import { clearOfGame, nearGame } from "../src/content/street-props";
import { nearFlight, pointsOf } from "../src/content/barrier-room";
import { GAME_SCENES } from "../src/content/game-scenes";
import { MAP_CHUNKS } from "../src/content/lublin/map-chunks";
import { boxOfPairs } from "../src/content/lublin/chunk-reach";
import { FLIGHT_RAMPS, LISTED_OVERHANG, chunkFlightRamps } from "../src/content/lublin/terrain-items";
import { HAND_PASSAGES, PASSAGE_OVERHANG, mapPassagesOf } from "../src/content/lublin/sites";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import { NOT_LOADED, enterQuay, overRegistry, text } from "./fixtures/tile-registry";

/**
 * The whole city's readers on a chunk's `props` and the furniture's clearance (ADR-0115 B3c2b): the passages by chunk,
 * the game's props by scene, the flights by chunk. Over the registry of the tiles round the start the start's chunks'
 * props, the furniture's clearance and the barriers' flights there are the city's, reading no chunk of the quay; a
 * place by W-3 reads it, and once its tiles are in, gives the city's answer.
 */

const CITY = lublinTables();
/** The start's chunks, both gates' and Trasa Podziemna's, Alchemia's with its market. */
const CHUNKS = ["krakowskie-2-0", "krakowskie-1-1", "stare-miasto-0-0", "stare-miasto-1-1", ALCHEMIA_CHUNK];
/** By W-3's tower, on the quay. */
const W3_SPOT = { x: 2491, z: 386 };

const chunkOf = (chunks: readonly WorldMap.ChunkDef[], id: string): WorldMap.ChunkDef => chunks.find((c) => c.id === id)!;
type Box = { minX: number; maxX: number; minZ: number; maxZ: number };
/** How far a box reaches past another, at most (m). */
const pastBounds = (b: Box, bounds: Box): number => Math.max(bounds.minX - b.minX, b.maxX - bounds.maxX, bounds.minZ - b.minZ, b.maxZ - bounds.maxZ, 0);

/** The flights' segments over the whole map: the ramps of `FLIGHT_RAMPS` and every chunk's lines (the one grid before B3c2b). */
const flightSegments = (): (readonly [GroundPoint, GroundPoint])[] => [
  ...FLIGHT_RAMPS.map((r) => [r.a, r.b] as const),
  ...MAP_CHUNKS.flatMap((c) =>
    (c.flights ?? []).flatMap((f) => {
      const line = pointsOf(f.line);
      return line.slice(1).map((p, k) => [line[k]!, p] as const);
    }),
  ),
];

afterEach(() => {
  setLublinTables(CITY);
  vi.resetModules();
});

describe("a chunk's props and the furniture's clearance by scene and by chunk (ADR-0115 B3c2b)", () => {
  it("makes the start's chunks' props over the registry round the start as the city's, a quay chunk's once its tiles are in", async () => {
    const registry = overRegistry();
    const wm = (await import("../src/content/world-map")) as typeof WorldMap;
    for (const id of CHUNKS) expect(text(chunkOf(wm.WORLD_CHUNKS, id).props), id).toBe(text(chunkOf(WORLD_CHUNKS, id).props));
    expect(() => chunkOf(wm.WORLD_CHUNKS, "nabrzeze-1-1").props).toThrow(NOT_LOADED);
    enterQuay(registry);
    expect(text(chunkOf(wm.WORLD_CHUNKS, "nabrzeze-1-1").props)).toBe(text(chunkOf(WORLD_CHUNKS, "nabrzeze-1-1").props));
  });

  it("keeps the start's furniture, passages and flights clear as the city does without the quay; W-3 once its tiles are in", async () => {
    const registry = overRegistry();
    const sp = (await import("../src/content/street-props")) as typeof StreetProps;
    const br = (await import("../src/content/barrier-room")) as typeof BarrierRoom;
    const items = CHUNKS.flatMap((id) => LUBLIN_STREET_PROPS[id] ?? []);
    // By every passage of the chunks round the start, just inside and outside its corridor, at its ends and middle.
    const passages = [...HAND_PASSAGES, ...MAP_CHUNKS.filter((c) => !c.id.startsWith("nabrzeze-")).flatMap(mapPassagesOf)];
    const byPassages = passages.flatMap((p) => {
      const len = Math.hypot(p.to.x - p.from.x, p.to.z - p.from.z);
      const [ux, uz] = [(p.to.x - p.from.x) / len, (p.to.z - p.from.z) / len];
      return [0.1, 0.5, 0.9].flatMap((t) => [0.95, 1.05].flatMap((s) => [1, -1].map((side) => ({ x: p.from.x + ux * len * t + uz * side * s * (p.width / 2 + 0.6), z: p.from.z + uz * len * t - ux * side * s * (p.width / 2 + 0.6) }))));
    });
    const points = [...items, ...byPassages];
    let [kept, flights] = [0, 0];
    for (const p of points) {
      for (const [r, pad] of [[0.3, 0], [2.5, 2.5]] as const) {
        const want = clearOfGame(p.x, p.z, r, pad);
        expect(sp.clearOfGame(p.x, p.z, r, pad), `${p.x},${p.z} r ${r}`).toBe(want);
        if (!want) kept++;
      }
      const near = nearFlight(p.x, p.z, 1.9);
      expect(br.nearFlight(p.x, p.z, 1.9), `${p.x},${p.z}`).toBe(near);
      if (near) flights++;
    }
    // Both answers among the points, or the test proves nothing.
    expect([kept > 10, kept < points.length * 2 - 10, flights > 0]).toEqual([true, true, true]);
    expect(() => sp.nearGame(W3_SPOT.x, W3_SPOT.z, 0.3)).toThrow(NOT_LOADED);
    enterQuay(registry);
    expect(sp.nearGame(W3_SPOT.x, W3_SPOT.z, 0.3)).toBe(nearGame(W3_SPOT.x, W3_SPOT.z, 0.3));
  });

  it("holds each scene's props in its site, each passage under its chunk's building and its flights by its bounds", () => {
    const inBox = (b: Box, x0: number, x1: number, z0: number, z1: number) => x0 >= b.minX && x1 <= b.maxX && z0 >= b.minZ && z1 <= b.maxZ;
    for (const s of GAME_SCENES) {
      for (const p of s.props) {
        const at = `${s.name} ${p.center.x},${p.center.z}`;
        expect(inBox(s.site, p.center.x, p.center.x, p.center.z, p.center.z), at).toBe(true);
        if (p.view.kind === "block") {
          const [hx, hz] = [p.view.size.x / 2, p.view.size.z / 2];
          expect(inBox(s.site, p.center.x - hx, p.center.x + hx, p.center.z - hz, p.center.z + hz), at).toBe(true);
        }
        // A prop's chunk holds its centre (`mapChunkOf`): the chunk meets the site.
        expect(MAP_CHUNKS.some((c) => inBox(c.bounds, p.center.x, p.center.x, p.center.z, p.center.z)), at).toBe(true);
      }
    }
    let [passages, worstPassage, worstFlight] = [0, 0, 0];
    for (const c of MAP_CHUNKS) {
      for (const p of c.passages ?? []) {
        passages++;
        expect(c.buildings.some((b) => b.id === p.building), `${c.id} ${p.building}`).toBe(true);
        const h = p.width / 2 + 0.3;
        worstPassage = Math.max(worstPassage, pastBounds({ minX: Math.min(p.from.x, p.to.x) - h, maxX: Math.max(p.from.x, p.to.x) + h, minZ: Math.min(p.from.z, p.to.z) - h, maxZ: Math.max(p.from.z, p.to.z) + h }, c.bounds));
      }
      for (const f of c.flights ?? []) worstFlight = Math.max(worstFlight, pastBounds(boxOfPairs(f.line), c.bounds));
      for (const r of chunkFlightRamps(c)) worstFlight = Math.max(worstFlight, pastBounds(boxOfPairs([r.a.x, r.a.z, r.b.x, r.b.z]), c.bounds));
    }
    expect(passages).toBeGreaterThan(40);
    expect(worstPassage).toBeLessThanOrEqual(PASSAGE_OVERHANG);
    expect(worstFlight).toBeLessThanOrEqual(LISTED_OVERHANG);
    // The hand-made passages' buildings are the map's, each in one chunk.
    for (const p of HAND_PASSAGES) expect(MAP_CHUNKS.filter((c) => c.buildings.some((b) => b.id === p.building)).length, p.building).toBe(1);
  });

  it("finds a flight near a point from the chunks round it as the scan over every flight does", () => {
    const segments = flightSegments();
    let [probes, near] = [0, 0];
    for (const [a, b] of segments) {
      const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const [ux, uz] = [(b.x - a.x) / len, (b.z - a.z) / len];
      for (const r of [1.9, 2.3]) {
        for (const s of [0.95, 1.05]) {
          for (const p of [a, { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, b]) {
            for (const q of [{ x: p.x - uz * r * s, z: p.z + ux * r * s }, { x: p.x + uz * r * s, z: p.z - ux * r * s }]) {
              const want = segments.some(([c, d]) => segmentDistance(q.x, q.z, c.x, c.z, d.x, d.z) < r);
              expect(nearFlight(q.x, q.z, r), `${q.x},${q.z} r ${r}`).toBe(want);
              probes++;
              if (want) near++;
            }
          }
        }
      }
    }
    expect(near).toBeGreaterThan(probes / 10);
    expect(probes - near).toBeGreaterThan(probes / 10);
  });
});

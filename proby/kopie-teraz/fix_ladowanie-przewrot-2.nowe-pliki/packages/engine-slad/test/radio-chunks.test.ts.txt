import { type AudioListenerPose, SCENERY_NEAR_UNLOAD_RADIUS } from "@seki/core";
import { type ChunkDef, WORLD_CHUNKS, distanceToRect } from "@seki/sim";
import { afterEach, describe, expect, it } from "vitest";
import { lublinTables, setLublinTables } from "../../sim/src/content/lublin/tile-slot";
import { chunkSpeakers, radioSpeakers, speakerMix } from "../src/audio/radio-speakers";
import { unionBounds } from "../src/renderer/far-city";
import { shuffled } from "./fixtures/split-market";

/**
 * The radio's speakers per chunk (ADR-0115 C2): those of the chunks in the near ring round the listener, which hear the
 * station the whole city's speakers give, and read no chunk beyond the ring.
 */

const pose = (x: number, z: number): AudioListenerPose => ({ position: { x, y: 1.6, z }, yaw: 0, speed: 0 });
const START = { x: 319.6, z: -64.9 };

/** The table with its reads of `props` counted. */
const counted = (reads: Set<string>): ChunkDef[] => WORLD_CHUNKS.map((c) => new Proxy(c, { get: (t, k, r) => (k === "props" && reads.add(t.id), Reflect.get(t, k, r) as unknown) }));

describe("the radio's speakers per chunk (ADR-0115 C2)", () => {
  const whole = radioSpeakers();
  const b = unionBounds(WORLD_CHUNKS);
  /** A walk over the city every 60 m, and steps from every speaker of the city. */
  const places = [
    ...Array.from({ length: Math.ceil((b.maxX - b.minX) / 60) }, (_, i) => Array.from({ length: Math.ceil((b.maxZ - b.minZ) / 60) }, (_, j) => ({ x: b.minX + i * 60, z: b.minZ + j * 60 }))).flat(),
    ...whole.map((s) => ({ x: s.position.x + 2, z: s.position.z - 1 })),
    // At the edge of a speaker's reach, in the chunks round it too.
    ...whole.flatMap((s) => [[22, 0], [-22, 0], [0, 22], [0, -22]].map(([dx, dz]) => ({ x: s.position.x + dx!, z: s.position.z + dz! }))),
  ];

  it("hears what the whole city's speakers give, walking and jumping", () => {
    expect(whole.length).toBeGreaterThan(5);
    for (const route of [places, shuffled(places, 3)]) {
      const at = chunkSpeakers();
      let heard = 0;
      for (const p of route) {
        const mix = speakerMix(pose(p.x, p.z), at({ x: p.x, y: 1.6, z: p.z }));
        expect(mix, `${p.x}, ${p.z}`).toEqual(speakerMix(pose(p.x, p.z), whole));
        if (mix) heard++;
      }
      expect(heard).toBeGreaterThanOrEqual(whole.length);
    }
  });

  it("reads only the chunks of the ring round the listener, and gives the same speakers on coming back", () => {
    const reads = new Set<string>();
    const at = chunkSpeakers(counted(reads));
    const start = at({ x: START.x, y: 0, z: START.z });
    expect(reads.size).toBeGreaterThan(0);
    for (const id of reads) expect(distanceToRect(START.x, START.z, WORLD_CHUNKS.find((c) => c.id === id)!.bounds)).toBeLessThanOrEqual(SCENERY_NEAR_UNLOAD_RADIUS);
    expect(reads.size).toBeLessThan(WORLD_CHUNKS.length);
    // Unchanged while the chunks round it are: the same array.
    expect(at({ x: START.x + 5, y: 0, z: START.z })).toBe(start);
    // Away (the Nabrzeże) and back: the start's speakers again, in the same order.
    const away = at({ x: 2690, y: 0, z: 100 });
    expect(away).not.toEqual(start);
    expect(at({ x: START.x, y: 0, z: START.z })).toEqual(start);
  });

  const CITY = lublinTables();
  afterEach(() => setLublinTables(CITY));

  it("leaves out a chunk whose map tile is not in, unread, and hears its speakers once the tile comes (G-2166)", () => {
    const at = { x: START.x, y: 0, z: START.z };
    const city = chunkSpeakers()(at);
    // A chunk of her ring with a sign that plays.
    const out = WORLD_CHUNKS.find((c) => distanceToRect(START.x, START.z, c.bounds) < 300 && radioSpeakers([c], []).length > 0)!.id;
    const own = radioSpeakers([WORLD_CHUNKS.find((c) => c.id === out)!], []);
    let inNow = false;
    setLublinTables({ ...CITY, keptSince: (id) => inNow || id !== out });
    const reads = new Set<string>();
    const speakers = chunkSpeakers(counted(reads));
    expect(speakers(at)).toEqual(city.filter((s) => !own.some((o) => o.label === s.label && o.position.x === s.position.x && o.position.z === s.position.z)));
    expect([reads.size > 0, reads.has(out)]).toEqual([true, false]);
    inNow = true;
    // She stands where she stood.
    expect(speakers(at)).toEqual(city);
  });
});

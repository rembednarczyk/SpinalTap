import { afterAll, describe, expect, it, vi } from "vitest";
import type { TerrainGrid } from "@seki/core";
import { GroundField, type GroundChunk } from "../src/world/ground";
import type * as Lazy from "../src/content/lazy";

/*
 * The readers in a hot loop over content made on first use (ADR-0115 B3b3b2c, the lesson of B3b3b2b): a `lazyArray` is a
 * Proxy, and a read through its trap each step or frame costs. Each such reader takes the plain value once made: the
 * interiors (`interiors()`, each step and frame), the scenes' lamps (each move of the eye), the streamer's level graph
 * (`worldNav()`, the level search) and the ground's chunks (a height many times a step). Every read through a
 * `lazyArray`'s trap is counted here; a hot reader makes none once warm. A shared worker may hold the content from an
 * earlier file with the real `lazyArray` (G-881): the registry is reset and the content imported after the stand-in.
 */
const traps = { n: 0 };
vi.resetModules();
vi.doMock("../src/content/lazy", async (importOriginal) => {
  const m = await importOriginal<typeof Lazy>();
  const counted = <T>(make: () => readonly T[]): readonly T[] =>
    new Proxy(m.lazyArray(make), {
      get: (t, key) => {
        traps.n++;
        return Reflect.get(t, key) as unknown;
      },
    });
  return { ...m, lazyArray: counted };
});
afterAll(() => {
  vi.doUnmock("../src/content/lazy");
  vi.resetModules();
});

describe("the hot readers of the content made on first use (ADR-0115 B3b3b2c)", () => {
  it("finds the interior and its floor at a point through no lazy array's trap", async () => {
    const { interiorAt, interiors } = await import("../src/content/interior-areas");
    const { interiorFloorAt } = await import("../src/content/interior-floors");
    const points = interiors().map((i) => {
      const r = i.rooms[0]!;
      return { id: i.id, p: { x: (r.minX + r.maxX) / 2, y: r.bottom + 0.5, z: (r.minZ + r.maxZ) / 2 } };
    });
    for (const { id, p } of points) interiorFloorAt(p, interiorAt(p, id, 0.5)?.id ?? null);
    traps.n = 0;
    let found = 0;
    for (const { id, p } of points) {
      const at = interiorAt(p, id, 0.5);
      if (at) found++;
      interiorFloorAt(p, at?.id ?? null);
      interiorAt({ ...p, y: p.y + 500 });
    }
    expect(found).toBeGreaterThan(points.length / 2);
    expect(traps.n).toBe(0);
  });

  it("reads the scenes' lamps of every group through no lazy array's trap once the list is read", async () => {
    const { SCENE_LAMP_GROUPS } = await import("../src/content/district-targ");
    const groups = [...SCENE_LAMP_GROUPS];
    for (const g of groups) void g.lamps.length;
    traps.n = 0;
    let sum = 0;
    for (const g of groups) for (const l of g.lamps) sum += l.at.x + g.centre.x;
    expect(Number.isFinite(sum)).toBe(true);
    expect(traps.n).toBe(0);
  });

  it("gives the streamer the city's level graph as plain arrays", async () => {
    const { worldNav, WORLD_NAV } = await import("../src/content/world-map");
    const { WorldStreamer } = await import("../src/world/streaming");
    const { IdAllocator } = await import("../src/world/factory");
    const nav = new WorldStreamer(new IdAllocator()).nav;
    expect(nav).toBe(worldNav());
    expect(Object.getOwnPropertyDescriptor(nav, "nodes")?.get).toBeUndefined();
    expect(Object.getOwnPropertyDescriptor(nav, "edges")?.get).toBeUndefined();
    expect(WORLD_NAV.nodes).toEqual(nav.nodes);
  });

  // B3b3b2d: a record made on first use for a reader that looks once (`lazyFields`) is a getter over `lazy`; a hot loop
  // holds the plain record instead: the interiors' rooms (P-1's over the metro door's steps), Alchemia's vaults in the
  // ground and the stage's places the square's passers-by take each step.
  it("holds plain records in the interiors' rooms, Alchemia's vaults and the stage's places, no getter", async () => {
    const { interiors } = await import("../src/content/interior-areas");
    const { ALCHEMIA_VAULTS } = await import("../src/content/alchemia");
    const { STAGE_CHUNK, stageStop } = await import("../src/content/ck-stage");
    const getters = (o: object): string[] => Object.entries(Object.getOwnPropertyDescriptors(o)).flatMap(([k, d]) => (d.get ? [k] : []));
    const rooms = interiors().flatMap((i) => i.rooms.map((r) => [i.id, r] as const));
    const vaults = ALCHEMIA_VAULTS.map((v, i) => [`vault ${i}`, v] as const);
    const stops = Array.from({ length: 24 * 9 }, (_, i) => stageStop(7, STAGE_CHUNK, i % 9, { seconds: Math.floor(i / 9) * 3600 })).flatMap((s, i) =>
      s ? [[`stop ${i}`, s.spot] as const, [`stop ${i} at`, s.spot.at] as const] : [],
    );
    expect(stops.length).toBeGreaterThan(0);
    expect([...rooms, ...vaults, ...stops].filter(([, r]) => getters(r).length > 0).map(([n]) => n)).toEqual([]);
  });

  it("reads each chunk's terrain and decks once, not on each height", () => {
    const reads = { n: 0 };
    const grid: TerrainGrid = { originX: 0, originZ: 0, cell: 10, cols: 3, rows: 3, heights: [0, 1, 2, 1, 2, 3, 2, 3, 4] };
    const chunk = (minX: number): GroundChunk => ({
      bounds: { minX, maxX: minX + 20, minZ: 0, maxZ: 20 },
      get terrain() {
        reads.n++;
        return { ...grid, originX: minX };
      },
      get decks() {
        reads.n++;
        return undefined;
      },
    });
    const field = new GroundField([chunk(0), chunk(20)]);
    const made = reads.n;
    let sum = 0;
    for (let i = 0; i < 200; i++) sum += field.heightAt((i * 0.2) % 40, (i * 0.1) % 20) + (field.onLowDeck(i % 40, 5) ? 1 : 0);
    expect(Number.isFinite(sum)).toBe(true);
    expect(made).toBeLessThanOrEqual(4);
    expect(reads.n).toBe(made);
  });
});

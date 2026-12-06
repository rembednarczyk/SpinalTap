import { describe, expect, it } from "vitest";
import { LUBLIN_STREET_PROPS } from "../src/content/lublin";
import { MAP_CHUNKS } from "../src/content/lublin/sites";
import { WORLD_STREET_PROPS, chunkStreetProps, streetPropsNear } from "../src/content/street-props";
import { bodyNear, furnitureNear } from "../src/content/furniture-index";
import { facadeDoorsAt, facadeDoorsOf } from "../src/content/barrier-room";
import { benchSeatNear } from "../src/content/activity-spots";
import { stopsAlong } from "../src/content/traffic";
import { furnitureRadius, solidRadius } from "../src/content/lublin/furniture";

/**
 * The street furniture by chunk (ADR-0115 point 7): each chunk computed alone, from the chunks
 * within reach of it, is the chunk of the pass over the whole map, in any order the chunks are
 * asked for; and a reader of one place gets that place's pieces of the whole city.
 */
const fresh = () => chunkStreetProps(MAP_CHUNKS, LUBLIN_STREET_PROPS);
const IDS = MAP_CHUNKS.map((c) => c.id);
/** The whole map's pass: every chunk of one instance, in the table's order. */
const WHOLE = (() => {
  const all = fresh();
  return new Map(IDS.map((id) => [id, all.propsOf(id)]));
})();

describe("the street furniture by chunk (ADR-0115)", () => {
  it("has every piece of the map inside its chunk's rectangle, which the chunks' reach counts on", () => {
    for (const c of MAP_CHUNKS) {
      const b = c.bounds;
      const out = (LUBLIN_STREET_PROPS[c.id] ?? []).filter((i) => i.x < b.minX || i.x > b.maxX || i.z < b.minZ || i.z > b.maxZ);
      expect(out.map((i) => `${i.prop} ${i.x},${i.z}`), c.id).toEqual([]);
    }
  });

  it("gives each chunk alone the whole map's pieces, from its neighbourhood only", () => {
    const touch = (a: (typeof MAP_CHUNKS)[number]["bounds"], b: (typeof MAP_CHUNKS)[number]["bounds"]) => a.minX <= b.maxX && b.minX <= a.maxX && a.minZ <= b.maxZ && b.minZ <= a.maxZ;
    const ring = (ids: ReadonlySet<string>) => new Set(MAP_CHUNKS.filter((c) => MAP_CHUNKS.some((k) => ids.has(k.id) && touch(k.bounds, c.bounds))).map((c) => c.id));
    let most = 0;
    for (const c of MAP_CHUNKS) {
      const street = fresh();
      expect(street.propsOf(c.id), c.id).toEqual(WHOLE.get(c.id));
      // Stalls, figures and chains reach a few metres: a chain's holder in a chunk touching it, kept by
      // the stalls and pieces of the chunks touching that one. Two rings.
      const near = ring(ring(new Set([c.id])));
      expect(street.clearSoFar().filter((k) => !near.has(k)), c.id).toEqual([]);
      most = Math.max(most, street.clearSoFar().length);
    }
    expect(most).toBeLessThan(IDS.length);
  });

  it("keeps a stall's stock, a figure's piece and a chain's holder across a chunk's edge", () => {
    // Each chunk's pieces moved off the city (where nothing of the game stands) and cut by a 5 x 5
    // grid into chunks of their own: the stock, the figures and the chains then lie across their
    // edges, and the small chunks must keep what the one big chunk keeps.
    const SHIFT = 6000;
    let pieces = 0;
    for (const c of MAP_CHUNKS) {
      const items = (LUBLIN_STREET_PROPS[c.id] ?? []).map((i) => ({ ...i, x: i.x + SHIFT }));
      const b = { minX: c.bounds.minX + SHIFT, maxX: c.bounds.maxX + SHIFT, minZ: c.bounds.minZ, maxZ: c.bounds.maxZ };
      const [w, d] = [(b.maxX - b.minX) / 5, (b.maxZ - b.minZ) / 5];
      const small = Array.from({ length: 25 }, (_, k) => ({ id: `s${k}`, bounds: { minX: b.minX + (k % 5) * w, maxX: b.minX + ((k % 5) + 1) * w, minZ: b.minZ + Math.floor(k / 5) * d, maxZ: b.minZ + (Math.floor(k / 5) + 1) * d } }));
      const raw: Record<string, typeof items> = {};
      for (const i of items) {
        const s = small.find((q) => i.x >= q.bounds.minX && i.x <= q.bounds.maxX && i.z >= q.bounds.minZ && i.z <= q.bounds.maxZ)!;
        (raw[s.id] ??= []).push(i);
      }
      // Then each small chunk shrunk to its pieces' box: the chunks no longer meet, and a chain's far end may lie between them.
      const shrunk = small.flatMap((q) => {
        const own = raw[q.id] ?? [];
        if (own.length === 0) return [];
        const xs = own.map((i) => i.x);
        const zs = own.map((i) => i.z);
        return [{ id: q.id, bounds: { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) } }];
      });
      const one = chunkStreetProps([{ id: "one", bounds: b }], { one: items })
        .propsOf("one")
        .map((i) => JSON.stringify(i))
        .sort();
      for (const layout of [small, shrunk]) {
        const cut = chunkStreetProps(layout, raw);
        const parts = layout.flatMap((q) => cut.propsOf(q.id)).map((i) => JSON.stringify(i)).sort();
        expect(parts, c.id).toEqual(one);
        pieces += parts.length;
      }
    }
    expect(pieces).toBeGreaterThan(10000);
  });

  it("gives the same pieces in the table's order, backwards and interleaved", () => {
    const interleaved = IDS.map((_, i) => IDS[(i * 7) % IDS.length]!);
    expect(new Set(interleaved).size).toBe(IDS.length);
    for (const order of [[...IDS].reverse(), interleaved]) {
      const street = fresh();
      for (const id of order) expect(street.propsOf(id), id).toEqual(WHOLE.get(id));
    }
  });

  it("is the game's `WORLD_STREET_PROPS`, by chunk in the table's order", () => {
    expect(Object.keys(WORLD_STREET_PROPS)).toEqual(IDS);
    for (const id of IDS) expect(WORLD_STREET_PROPS[id], id).toEqual(WHOLE.get(id));
  });

  it("gives a reader of a place the whole city's pieces there, in their order", () => {
    const all = IDS.flatMap((id) => WHOLE.get(id)!);
    for (const box of [
      { minX: 690, maxX: 770, minZ: 170, maxZ: 300 },
      { minX: 600, maxX: 610, minZ: -40, maxZ: 0 },
      { minX: 650, maxX: 660, minZ: -230, maxZ: -225 },
      { minX: 0, maxX: 2000, minZ: -1000, maxZ: 1000 },
    ]) {
      for (const reach of [0, 4, 12]) {
        const inside = (i: { x: number; z: number }) => i.x >= box.minX - reach && i.x <= box.maxX + reach && i.z >= box.minZ - reach && i.z <= box.maxZ + reach;
        expect(streetPropsNear(box, reach).filter(inside)).toEqual(all.filter(inside));
      }
    }
  });
});

describe("the readers of the street furniture by 16 m cell (ADR-0115)", () => {
  const all = Object.values(WORLD_STREET_PROPS).flat();
  // Round every 23rd piece and on the cells' edges: where a cell's chunks decide.
  const points = all.filter((_, k) => k % 23 === 0).flatMap((i) => [[i.x, i.z], [Math.floor(i.x / 16) * 16, i.z + 3.3], [i.x - 9.5, Math.floor(i.z / 16) * 16 + 15.99]] as const);

  it("finds the furniture of the 3 x 3 cells round a point, cell by cell in the whole city's order", () => {
    const cell = (v: number) => Math.floor(v / 16);
    // The whole city's pieces by cell, once and in its order: the expected side is then a lookup per
    // cell, not a pass over the city per cell (that pass took 3 to 21 s on CI, 6.12).
    const byCell = new Map<string, (typeof all)[number][]>();
    for (const i of all) {
      const key = `${cell(i.x)},${cell(i.z)}`;
      const list = byCell.get(key);
      if (list) list.push(i);
      else byCell.set(key, [i]);
    }
    const round = (x: number, z: number, solid: (i: (typeof all)[number]) => boolean) =>
      [-1, 0, 1].flatMap((dx) => [-1, 0, 1].flatMap((dz) => (byCell.get(`${cell(x) + dx},${cell(z) + dz}`) ?? []).filter(solid)));
    for (const [x, z] of points) {
      expect(furnitureNear(x, z).map((p) => p.item)).toEqual(round(x, z, (i) => furnitureRadius(i) > 0));
      expect(bodyNear(x, z).map((p) => p.item)).toEqual(round(x, z, (i) => solidRadius(i) > 0));
    }
  });

  it("finds every facade's door within 4 m of a point", () => {
    const doors = all.filter((i) => i.prop === "door");
    expect(doors.length).toBeGreaterThan(100);
    for (const [x, z] of points) {
      const near = doors.filter((d) => Math.abs(d.x - x) < 4 && Math.abs(d.z - z) < 4).map((d) => `${d.x},${d.z}`);
      const found = facadeDoorsAt(x, z).filter((d) => Math.abs(d.x - x) < 4 && Math.abs(d.z - z) < 4).map((d) => `${d.x},${d.z}`);
      expect(found).toEqual(near);
    }
  });
});

describe("the readers' reaches across a chunk's edge (ADR-0115, laid by hand)", () => {
  // Off the city, chunks 2 m apart, a door, a bench and two stops each just past a neighbour's edge:
  // a reader that looked only in the chunks its place meets would miss them. Today's map has no such
  // piece, so only this pins the readers' reaches (the door's 4 m, the stop's 10 m, the bench's snap).
  const like = (prop: string) => Object.values(LUBLIN_STREET_PROPS).flat().find((i) => i.prop === prop)!;
  const X = 6000;
  const raw = {
    b: [{ ...like("door"), x: X + 99, z: 40, yaw: 0 }, { ...like("bench"), x: X + 99, z: 70, yaw: 0 }],
    north: [{ ...like("bus-stop"), x: X + 50, z: 118, yaw: 0 }],
    south: [{ ...like("bus-stop"), x: X + 50, z: 102, yaw: Math.PI }],
  };
  const cut = chunkStreetProps(
    [
      { id: "a", bounds: { minX: X, maxX: X + 96, minZ: 0, maxZ: 96 } },
      { id: "b", bounds: { minX: X + 98, maxX: X + 200, minZ: 0, maxZ: 96 } },
      { id: "south", bounds: { minX: X, maxX: X + 96, minZ: 98, maxZ: 103 } },
      { id: "lane", bounds: { minX: X, maxX: X + 96, minZ: 105, maxZ: 115 } },
      { id: "north", bounds: { minX: X, maxX: X + 96, minZ: 117, maxZ: 130 } },
    ],
    raw,
  );
  const one = chunkStreetProps([{ id: "one", bounds: { minX: X, maxX: X + 200, minZ: 0, maxZ: 130 } }], { one: Object.values(raw).flat() });

  it("keeps every piece laid", () => {
    expect(["a", "b", "south", "lane", "north"].flatMap((id) => cut.propsOf(id)).length).toBe(4);
  });

  it("finds a facade's door in the next chunk within 4 m of a cell", () => {
    const [cx, cz] = [Math.floor((X + 95.5) / 16), Math.floor(40 / 16)];
    expect(facadeDoorsOf(one, cx, cz)).toHaveLength(1);
    expect(facadeDoorsOf(cut, cx, cz)).toEqual(facadeDoorsOf(one, cx, cz));
  });

  it("finds a bench in the next chunk within the snap of a spot", () => {
    expect(benchSeatNear(one, X + 90, 70)).not.toBeNull();
    expect(benchSeatNear(cut, X + 90, 70)).toEqual(benchSeatNear(one, X + 90, 70));
  });

  it("finds a stop in the next chunk within 10 m right of a lane", () => {
    const lane: [number, number][] = [[X + 10, 110], [X + 90, 110]];
    expect(stopsAlong(lane, one)).toHaveLength(1);
    expect(stopsAlong(lane, cut)).toEqual(stopsAlong(lane, one));
  });
});

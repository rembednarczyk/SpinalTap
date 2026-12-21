import { afterEach, describe, expect, it, vi } from "vitest";
import { LUBLIN_STREET_PROPS } from "../src/content/lublin";
import { MAP_CHUNKS } from "../src/content/lublin/sites";
import { PIECE_REACH, WORLD_STREET_PROPS, chunkStreetProps, piecesReach, streetPropsNear } from "../src/content/street-props";
import { bodyNear, furnitureNear } from "../src/content/furniture-index";
import { facadeDoorsAt, facadeDoorsOf } from "../src/content/barrier-room";
import { benchSeatNear } from "../src/content/activity-spots";
import { stopsAlong } from "../src/content/traffic";
import { chainSegments, furnitureRadius, solidRadius } from "../src/content/lublin/furniture";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import type * as FurnitureIndex from "../src/content/furniture-index";
import type * as ActivitySpots from "../src/content/activity-spots";

/**
 * The street furniture by chunk (ADR-0115 point 7): each chunk computed alone, from the chunks
 * within reach of it, is the chunk of the pass over the whole map, in any order the chunks are
 * asked for; and a reader of one place gets that place's pieces of the whole city.
 */
const fresh = () => chunkStreetProps(MAP_CHUNKS, LUBLIN_STREET_PROPS);
const IDS = MAP_CHUNKS.map((c) => c.id);
/** How far round a chunk the furniture's pieces read others (the data's, `piecesReach`). */
const REACH = piecesReach(LUBLIN_STREET_PROPS);
/** The chunks whose rectangle meets `box` grown by `reach` along either axis. */
const within = (box: { minX: number; maxX: number; minZ: number; maxZ: number }, reach: number): ReadonlySet<string> =>
  new Set(MAP_CHUNKS.filter((c) => c.bounds.minX <= box.maxX + reach && c.bounds.maxX >= box.minX - reach && c.bounds.minZ <= box.maxZ + reach && c.bounds.maxZ >= box.minZ - reach).map((c) => c.id));
/** A fresh instance whose raw rows note the chunks read. */
const noting = () => {
  const rows = new Set<string>();
  const raw = new Proxy(LUBLIN_STREET_PROPS, { get: (t, k, r) => (typeof k === "string" && rows.add(k), Reflect.get(t, k, r) as unknown) });
  return { street: chunkStreetProps(MAP_CHUNKS, raw), rows };
};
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

  it("gives each chunk alone the whole map's pieces, from the pieces within `piecesReach` of it only (B3c6d1e step 3, Z11b)", () => {
    const touch = (a: (typeof MAP_CHUNKS)[number]["bounds"], b: (typeof MAP_CHUNKS)[number]["bounds"]) => a.minX <= b.maxX && b.minX <= a.maxX && a.minZ <= b.maxZ && b.minZ <= a.maxZ;
    const ring = (ids: ReadonlySet<string>) => new Set(MAP_CHUNKS.filter((c) => MAP_CHUNKS.some((k) => ids.has(k.id) && touch(k.bounds, c.bounds))).map((c) => c.id));
    let most = 0;
    for (const c of MAP_CHUNKS) {
      const { street, rows } = noting();
      expect(street.propsOf(c.id), c.id).toEqual(WHOLE.get(c.id));
      // Stalls, figures and chains reach a few metres, piece by piece: the chunks whose rows and pieces it reads lie within
      // the reach the data give (the longest chain, its holder, the holder's stall or host), of the chunks touching it.
      const near = within(c.bounds, REACH);
      expect([...rows].filter((k) => !near.has(k)), c.id).toEqual([]);
      expect(street.clearSoFar().filter((k) => !near.has(k)), c.id).toEqual([]);
      expect(street.clearSoFar().filter((k) => !ring(new Set([c.id])).has(k)), c.id).toEqual([]);
      most = Math.max(most, street.clearSoFar().length);
    }
    expect(most).toBeLessThan(IDS.length);
  });

  it("makes a cell's pieces alone, as the whole chunk has them there, reading the pieces within `piecesReach` of the cell only (B3c6d1e step 3)", () => {
    let pieces = 0;
    let cells = 0;
    for (const c of MAP_CHUNKS) {
      const b = c.bounds;
      // Cells of 16 m on the grid of the furniture's index, every third along either axis, one on the chunk's far edge.
      for (let x = Math.floor(b.minX / 16) * 16; x <= b.maxX; x += 48) {
        for (let z = Math.floor(b.minZ / 16) * 16; z <= b.maxZ; z += 48) {
          const cell = { minX: x, maxX: x + 16, minZ: z, maxZ: z + 16 };
          const { street, rows } = noting();
          const got = street.piecesIn(c.id, cell);
          expect(got, `${c.id} ${x},${z}`).toEqual(WHOLE.get(c.id)!.filter((i) => i.x >= x && i.x <= x + 16 && i.z >= z && i.z <= z + 16));
          const near = within(cell, REACH);
          expect([...rows].filter((k) => !near.has(k)), `${c.id} ${x},${z}`).toEqual([]);
          pieces += got.length;
          cells++;
        }
      }
    }
    expect(pieces).toBeGreaterThan(1000);
    expect(cells).toBeGreaterThan(200);
  });

  it("reaches as far as the data's longest chain, its holder and the holder's stall or host (Z11b, as `terrainReach`)", () => {
    const chain = (i: (typeof all)[number]) => Math.max(0, ...chainSegments(i).map((c) => Math.max(Math.abs(c.to.x - i.x), Math.abs(c.to.z - i.z))));
    const all = Object.values(LUBLIN_STREET_PROPS).flat();
    const longest = all.reduce((a, b) => (chain(b) > chain(a) ? b : a));
    expect(chain(longest)).toBeGreaterThan(1);
    expect(REACH).toBeLessThan(20);
    // The longest chain alone gives the reach; with no chain, the holder's box and its host's reach are left.
    expect(piecesReach({ one: [longest] })).toBe(REACH);
    expect(piecesReach({})).toBe(REACH - chain(longest));
    expect(piecesReach({})).toBeGreaterThan(PIECE_REACH);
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

  it("hangs every flower basket on a lamp the game kept, none in the air where its lamp gave way (G-1551)", () => {
    const lamps = [...WHOLE.values()].flat().filter((i) => i.prop === "lamp-pastoral" || i.prop === "lamp-candelabra");
    const hung = [...WHOLE.values()].flat().filter((i) => i.prop === "hanging-basket");
    expect(hung.length).toBeGreaterThan(0);
    expect(hung.filter((b) => !lamps.some((l) => Math.hypot(l.x - b.x, l.z - b.z) <= 0.3)).map((b) => `${b.x},${b.z}`)).toEqual([]);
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

/*
 * A piece read for its footprint reads no terrain (ADR-0115 B3c6d1e step 5): its height comes on the first read of its
 * `y`. The furniture's index answers the crowd's seats and lanes by footprints, and a piece of the next chunk made with its
 * height made that chunk's terrain whole, which reads the chunks touching it: a chunk's crowd read two rings of chunks.
 */
describe("the street furniture's footprints without their ground (ADR-0115 B3c6d1e step 5)", () => {
  const CITY = lublinTables();
  afterEach(() => {
    setLublinTables(CITY);
    vi.resetModules();
  });

  it("answers the index round a chunk's edge reading no chunk's terrain, a piece's ground on the read of its height", async () => {
    const terrain: string[] = [];
    const chunks = CITY.chunks.map((c) => new Proxy(c, { get: (t, k, r) => (k === "terrain" && terrain.push(c.id), Reflect.get(t, k, r) as unknown) }));
    setLublinTables({ ...CITY, chunks });
    vi.resetModules();
    const { bodyNear: near, bodyClearance } = (await import("../src/content/furniture-index")) as typeof FurnitureIndex;
    // The deptak's edge between Krakowskie and the Old Town, and the Old Town's between its two rows of chunks.
    const pieces = [near(459, 60), near(612, -40)].flat();
    expect([pieces.length > 10, Number.isFinite(bodyClearance(459, 60)), terrain]).toEqual([true, true, []]);
    expect(pieces.every((f) => Number.isFinite(f.item.y))).toBe(true);
    expect(terrain.length).toBeGreaterThan(0);
  });

  it("makes the passers-by's spots of every chunk by their walls and benches alone, their ground on the read of their height", async () => {
    const terrain: string[] = [];
    const chunks = CITY.chunks.map((c) => new Proxy(c, { get: (t, k, r) => (k === "terrain" && terrain.push(c.id), Reflect.get(t, k, r) as unknown) }));
    setLublinTables({ ...CITY, chunks });
    vi.resetModules();
    const { activitySpotsOf } = (await import("../src/content/activity-spots")) as typeof ActivitySpots;
    const spots = MAP_CHUNKS.flatMap((c) => activitySpotsOf(c.id));
    expect([spots.length > 20, spots.every((s) => Number.isFinite(s.at.x + s.at.z)), terrain]).toEqual([true, true, []]);
    expect(spots.every((s) => Number.isFinite(s.at.y))).toBe(true);
    expect(terrain.length).toBeGreaterThan(0);
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { BARRIER_THICKNESS, LAMP_HOSTS, LAMP_PIER, LOW_WALL, STANDING_LAMPS, type StreetPropItem, barrierLayout, lampMount as coreLampMount, lampPier, lampPierHalf, pierTop, segmentDistance, withLampMount } from "@seki/core";
import { lampHost, lampHostWall } from "../src/content/lamp-hosts";
import { FARA_RUIN_IDS } from "../src/content/lublin/fara-pad";
import { LAMP_WALLS, LINE_REACH, STREET_PROPS_ON_WALLS, crownAt, lampReads } from "../src/content/lamps-on-walls";
import type * as LampsOnWalls from "../src/content/lamps-on-walls";
import type * as StreetProps from "../src/content/street-props";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import type { LublinChunkData } from "../src/content/lublin/types";
import { LAMP_HOST_BOX } from "../src/content/lamp-hosts";
import { LUBLIN_STREET_PROPS } from "../src/content/lublin";
import { LAMP_PIER_SOLID, furniturePrisms, lampMount } from "../src/content/lublin/furniture";
import { MAP_CHUNKS } from "../src/content/lublin/sites";
import { groundY } from "../src/content/lublin/terrain";
import { WORLD_BARRIERS, barriersNear } from "../src/content/world-barriers";
import { WORLD_STREET_PROPS, streetChunksNear } from "../src/content/street-props";

/**
 * G-1122 (the user's decision of 5.12): a street lamp on the line of a low wall stands on its
 * crown, the wall unbroken under it, its post as much shorter as the wall is high. The castle
 * steps' balustrades (w231832094, w231832095) carry the two candelabra of the report; every lamp
 * of the city on a low wall's line is held to the same. The crown is read off the drawn pieces
 * here, as the renderer shears them, not through the layer's own reading.
 */

const STEPS_CHUNK = "podzamcze-1-0";
const CASTLE_STEPS = [
  { x: 792, z: 248.5, wall: "w231832095" },
  { x: 796.4, z: 237.2, wall: "w231832094" },
];

/** The low walls' pieces of a chunk drawn at (x, z), with the crown there (the top of the cap, along the rise). */
const piecesAt = (chunk: string, x: number, z: number): { item: StreetPropItem; crown: number }[] =>
  (WORLD_BARRIERS[chunk] ?? []).flatMap((p) => {
    const b = barrierLayout(p.variant);
    const [dx, dz] = [x - p.x, z - p.z];
    const along = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw);
    const across = dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw);
    const on = LAMP_HOSTS.has(b.kind) && Math.abs(along) <= b.length / 2 + 0.02 && Math.abs(across) <= BARRIER_THICKNESS[b.kind] / 2;
    return on ? [{ item: p, crown: p.y + b.height + (b.rise * along) / b.length }] : [];
  });

const wallLine = (id: string): { x: number; z: number }[] =>
  MAP_CHUNKS.flatMap((c) => c.barriers ?? [])
    .filter((b) => b.id === id)
    .flatMap((b) => Array.from({ length: b.line.length >> 1 }, (_, k) => ({ x: b.line[2 * k]!, z: b.line[2 * k + 1]! })));

const offLine = (p: { x: number; z: number }, line: readonly { x: number; z: number }[]): number =>
  Math.min(...line.slice(1).map((b, k) => segmentDistance(p.x, p.z, line[k]!.x, line[k]!.z, b.x, b.z)));

/**
 * A lamp on its crown: its foot on the drawn crown within 2 cm, the wall drawn `reach` either side
 * of it (its pier's half, or more where the wall runs on), its post short by the crown's height.
 * Its solid is the wall's pier (the curator's review of #1408): square to the wall, from the ground
 * up to `LAMP_PIER.top` over the crown, out of the wall's faces by at most 5 cm, of the wall's kind
 * and material as drawn; and the lamp's shaft out of it, no pedestal of its own.
 */
const expectOnCrown = (chunk: string, l: StreetPropItem, reach?: number): void => {
  const at = `${l.prop} (${l.x}; ${l.z})`;
  const here = piecesAt(chunk, l.x, l.z);
  expect(here.length, `${at}: a low wall's piece under it`).toBeGreaterThan(0);
  expect(Math.abs(l.y - here[0]!.crown), `${at}: its foot on the crown`).toBeLessThanOrEqual(0.02);
  const p = here[0]!.item;
  const wall = barrierLayout(p.variant);
  const r = reach ?? lampPierHalf(wall.kind);
  for (const s of [-r, r]) expect(piecesAt(chunk, l.x + Math.sin(p.yaw) * s, l.z + Math.cos(p.yaw) * s).length, `${at}: the wall ${s} m along`).toBeGreaterThan(0);
  expect(Math.abs(lampMount(l.variant) - (l.y - groundY(l.x, l.z)))).toBeLessThanOrEqual(0.06);
  const { top, ...of } = lampPier(l.variant);
  expect(of, `${at}: its pier of the wall`).toEqual({ host: wall.kind, material: wall.material });
  // The wall's crown along the pier stays under its cap (a slope, a step where two stretches meet).
  const half = lampPierHalf(wall.kind);
  const crowns = [-1, -0.5, 0, 0.5, 1].flatMap((k) => piecesAt(chunk, l.x + Math.sin(p.yaw) * half * k, l.z + Math.cos(p.yaw) * half * k).map((c) => c.crown));
  expect(Math.max(...crowns) - l.y, `${at}: the crown under its pier's cap`).toBeLessThanOrEqual(top - LAMP_PIER.cap);
  const turn = (((l.yaw - p.yaw) / (Math.PI / 2)) % 1 + 1) % 1;
  expect(Math.min(turn, 1 - turn), `${at}: square to the wall`).toBeLessThan(1e-9);
  const standing = furniturePrisms({ ...l, variant: l.variant % 65536 });
  const [pier, post] = furniturePrisms(l);
  expect(standing).toHaveLength(1);
  expect([pier!.bottom, pier!.top]).toEqual([expect.closeTo(-lampMount(l.variant) - 0.3, 6), expect.closeTo(top, 6)]);
  // The pier's corners across the wall: out of its faces by the cap's few centimetres.
  const across = Math.max(...pier!.points.map((q) => Math.abs(q.x * Math.cos(p.yaw) - q.z * Math.sin(p.yaw))));
  expect(across - BARRIER_THICKNESS[wall.kind] / 2, `${at}: the pier past the wall's face`).toBeLessThanOrEqual(0.05 + 1e-6);
  expect(Math.max(...post!.points.map((q) => Math.hypot(q.x, q.z))), `${at}: a shaft, no pedestal on the pier`).toBeLessThan(BARRIER_THICKNESS[wall.kind] / 2);
  expect(post!.top).toBeCloseTo(standing[0]!.top - lampMount(l.variant), 6);
};

describe("lamps on the low walls' crowns (G-1122)", () => {
  it("stands the castle steps' candelabra on their balustrades, the walls unbroken, their posts a wall shorter", () => {
    const lamps = STREET_PROPS_ON_WALLS[STEPS_CHUNK]!.filter((i) => i.prop === "lamp-candelabra");
    for (const s of CASTLE_STEPS) {
      const l = lamps.find((i) => Math.hypot(i.x - s.x, i.z - s.z) < 0.5);
      expect(l, `the candelabrum by (${s.x}; ${s.z})`).toBeDefined();
      expect(offLine(l!, wallLine(s.wall))).toBeLessThan(0.01);
      expect(lampMount(l!.variant)).toBeGreaterThanOrEqual(0.8);
      expectOnCrown(STEPS_CHUNK, l!, 1);
    }
  });

  it("takes a pastoral's hanging basket along to its new foot, its bar as high over the pavement as before", () => {
    const before = WORLD_STREET_PROPS[STEPS_CHUNK]!;
    const after = STREET_PROPS_ON_WALLS[STEPS_CHUNK]!;
    const pairs = before.flatMap((l, k) => (l.prop === "lamp-pastoral" && lampMount(after[k]!.variant) > 0 ? [{ from: l, to: after[k]! }] : []));
    const baskets = pairs.flatMap(({ from, to }) => before.flatMap((b, k) => (b.prop === "hanging-basket" && b.x === from.x && b.z === from.z ? [{ from, to, k }] : [])));
    expect(baskets.length).toBeGreaterThan(0);
    for (const { from, to, k } of baskets) {
      expect([after[k]!.x, after[k]!.z]).toEqual([to.x, to.z]);
      expect(after[k]!.y).toBeCloseTo(to.y - lampMount(to.variant), 6);
      expect(Math.abs(after[k]!.y - from.y)).toBeLessThan(0.1);
    }
  });

  it("stands every lamp of the city on a low wall's line on its crown, or leaves it on the ground where the game cut the wall away", () => {
    // The chunks with a lamp of the map on a low wall's line: the only ones the layer changes.
    const chunks = Object.entries(LUBLIN_STREET_PROPS)
      .filter(([, items]) => items.some((i) => lampHost(i) !== null))
      .map(([id]) => id);
    expect(chunks.length).toBeGreaterThan(0);
    let mounted = 0;
    for (const id of chunks) {
      for (const l of STREET_PROPS_ON_WALLS[id]!.filter((i) => STANDING_LAMPS.has(i.prop))) {
        if (lampMount(l.variant) > 0) {
          mounted++;
          expectOnCrown(id, l);
        } else if (lampHost(l) !== null) expect(piecesAt(id, l.x, l.z), `${l.prop} (${l.x}; ${l.z}) on the ground: no wall drawn there`).toEqual([]);
      }
    }
    expect(mounted).toBeGreaterThanOrEqual(CASTLE_STEPS.length);
  });

  it("reads for a lamp the walls whose line comes within `LINE_REACH` of its foot alone, every piece under its pier among them (B3c6d1e step 3, Z11b)", () => {
    // Every lamp on a low wall's line, mounted or left on the ground: the pieces of the chunks round its foot drawn under
    // a sample of a pier of the widest half, along and across the lamp, are among the pieces of the lines read.
    const half = Math.max(...[...LAMP_HOSTS].map(lampPierHalf));
    let feet = 0;
    let covered = 0;
    for (const [id, items] of Object.entries(LUBLIN_STREET_PROPS)) {
      for (const i of items) {
        const at = lampHost(i);
        if (!at) continue;
        const [x, z] = [Math.round(at.x * 1000) / 1000, Math.round(at.z * 1000) / 1000];
        const chunks = streetChunksNear({ minX: x, maxX: x, minZ: z, maxZ: z }, 0.5);
        const read = new Set(barriersNear(chunks, x, z, LINE_REACH));
        const all = chunks.flatMap((c) => WORLD_BARRIERS[c] ?? []);
        for (const yaw of [i.yaw, i.yaw + Math.PI / 2, ...all.filter((p) => piecesAt(id, x, z).some((h) => h.item === p)).map((p) => p.yaw)]) {
          for (let k = -8; k <= 8; k++) {
            const [px, pz] = [x + Math.sin(yaw) * half * (k / 8), z + Math.cos(yaw) * half * (k / 8)];
            for (const p of all.filter((q) => crownAt([q], px, pz) !== null)) {
              covered++;
              expect(read.has(p), `${i.prop} (${x}; ${z}) in ${id}: the piece at (${p.x}; ${p.z}) under its pier not read`).toBe(true);
            }
          }
        }
        feet++;
      }
    }
    expect(feet).toBeGreaterThanOrEqual(CASTLE_STEPS.length);
    expect(covered).toBeGreaterThan(feet);
  });

  it("keeps a lamp's crown in bits 16-19 of its variant and its wall's kind and material over them, the seed below, and reads them in the furniture as in the core", () => {
    for (const seed of [0, 1, 38343, 65535]) {
      for (const h of [0, 0.5, 1, LOW_WALL]) {
        for (const pier of [{ host: "wall", material: "plain", top: 0.2 }, { host: "retaining-wall", material: "metal", top: 0.55 }, { host: "wall", material: "brick", top: 0.35 }] as const) {
          const v = withLampMount(seed, h, pier);
          expect(v % 65536).toBe(seed);
          expect(coreLampMount(v)).toBeCloseTo(h, 6);
          expect(lampMount(v)).toBe(coreLampMount(v));
          expect(lampPier(v)).toEqual(pier);
          const [solid] = furniturePrisms({ prop: "lamp-park", x: 0, y: 0, z: 0, yaw: 0, variant: v });
          if (h > 0) expect([Math.max(...solid!.points.map((q) => Math.abs(q.x))), solid!.top]).toEqual([expect.closeTo(lampPierHalf(pier.host), 6), expect.closeTo(pier.top, 6)]);
        }
      }
    }
    expect(coreLampMount(withLampMount(7, 9))).toBe(1.5);
    // The pier clears the highest crown under it by 0.1 m, in steps of 5 cm, at least 0.2 m over the foot, at most 0.55 m.
    expect([-0.2, 0, 0.1, 0.11, 0.24, 2].map(pierTop)).toEqual([0.2, 0.2, 0.2, 0.25, 0.35, 0.55]);
    // The solid's pier is the drawing's.
    expect([LAMP_PIER_SOLID.top, LAMP_PIER_SOLID.step]).toEqual([LAMP_PIER.top, LAMP_PIER.step]);
    expect(LAMP_PIER_SOLID.half).toEqual([lampPierHalf("wall"), lampPierHalf("retaining-wall")]);
  });

  it("stands no lamp on a monument's wall: the parish church's foundations and the city walls are no host, however low (the curator's review of #1408)", () => {
    // A probe: a pastoral on the middle of every segment of the foundations' lines and of the city walls' lines.
    const monuments = MAP_CHUNKS.flatMap((c) => c.barriers ?? []).filter((b) => b.kind === "city-wall" || FARA_RUIN_IDS.includes(b.id));
    expect(monuments.filter((b) => FARA_RUIN_IDS.includes(b.id) && b.height <= LOW_WALL).length).toBeGreaterThan(0);
    let probes = 0;
    for (const b of monuments) {
      expect(lampHostWall(b), b.id).toBe(false);
      for (let i = 2; i + 1 < b.line.length; i += 2) {
        const [x, z] = [(b.line[i - 2]! + b.line[i]!) / 2, (b.line[i - 1]! + b.line[i + 1]!) / 2];
        expect(lampHost({ prop: "lamp-pastoral", x, y: 0, z, yaw: 0, variant: 1 }), `${b.id} (${x}; ${z})`).toBeNull();
        probes++;
      }
    }
    expect(probes).toBeGreaterThan(0);
    // A low city wall too, were the map to hold one; a garden wall of the same height is a host.
    expect(lampHostWall({ id: "w0", kind: "city-wall", height: 1 })).toBe(false);
    expect(lampHostWall({ id: "w0", kind: "wall", height: 1 })).toBe(true);
    expect(LAMP_HOSTS.has("city-wall")).toBe(false);
  });
});

/*
 * A chunk's lamps on the walls alone (ADR-0115 B3c6d1e step 4): the walls' cuts baked, a lamp reads the walls whose
 * line comes near its foot and the ground under their pieces (`lampReads`), not the content round them. In a module
 * graph of its own, every other chunk and row of the furniture noting what is read of it once the modules and the
 * chunk's own furniture are in (that is the furniture's reach, B3c6d1e step 3), a chunk's lamps are the city's.
 */

const CITY = lublinTables();
type Bounds = LublinChunkData["bounds"];
const axisGap = (a: Bounds, b: Bounds): number => Math.max(0, a.minX - b.maxX, b.minX - a.maxX, a.minZ - b.maxZ, b.minZ - a.maxZ);
const boundsOf = (id: string): Bounds => CITY.chunks.find((c) => c.id === id)!.bounds;
/** The chunks with a lamp on a low wall's line. */
const HOSTING = Object.entries(LUBLIN_STREET_PROPS)
  .filter(([, items]) => items.some((i) => lampHost(i) !== null))
  .map(([id]) => id);

describe("a chunk's lamps on the walls alone read the walls at their feet and the ground under them (ADR-0115 B3c6d1e step 4)", () => {
  afterEach(() => {
    setLublinTables(CITY);
    vi.resetModules();
  });

  it("look for their walls no further than a lamp's foot moves and its walls' lines lie", () => {
    expect(LAMP_WALLS).toBe(LAMP_HOST_BOX + Math.max(0.5, LINE_REACH));
    expect(HOSTING).toContain(STEPS_CHUNK);
  });

  it.each(HOSTING.map((id) => [id] as const))("gives chunk %s alone the city's lamps on the walls, reading only the chunks those give", async (id) => {
    const read = new Map<string, Set<string>>();
    let on = false;
    const note = (c: string, key: string): void => {
      if (on && c !== id && CITY.chunks.some((k) => k.id === c)) read.set(c, (read.get(c) ?? new Set()).add(key));
    };
    const chunks = CITY.chunks.map((c) => (c.id === id ? c : new Proxy(c, { get: (t, k, r) => (typeof k === "string" && !["id", "district", "bounds"].includes(k) && note(c.id, k), Reflect.get(t, k, r) as unknown) })));
    const props = new Proxy(CITY.props, { get: (t, k, r) => (typeof k === "string" && note(k, "props"), Reflect.get(t, k, r) as unknown) });
    setLublinTables({ ...CITY, chunks, props });
    vi.resetModules();
    const alone = (await import("../src/content/lamps-on-walls")) as typeof LampsOnWalls;
    const { WORLD_STREET_PROPS: furniture } = (await import("../src/content/street-props")) as typeof StreetProps;
    void furniture[id];
    on = true;
    expect(JSON.stringify(alone.STREET_PROPS_ON_WALLS[id])).toBe(JSON.stringify(STREET_PROPS_ON_WALLS[id]));
    const range = lampReads(CITY.chunks, id);
    expect([...read.keys()].filter((c) => !range.has(c)).map((c) => `${c} ${axisGap(boundsOf(c), boundsOf(id)).toFixed(1)} m`)).toEqual([]);
    const walls = [...read].filter(([, keys]) => keys.has("barriers")).map(([c]) => c);
    expect(walls.filter((c) => axisGap(boundsOf(c), boundsOf(id)) > LAMP_WALLS)).toEqual([]);
  });
});

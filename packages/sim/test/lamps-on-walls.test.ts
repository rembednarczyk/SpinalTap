import { describe, expect, it } from "vitest";
import { BARRIER_THICKNESS, LAMP_HOSTS, LAMP_PLINTH, LAMP_PLINTH_HALF, LOW_WALL, STANDING_LAMPS, type StreetPropItem, barrierLayout, lampMount as coreLampMount, segmentDistance, withLampMount } from "@seki/core";
import { lampHost } from "../src/content/lamp-hosts";
import { STREET_PROPS_ON_WALLS } from "../src/content/lamps-on-walls";
import { LUBLIN_STREET_PROPS } from "../src/content/lublin";
import { LAMP_PLINTH_SOLID, furniturePrisms, lampMount } from "../src/content/lublin/furniture";
import { MAP_CHUNKS } from "../src/content/lublin/sites";
import { groundY } from "../src/content/lublin/terrain";
import { WORLD_BARRIERS } from "../src/content/world-barriers";
import { WORLD_STREET_PROPS } from "../src/content/street-props";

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
 * of it (its plinth's half, or more where the wall runs on), its post short by the crown's height.
 */
const expectOnCrown = (chunk: string, l: StreetPropItem, reach = LAMP_PLINTH_HALF[l.prop]!): void => {
  const at = `${l.prop} (${l.x}; ${l.z})`;
  const here = piecesAt(chunk, l.x, l.z);
  expect(here.length, `${at}: a low wall's piece under it`).toBeGreaterThan(0);
  expect(Math.abs(l.y - here[0]!.crown), `${at}: its foot on the crown`).toBeLessThanOrEqual(0.02);
  const p = here[0]!.item;
  for (const s of [-reach, reach]) expect(piecesAt(chunk, l.x + Math.sin(p.yaw) * s, l.z + Math.cos(p.yaw) * s).length, `${at}: the wall ${s} m along`).toBeGreaterThan(0);
  expect(Math.abs(lampMount(l.variant) - (l.y - groundY(l.x, l.z)))).toBeLessThanOrEqual(0.06);
  // The solid: the drawn plinth (core's, `prop-lamp-mount.ts`) and the post on it, as much shorter as the wall is high.
  const standing = furniturePrisms({ ...l, variant: l.variant % 65536 });
  const [plinth, post] = furniturePrisms(l);
  expect(standing).toHaveLength(1);
  expect(plinth!.top).toBeCloseTo(LAMP_PLINTH, 6);
  expect(Math.max(...plinth!.points.map((q) => Math.hypot(q.x, q.z)))).toBeCloseTo(LAMP_PLINTH_HALF[l.prop]! * Math.SQRT2, 6);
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

  it("keeps a lamp's crown in bits 16-19 of its variant, the seed below, and reads it in the furniture as in the core", () => {
    for (const seed of [0, 1, 38343, 65535]) {
      for (const h of [0, 0.5, 1, LOW_WALL]) {
        const v = withLampMount(seed, h);
        expect(v % 65536).toBe(seed);
        expect(coreLampMount(v)).toBeCloseTo(h, 6);
        expect(lampMount(v)).toBe(coreLampMount(v));
      }
    }
    expect(coreLampMount(withLampMount(7, 9))).toBe(1.5);
    // The solid's plinth is the drawing's.
    expect(LAMP_PLINTH_SOLID.top).toBe(LAMP_PLINTH);
    expect(LAMP_PLINTH_SOLID.half).toEqual(LAMP_PLINTH_HALF);
    expect(Object.keys(LAMP_PLINTH_HALF).sort()).toEqual([...STANDING_LAMPS].sort());
  });
});

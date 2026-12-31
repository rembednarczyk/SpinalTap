import { VEHICLE_SIZE } from "@seki/core";
import { World } from "miniplex";
import { describe, expect, it } from "vitest";
import type { TrafficRoute } from "../src/content/traffic-lane";
import type { Vehicle } from "../src/systems/traffic-bodies";
import { wayRoundClear } from "../src/systems/traffic-solids";
import type { Entity } from "../src/world/components";
import type { SimContext } from "../src/world/context";
import { solidIndexOf } from "../src/world/solid-index";
import { halfSize } from "../src/world/traffic";

/* What a delivery van reads of its street on its way round the player (G-2285, `traffic-solids.ts`), on a street of its own: north (+z), its right east (+x). */

const VAN = halfSize("delivery");
/** The room it keeps to what stands there, and what goes under it (m). */
const [ROOM, UNDER] = [0.1, 0.15];
/** Where it is on the street, how far aside it goes, how far on it stays there, and how gently it comes back (m along per m aside). */
const [S, TO, END, BACK] = [50, 1.5, 10, 4];
const ROUND = S + END + TO * BACK;

interface Box { readonly x: readonly [number, number]; readonly z: readonly [number, number]; readonly y?: readonly [number, number] }
const street = (...boxes: Box[]): World<Entity> => {
  const world = new World<Entity>();
  boxes.forEach(({ x, z, y = [0, 1] }, id) => world.add({ id, position: { x: x[0], y: y[0], z: z[0] }, solid: { min: { x: x[0], y: y[0], z: z[0] }, max: { x: x[1], y: y[1], z: z[1] } } } as unknown as Entity));
  return world;
};
const clear = (world: World<Entity>, { to = TO, aside = 0, length = 200, y = 0 } = {}): boolean => {
  const lane = { id: "ulica", street: "ulica", use: "deliveries", points: [[0, 0], [0, length]], length, speed: 3.5, vehicles: 1, stops: [] } as unknown as TrafficRoute;
  const van = { id: 1, position: { x: aside, y, z: S }, vehicle: { half: VAN, s: S, aside } } as unknown as Vehicle;
  return wayRoundClear({ world } as unknown as SimContext, van, lane, to, END, BACK);
};

describe("a delivery van's way round the player", () => {
  it("is clear with a hand between its side and what stands beside it, on either side, and not with less", () => {
    const side = TO + VAN.w + ROOM;
    expect(clear(street())).toBe(true);
    expect(clear(street({ x: [side + 0.01, 4], z: [52, 58] }))).toBe(true);
    expect(clear(street({ x: [side - 0.01, 4], z: [52, 58] }))).toBe(false);
    expect(clear(street({ x: [-4, -side - 0.01], z: [52, 58] }), { to: -TO })).toBe(true);
    expect(clear(street({ x: [-4, -side + 0.01], z: [52, 58] }), { to: -TO })).toBe(false);
  });

  it("meets a thin post at its side wherever along it the post stands", () => {
    const x = TO + VAN.w + ROOM - 0.06;
    for (let z = 54; z < 56; z += 0.125) expect(clear(street({ x: [x, x + 0.02], z: [z, z + 0.02] })), `${z}`).toBe(false);
  });

  it("reads its corners", () => {
    // Beside its nose where it stands, stepping aside past it: only the corner comes near.
    const post = (z: number): Box => ({ x: [TO + VAN.w + 0.05, TO + VAN.w + 0.06], z: [z, z + 0.01] });
    expect(clear(street(post(S - VAN.l - 0.05)))).toBe(false);
    expect(clear(street(post(S - VAN.l - 0.2)))).toBe(true);
  });

  it("goes over a kerb and under a sign, on whatever height the street is", () => {
    const across = (y: readonly [number, number]): World<Entity> => street({ x: [-3, 3], z: [54, 55], y });
    const roof = VEHICLE_SIZE.delivery.height;
    for (const y of [0, 5]) {
      expect(clear(across([y - 1, y + UNDER - 0.01]), { y })).toBe(true);
      expect(clear(across([y - 1, y + UNDER + 0.01]), { y })).toBe(false);
      expect(clear(across([y + roof + 0.01, y + 9]), { y })).toBe(true);
      expect(clear(across([y + roof - 0.01, y + 9]), { y })).toBe(false);
    }
  });

  it("is read across as well: what it steps over sideways is in its way", () => {
    // Beside it now and beside it aside, met only between the two.
    expect(clear(street({ x: [1.2, 1.22], z: [49, 51] }), { to: 2.5 })).toBe(false);
    expect(clear(street({ x: [1.2, 1.22], z: [49, 51] }), { to: 2.5, aside: 2.5 })).toBe(true);
  });

  it("is read from where it is aside already, not from its line: what it has left behind holds it no more", () => {
    const left = 1 - VAN.w - ROOM;
    const crate = street({ x: [left - 0.3, left - 0.01], z: [49, 51] });
    expect(clear(crate, { to: 2.5, aside: 1 })).toBe(true);
    // From its line it would go through it.
    expect(clear(crate, { to: 2.5 })).toBe(false);
  });

  it("is read on past her till it is back on its line, and no further", () => {
    const wall = (z: number): World<Entity> => street({ x: [-0.5, 0.5], z: [z, z + 1] });
    expect(clear(wall(ROUND + VAN.l + ROOM - 0.02))).toBe(false);
    expect(clear(wall(ROUND + VAN.l + ROOM + 0.02))).toBe(true);
    // Coming back: half a metre aside 4 m past where it starts to.
    const left = (x: number): World<Entity> => street({ x: [x - 3, x], z: [S + END + 4 - VAN.l, S + END + 4 - VAN.l + 0.02] });
    expect(clear(left(TO - 1 - VAN.w - 0.2))).toBe(true);
    expect(clear(left(TO - 1 - VAN.w))).toBe(false);
  });

  it("ends with the street", () => {
    const wall = (z: number): World<Entity> => street({ x: [-3, 3], z: [z, z + 1] });
    expect(clear(wall(55 + VAN.l + ROOM - 0.02), { length: 55 })).toBe(false);
    expect(clear(wall(55 + VAN.l + ROOM + 0.02), { length: 55 })).toBe(true);
  });

  it("costs one look at the street every quarter of a metre aside and every half along", () => {
    const world = street();
    clear(world);
    expect(solidIndexOf(world).stats.queries).toBe(TO / 0.25 + (ROUND - S) / 0.5);
  });
});

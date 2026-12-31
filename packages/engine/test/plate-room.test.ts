import { describe, expect, it } from "vitest";
import { type FacadeFrame, type MapBuilding, facadeFrame } from "../src/renderer/mapcity/facade-frame";
import { platesOver } from "../src/renderer/mapcity/plate-room";
import { cleanRing } from "../src/renderer/mapcity/polygon";
import { MAP_SIGN_KIND } from "../src/renderer/mapcity/sign-plan";
import { planVenueSigns, venueBoards } from "../src/renderer/mapcity/venue-plan";
import { MeshSink } from "../src/renderer/mesh-sink";
import { deptakFrames } from "./deptak-fixture";

/** A venue's board goes where a neon of the game's hangs before it: RAMEN over KEBAB TENDENCJA (ADR-0143 F3). */

const ring = cleanRing([{ x: 0, z: 0 }, { x: 18, z: 0 }, { x: 18, z: 12 }, { x: 0, z: 12 }]);
const house = (plates: MapBuilding["plates"], name = "KEBAB"): FacadeFrame =>
  facadeFrame({ id: 5, ring, base: 0, foot: 0, height: 14, levels: 3, use: "residential", look: 77, roof: 4, shopfront: true, venues: [{ x: 6, z: 1, name, color: "#39ff8a" }], plates } as MapBuilding, () => null);
const bare = house([]);
const board = venueBoards(bare)[0]!;
const w = board.wall;
/** A neon before the south wall: from `x0` to `x1`, `out` metres off it, from `y0` to `y1`. */
const plate = (x0: number, x1: number, out: number, y0: number, y1: number) => ({ a: { x: x0, z: -out }, b: { x: x1, z: -out }, bottom: y0, top: y1 }) as NonNullable<MapBuilding["plates"]>[number];

describe("a neon over a board", () => {
  const over = (p: ReturnType<typeof plate>): boolean => platesOver(house([p]), w, 4, 8, 3, 4);

  it("covers it from half of its length and half of its height on, whichever way the neon runs", () => {
    expect(over(plate(4, 8, 0.5, 3, 4))).toBe(true);
    expect(over(plate(8, 4, 0.5, 3, 4))).toBe(true);
    expect([over(plate(6.1, 12, 0.5, 3, 4)), over(plate(5.9, 12, 0.5, 3, 4))]).toEqual([false, true]);
    expect([over(plate(0, 5.9, 0.5, 3, 4)), over(plate(0, 6.1, 0.5, 3, 4))]).toEqual([false, true]);
    expect([over(plate(4, 8, 0.5, 3.55, 6)), over(plate(4, 8, 0.5, 3.45, 6))]).toEqual([false, true]);
    expect([over(plate(4, 8, 0.5, 1, 3.45)), over(plate(4, 8, 0.5, 1, 3.55))]).toEqual([false, true]);
  });

  it("does so up to a metre off the wall, on it, and not from behind it", () => {
    expect([0.95, 1.05].map((o) => over(plate(4, 8, o, 3, 4)))).toEqual([true, false]);
    expect([-0.04, -0.08].map((o) => over(plate(4, 8, o, 3, 4)))).toEqual([true, false]);
    expect(platesOver({ ...bare, b: { ...bare.b, plates: undefined } } as FacadeFrame, w, 4, 8, 3, 4)).toBe(false);
  });
});

describe("a venue's board", () => {
  const drawn = (f: FacadeFrame): number => {
    const s = new MeshSink();
    const n = planVenueSigns(s, f, () => null);
    expect(s.uvs2.filter((k, i) => i % 2 === 1 && k === MAP_SIGN_KIND.venue)).toHaveLength(4 * n);
    return n;
  };
  const [y0, y1] = [board.y - board.height / 2, board.y + board.height / 2];

  it("is not drawn under a neon that covers it, and is beside one", () => {
    const [u0, u1] = [board.u - board.width / 2, board.u + board.width / 2];
    const x = (u: number): number => w.a.x + ((w.b.x - w.a.x) * u) / w.length;
    expect(drawn(bare)).toBe(1);
    expect(drawn(house([plate(x(u0), x(u1), 0.55, y0, y1)]))).toBe(0);
    // Six tenths of it, from each of its ends, below and above.
    const part = 0.6 * board.width;
    expect(drawn(house([plate(x(u0 - 3), x(u0 + part), 0.55, y0, y1)]))).toBe(0);
    expect(drawn(house([plate(x(u1 - part), x(u1 + 3), 0.55, y0, y1)]))).toBe(0);
    expect(drawn(house([plate(x(u0), x(u1), 0.55, y0 - 1, y0 + 0.6 * board.height)]))).toBe(0);
    expect(drawn(house([plate(x(u0), x(u1), 0.55, y1 - 0.6 * board.height, y1 + 1)]))).toBe(0);
    expect(drawn(house([plate(x(u0), x(u1), 0.55, y1 + 0.1, y1 + 1)]))).toBe(1);
  });

  it("is not drawn by a place of remembrance", () => {
    const [x, z] = [w.a.x + ((w.b.x - w.a.x) * board.u) / w.length, 0];
    const f = { ...bare, b: { ...bare.b, remembrance: [{ name: "", x0: x, x1: x, z0: z, z1: z }] } } as unknown as FacadeFrame;
    expect(venueBoards(f).some((b) => b.hushed)).toBe(true);
    expect(drawn(f)).toBe(0);
  });

  it("is gone from behind RAMEN on the deptak, and stays on its other houses", () => {
    const hidden = deptakFrames().flatMap((f) => venueBoards(f).filter((b) => !b.hushed && platesOver(f, b.wall, b.u - b.width / 2, b.u + b.width / 2, b.y - b.height / 2, b.y + b.height / 2)).map((b) => ({ f, b })));
    expect(hidden.length).toBeGreaterThan(0);
    const all = deptakFrames().reduce((n, f) => n + venueBoards(f).filter((b) => !b.hushed).length, 0);
    expect(all - hidden.length).toBeGreaterThan(8);
  });
});

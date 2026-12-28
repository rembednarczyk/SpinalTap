import { describe, expect, it } from "vitest";
import { VertexRoom } from "../src/renderer/vertex-room";

/** The free places of a shared mesh's buffers (G-2148). */
const room = (count: number, from = 0): VertexRoom => {
  const r = new VertexRoom();
  r.reset(from, count);
  return r;
};

describe("the room in a shared mesh's buffers (G-2148)", () => {
  it("gives places one after another till none is wide enough, the last to the vertex", () => {
    const r = room(10, 100);
    expect([r.take(4), r.take(6), r.take(1)]).toEqual([100, 104, null]);
    expect(room(5).take(6)).toBeNull();
    expect(room(0).take(1)).toBeNull();
  });

  it("gives the tightest place that fits", () => {
    const r = room(30);
    r.take(30);
    r.give(0, 9);
    r.give(12, 5);
    r.give(20, 6);
    expect([r.take(5), r.take(6), r.take(8), r.take(2)]).toEqual([12, 20, 0, null]);
  });

  it.each([
    ["before", [[0, 4], [4, 4]]],
    ["after", [[4, 4], [0, 4]]],
    ["both sides", [[0, 3], [5, 3], [3, 2]]],
  ])("joins a place given back with the free ones %s it", (_, given) => {
    const r = room(8);
    r.take(8);
    for (const [at, count] of given) r.give(at!, count!);
    expect(r.take(8)).toBe(0);
  });

  it("does not join places with a taken one between them", () => {
    const r = room(9);
    r.take(9);
    r.give(0, 4);
    r.give(5, 4);
    expect([r.take(5), r.take(4), r.take(4)]).toEqual([null, 0, 5]);
  });
});

import { describe, expect, it } from "vitest";
import { World } from "miniplex";
import { QueryWorld } from "../src/world/query-world";

type E = { a?: number; b?: string; c?: boolean };

describe("QueryWorld (G-1484)", () => {
  it("hands out the query miniplex would, in any order of the names, and it keeps up with the world", () => {
    const world = new QueryWorld<E>();
    const ab = world.with("a", "b");
    expect(world.with("a", "b")).toBe(ab);
    expect(world.with("b", "a")).toBe(ab);
    expect(world.query({ with: ["a", "b"], without: [], predicates: [] })).toBe(ab);
    expect(world.with("a")).not.toBe(ab);
    expect(world.with("a")).toBe(world.with("a"));
    const e = world.add({ a: 1, b: "x" });
    world.add({ a: 2 });
    expect([...world.with("b", "a")]).toEqual([e]);
    expect(world.with("a").size).toBe(2);
    world.remove(e);
    expect(world.with("a", "b").size).toBe(0);
  });

  it("finds what a plain miniplex world finds", () => {
    const [plain, memo] = [new World<E>(), new QueryWorld<E>()];
    for (const w of [plain, memo]) {
      w.with("c");
      w.add({ a: 1, c: true });
      w.add({ b: "y", c: false });
      w.addComponent(w.with("a").first!, "b", "z");
    }
    for (const names of [["a"], ["b"], ["c"], ["a", "b"], ["c", "b"]] as const) {
      expect([...memo.with(...names)]).toEqual([...plain.with(...names)]);
    }
  });
});

import { describe, expect, it } from "vitest";
import { wallMeta } from "../src/renderer/mapcity/facade-frame";
import { glslProgram, tally } from "./glsl-functions";
import { toonCost } from "./toon-pixel";

/** The tests' own counter of what a shader's pixel costs (`glsl-functions.ts`): what it calls dear is what the tests of the panes hold the shader to. */

describe("the counter of what a shader's pixel costs", () => {
  const cost = tally();
  const p = glslProgram("float two(float x) { return x * 2.0; } vec3 f(vec3 a, float k) { a *= k; if (k > 9.0 && k < 99.0) return a + two(k); return mix(a, vec3(1.0), k); }", [], {}, cost);
  const of = (k: number): readonly [number, number] => {
    cost.ops = 0;
    cost.calls.clear();
    p.call("f", [[1, 2, 3], k]);
    return [cost.ops, cost.calls.get("two") ?? 0];
  };

  it("adds a number for a number, a vector for three, and nothing of a way not taken", () => {
    expect([of(1), of(10)]).toEqual([[3 + 1 + 9, 0], [3 + 2 + 3 + 1, 1]]);
  });

  it("gives the pixel of the whole shader with its cost", () => {
    const at = { defines: ["FACADE", "VERTEXCOLOR", "UV1", "UV2"], with: { vUV: [0.3, 5], vUV2: [...wallMeta(3.2, 3, 1, 0.3)] } };
    const [wall, pane] = [toonCost(at), toonCost({ ...at, with: { ...at.with, vUV: [1.3, 6] } })];
    expect(wall.color).toHaveLength(4);
    expect(wall.calls.get("facadeGlass")).toBe(1);
    expect(pane.ops - wall.ops).toBeGreaterThan(60);
  });
});

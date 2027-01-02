import { describe, expect, it, vi } from "vitest";
import { ShaderStore } from "../src/babylon";
import { dentedFragment, letClothGive } from "../src/npr/cloth-dent";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import "../src/npr/toon-material";
import { functionText, glslProgram } from "./glsl-functions";

/*
 * Cloth that gives way under the wearer's own arm (G-2110, `npr/cloth-dent.ts`): its GLSL run on the CPU. The right arm hangs
 * straight down 20 cm beside the middle of the body, the elbow at 1.1 m, the wrist at 0.9 and the palm's end at 0.8, 4 cm thick.
 */

letClothGive();
const bones = ShaderStore.IncludesShadersStore["bonesDeclaration"]!;
const RIGHT = [[0.2, 1.1, 0, 0.04], [0.2, 0.9, 0, 0.04], [0.2, 0.8, 0, 0], [0, 0, 0, 0]];
/** The other arm is nowhere near; its last number is how far the clothes give way, the right one's how far the chest is turned. */
const rows = (strength: number, turned: number) => [[[-9, 1.1, 0, 0.04], [-9, 0.9, 0, 0.04], [-9, 0.8, 0, 0], [0, 0, 0, strength]], [...RIGHT.slice(0, 3), [0, 0, 0, turned]]];
const shader = (strength = 1, turned = 0) =>
  glslProgram(["vec2 dentUnder(", "vec3 dentOf("].map((s) => functionText(bones, s)).join("\n"), [], { dentRows: (i) => rows(strength, turned)[Number(i)] as unknown as number[] });
/** How far (mm) the cloth at a place goes in to the middle, and how much of its light on edges it has lost. */
const dent = (at: readonly [number, number, number], room = 0.07, strength = 1): { in: number; dark: number } => {
  const { value, out } = shader(strength).call("dentOf", [[...at], room], { vDent: [0, 0] });
  const [x, y, z] = value as [number, number, number];
  const long = Math.hypot(at[0], at[2]);
  expect(y).toBeCloseTo(0, 9);
  expect(Math.abs(x * at[2] - z * at[0])).toBeLessThan(1e-9);
  return { in: (-(x * at[0] + z * at[2]) / long) * 1000, dark: (out["vDent"] as number[])[0]! };
};
const inBy = (...of: Parameters<typeof dent>): number => dent(...of).in;

describe("cloth under an arm", () => {
  it("goes in to the arm's edge, and a little on before the arm is there", () => {
    expect(inBy([0.2, 1, 0])).toBeCloseTo(40, 3);
    expect(inBy([0.21, 1, 0])).toBeCloseTo(50, 3);
    // Just touched: a quarter of the 4 cm over which it is soft.
    expect(inBy([0.16, 1, 0])).toBeCloseTo(10, 3);
    expect(inBy([0.14, 1, 0])).toBeCloseTo(2.5, 3);
    expect(inBy([0.119, 1, 0])).toBeCloseTo(0, 6);
  });

  it("goes in no further than it has room, the layer next to the skin by 4 mm more than one with 7 cm", () => {
    expect(inBy([0.2, 1, 0], 0.056)).toBeCloseTo(40.8, 2);
    expect(inBy([0.2, 1, 0], 0.035)).toBeCloseTo(35, 3);
    expect(inBy([0.2, 1, 0], 0.001)).toBeCloseTo(0, 9);
    expect(inBy([0.2, 1, 0], 0.002)).toBeCloseTo(2, 6);
    expect(inBy([0.3, 1, 0], 0.07)).toBeCloseTo(70, 3);
    expect(inBy([0.2, 1, 0], 0.07, 0.5)).toBeCloseTo(20, 3);
    expect(inBy([0.2, 1, 0], 0.07, 0)).toBeCloseTo(0, 9);
  });

  it("no longer beside an arm that is 16 to 24 cm through it", () => {
    expect(inBy([0.4, 1, 0])).toBeCloseTo(70, 3);
    expect(inBy([0.44, 1, 0])).toBeCloseTo(35, 3);
    expect(inBy([0.48, 1, 0])).toBeCloseTo(0, 6);
  });
});

describe("cloth beside an arm", () => {
  /** A place level with the forearm, so far ahead of the arm's edge and so far out from the arm's line. */
  const beside = (ahead: number, out = 0.1): number => inBy([0.2 + out, 1, 0.04 + ahead]);
  it("goes along less and less, to nothing some 25 cm ahead of it", () => {
    expect([0, 0.02, 0.04, 0.08, 0.12, 0.2, 0.28, 0.32].map((d) => Number(beside(d).toFixed(1)))).toEqual([70, 70, 66.8, 48.3, 30.6, 11.4, 0, 0]);
  });
  it("goes along further under it, for cloth hangs", () => {
    const under = (down: number, room = 0.07): number => Number(inBy([0.25, 0.8 - down, 0], room).toFixed(1));
    expect([0.02, 0.08, 0.16, 0.24, 0.34].map((d) => under(d))).toEqual([70, 50, 35.4, 17.1, 2.4]);
    /** ... and round the body too, if it has much room: a hem goes in as one; what goes by the legs has too little. */
    const hem = (down: number, room: number): number => Number(inBy([0.2, 0.8 - down, 0.1], room).toFixed(1));
    expect([[0.05, 0.045], [0.1, 0.045], [0.15, 0.045], [0.1, 0.035], [0.1, 0.025], [0.1, 0.07]].map(([down, room]) => hem(down!, room!))).toEqual([33.1, 37.3, 31.9, 31.2, 24.1, 35.9]);
  });
});

describe("the light on the edges of a dent", () => {
  it("goes as the arm comes within 12 cm, over the 12 to 26 cm beside it", () => {
    expect([0.03, 0.06, 0.1, 0.16, 0.2].map((x) => Number(dent([x, 1, 0]).dark.toFixed(3)))).toEqual([0, 0.074, 0.5, 1, 1]);
    expect([0.1, 0.16, 0.22, 0.3].map((z) => Number(dent([0.3, 1, 0.04 + z]).dark.toFixed(3)))).toEqual([1, 1, 0.391, 0]);
    // Under the hand, where the way to it alone tells.
    expect([0.1, 0.3, 0.4, 0.6].map((down) => Number(dent([0.3, 0.8 - down, 0]).dark.toFixed(3)))).toEqual([1, 1, 0.802, 0]);
  });

  it("is a tenth of it where it is pressed in, half on a turned chest, all of it on the rest", () => {
    const less = (dark: number, turned: number, dented = true): unknown => glslProgram(functionText(dentedFragment(TOON_FRAGMENT), "float dentEdge("), dented ? ["DENTED"] : []).call("dentEdge", [], { vDent: [dark, turned] }).value;
    expect([less(1, 0), less(0, 1), less(1, 1), less(0, 0), less(1, 1, false)]).toEqual([expect.closeTo(0.1, 6), 0.5, expect.closeTo(0.1, 6), 1, 1]);
    const { out } = shader(1, 0.4).call("dentOf", [[0.2, 1, 0], 0.07], { vDent: [0, 0] });
    expect((out["vDent"] as number[])[1]).toBe(0.4);
  });

  it("is written into the shader's text once for all the materials that hold it (G-2042)", () => {
    const text = dentedFragment(TOON_FRAGMENT);
    const written = vi.spyOn(String.prototype, "replace");
    try {
      expect(dentedFragment(TOON_FRAGMENT)).toBe(text);
      expect(written).not.toHaveBeenCalled();
    } finally {
      written.mockRestore();
    }
    // Another text is not taken for the last one.
    expect(dentedFragment(`${TOON_FRAGMENT}// other`)).toBe(`${text}// other`);
  });

  it("goes in a kick from the legs up to the hips, and none from 10 cm over them (G-2020)", () => {
    /** The hips are at 0.9 m. */
    const lost = (kicked: number, y: number): number =>
      Number(glslProgram(functionText(bones, "float kickedLegs("), [], { dentRows: (i) => [[[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [kicked, 0, 0, 1]], [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0.9, 0, 0, 1]]][Number(i)] as unknown as number[] }).call("kickedLegs", [y]).value);
    expect([0.2, 0.9, 0.95, 1, 1.4].map((y) => Number(lost(1, y).toFixed(6)))).toEqual([1, 1, 0.5, 0, 0]);
    expect([lost(0.5, 0.2), lost(0, 0.2)]).toEqual([0.5, 0]);
    // By the height in the file, whatever the leg does now, over what a dent takes.
    expect(ShaderStore.IncludesShadersStore["bonesVertex"]).toContain("vDent.x = max(vDent.x, kickedLegs(positionUpdated.y));");
  });

  it("is taken from both the day's and the night's edge light, once each in both shadings", () => {
    const text = dentedFragment(TOON_FRAGMENT);
    // Its own body, then the day's and the night's rim of today's shading and of the sheet's (ADR-0142).
    expect(text.split("dentEdge()").length - 1).toBe(5);
    expect(() => dentedFragment(TOON_FRAGMENT.replace("* sheetEdge *", "* edge *"))).toThrow(/edge light/);
    expect(() => dentedFragment(TOON_FRAGMENT.replace("* rimStrength *", "* rim *"))).toThrow(/edge light/);
    expect(() => dentedFragment(TOON_FRAGMENT.replaceAll("duskRim(color", "duskRims(color"))).toThrow(/edge light/);
  });
});

describe("the engine's skinning", () => {
  it("has the dent written into it once, for a cloth whose weights sum up to 2 and 10 for each metre", () => {
    const parts = ShaderStore.IncludesShadersStore;
    const [declaration, vertex] = [parts["bonesDeclaration"], parts["bonesVertex"]];
    letClothGive();
    expect([parts["bonesDeclaration"], parts["bonesVertex"]]).toEqual([declaration, vertex]);
    expect(declaration!.split("mat4 dentRows(").length).toBe(2);
    expect(vertex).toContain("if (influence[3][3] > 1.5000)");
    expect(vertex).toContain("(influence[3][3] - 2.0000) / 10.0000");
  });
});

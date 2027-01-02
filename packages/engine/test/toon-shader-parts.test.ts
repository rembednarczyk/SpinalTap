import { describe, expect, it } from "vitest";
import { FIGURE_NEON_CLOTH_GLSL, FIGURE_NEON_MAIN_GLSL } from "../src/npr/figure-neon";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { LIGHT_FLASH_GLSL, LIGHT_KEY_GLSL, LIGHT_LAMPS_GLSL, LIGHT_PAINT_GLSL, LIGHT_RIM_GLSL } from "../src/npr/toon-shader-light";
import { WET_STREAKS_GLSL } from "../src/npr/wet-mirror";
import { preprocess } from "./glsl-functions";

/** The toon shader's light in a file of its own (ADR-0142 C0): `main` runs each part once, where it always did. */
describe("the parts of the toon shader's light", () => {
  it("stand once each between what they read and what reads them", () => {
    const order = [
      "vec3 lit = ambientColor * (1.0 + fill) + sunColor * moon;",
      LIGHT_KEY_GLSL,
      "vec3 spec = vec3(0.0);",
      LIGHT_LAMPS_GLSL,
      "#ifdef ENV_REFLECT\n  // Wet ground mirrors",
      WET_STREAKS_GLSL,
      LIGHT_FLASH_GLSL,
      LIGHT_PAINT_GLSL,
      "vec3 color = paint * lit + spec + emissiveColor;",
      FIGURE_NEON_CLOTH_GLSL,
      LIGHT_RIM_GLSL,
      FIGURE_NEON_MAIN_GLSL,
      "if (windows > 0.5",
      "float fog = 1.0 -",
    ];
    expect(order.map((part) => TOON_FRAGMENT.split(part).length - 1)).toEqual(order.map(() => 1));
    const at = order.map((part) => TOON_FRAGMENT.indexOf(part));
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });
  it("have the shadow the leaves' light reads in both shadings: without it the crowd's program did not compile and nobody of it was drawn", () => {
    for (const shading of [[], ["SHEET", "SHEET_VERTEX_TONE"]]) {
      const text = preprocess(TOON_FRAGMENT, ["DRESS_FLAGS", "VERTEXCOLOR", "DUSK", ...shading]);
      const [made, read] = [text.indexOf("float moonCast ="), text.indexOf("* moonCast *")];
      expect(made).toBeGreaterThan(0);
      expect(read).toBeGreaterThan(made);
    }
  });
});

import { describe, expect, it } from "vitest";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { LIGHT_FLASH_GLSL, LIGHT_KEY_GLSL, LIGHT_LAMPS_GLSL, LIGHT_PAINT_GLSL, LIGHT_RIM_GLSL } from "../src/npr/toon-shader-light";

/** The toon shader's light in a file of its own (ADR-0142 C0): `main` runs each part once, where it always did. */
describe("the parts of the toon shader's light", () => {
  it("stand once each between what they read and what reads them", () => {
    const order = [
      "vec3 lit = ambientColor * (1.0 + fill) + sunColor * moon;",
      LIGHT_KEY_GLSL,
      "vec3 spec = vec3(0.0);",
      LIGHT_LAMPS_GLSL,
      "#ifdef ENV_REFLECT\n  // Wet ground mirrors",
      LIGHT_FLASH_GLSL,
      LIGHT_PAINT_GLSL,
      "vec3 color = paint * lit + spec + emissiveColor;",
      LIGHT_RIM_GLSL,
      "if (windows > 0.5",
      "float fog = 1.0 -",
    ];
    expect(order.map((part) => TOON_FRAGMENT.split(part).length - 1)).toEqual(order.map(() => 1));
    const at = order.map((part) => TOON_FRAGMENT.indexOf(part));
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });
});

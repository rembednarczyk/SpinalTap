import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Constants, type Mesh, RawTexture, Scene, type StandardMaterial, Vector3 } from "../src/babylon";
import { LightMark, MARK_BLEND, SOLID_MODE } from "../src/npr/light-mark";
import { PAINT_MARK } from "../src/npr/paint-look";
import { INK_MARK, PAINTED_INK } from "../src/npr/painted-ink";
import { MAP_SIGNS_FRAGMENT, MapSignMaterial } from "../src/renderer/mapcity/map-signs";
import { buildNeon } from "../src/renderer/props";
import { glslProgram, preprocess } from "./glsl-functions";
import "./fixtures/null-renderer";

/** How the signs whose materials are not the toon shader's tell the painted ink that they are lights (ADR-0143). */

const scene = new Scene(new NullEngine());
const neon = (inked?: boolean) => {
  const view = buildNeon(scene, `neon-${inked}`, { kind: "neon", size: { x: 2, y: 1, z: 0.1 }, color: "#ffb000", facing: "z-" }, new Vector3(0, 3, 0), inked);
  return (view.glowing[0] as Mesh).material as StandardMaterial;
};
const markOf = (m: StandardMaterial) => m.pluginManager?.getPlugin("LightMark") as LightMark | null | undefined;

describe("the blend mode of what is solid among the see-through", () => {
  it("is none of Babylon's own, whose factors it would take away from the steam or the glass", () => {
    const own = Object.entries(Constants).filter(([name]) => name.startsWith("ALPHA_")).map(([, mode]) => mode as number);
    expect(own).toContain(Constants.ALPHA_COMBINE);
    expect(own).not.toContain(SOLID_MODE);
  });
});

describe("the lights' mark on the signs", () => {
  it("is on a neon sign of the painted look and on none of the player's game", () => {
    expect(markOf(neon())).toBeFalsy();
    expect(markOf(neon(false))).toBeFalsy();
    const m = neon(true);
    expect(markOf(m)).toBeInstanceOf(LightMark);
    expect(markOf(m)!.getCustomCode("fragment")).toEqual({ CUSTOM_FRAGMENT_MAIN_END: `gl_FragColor.a = ${INK_MARK.glow.toFixed(1)};` });
    expect(markOf(m)!.getCustomCode("vertex")).toBeNull();
    // The glow layer dims a sign by its material's alpha, and one under 1 would be drawn among the glass.
    expect(m.alpha).toBe(1);
    expect(m.needAlphaBlending()).toBeFalsy();
  });

  it("goes through the additive signs by their blend: a tube's alpha takes the wall's mark away, the rest leaves it", () => {
    const texture = () => RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene);
    const today = new MapSignMaterial(scene, texture()).material;
    expect(today.alphaMode).toBe(Constants.ALPHA_ONEONE);
    expect(today.options.defines).not.toContain(PAINTED_INK);
    const { material } = new MapSignMaterial(scene, texture(), 1024, true);
    expect(material.options.defines).toContain(PAINTED_INK);
    // A mode of its own, so that the next additive material sets its own factors again.
    expect(material.alphaMode).not.toBe(Constants.ALPHA_ONEONE);
    const set: number[][] = [];
    (scene.getEngine().alphaState as { setAlphaBlendFunctionParameters: (...args: number[]) => void }).setAlphaBlendFunctionParameters = (...args) => set.push(args);
    material.onBindObservable.notifyObservers(null!);
    today.onBindObservable.notifyObservers(null!);
    expect(set).toEqual([[...MARK_BLEND]]);
    // GL: ONE 1, ZERO 0, ONE_MINUS_SRC_ALPHA 771.
    expect(MARK_BLEND).toEqual([1, 1, 0, 771]);
  });

  it("is written by the tubes under the cornices alone, near and far kinds of them alike", () => {
    expect(preprocess(MAP_SIGNS_FRAGMENT, [])).not.toMatch(/tube/);
    const inked = preprocess(MAP_SIGNS_FRAGMENT, [PAINTED_INK]);
    const written = inked.split("\n").filter((l) => /gl_FragColor/.test(l)).map((l) => l.trim());
    expect(written).toEqual(["gl_FragColor = vec4(col * a, a);", expect.stringMatching(/^gl_FragColor\.a = max\(tube, /)]);
    const tube = /float tube = (.*);/.exec(inked)![1]!;
    const of = glslProgram(`float tubeOf(float kind) { return ${tube}; }`, [], {});
    // The kinds as the shader tells them apart: 3 is a tube.
    expect([0, 1, 2, 3, 4, 5, 11, 12, 13, 14, 15].map((k) => of.call("tubeOf", [k]).value)).toEqual([0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0]);
    // Letters and boards tell the brush to leave them (ADR-0143 P1d-1), the light in the air and on the street does not.
    const [airy, mark] = [/float airy = (.*);/.exec(inked)![1]!, /gl_FragColor\.a = (.*);/.exec(inked)![1]!];
    const left = glslProgram(`float left(float kind, float a) { float tube = tubeOf(kind); float airy = ${airy}; return 1.0 - (${mark}); } float tubeOf(float kind) { return ${tube}; }`);
    const world = (kind: number, a = 0.5) => left.call("left", [kind, a]).value as number;
    for (const kind of [0, 1, 2, 5, 6, 7, 10, 11, 12, 13, 14]) expect(world(kind), String(kind)).toBeCloseTo(PAINT_MARK.clean, 4);
    for (const kind of [4, 8, 9, 15]) expect(world(kind), String(kind)).toBe(1);
    expect(world(3)).toBe(0);
    // Where a board gives no light of its own there is only the wall.
    expect([world(2, 0.019), world(2, 0.021)]).toEqual([1, expect.closeTo(PAINT_MARK.clean, 4)]);
    // It is taken after the near-only kinds have lost their offset.
    expect(inked.indexOf("float tube")).toBeGreaterThan(inked.indexOf("kind -="));
  });
});

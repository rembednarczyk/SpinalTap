import { describe, expect, it } from "vitest";
import { lightFocus } from "../src/npr/light-focus";
import type { PointLightDef } from "../src/npr/lighting";
import { ToonPointLights, pointLightAt } from "../src/npr/toon-point-lights";
import { MAX_POINT_LIGHTS } from "../src/npr/toon-shader";

/**
 * The toon shader's eight point slots as the eye walks (the user's 4.12: a light must not seem to
 * switch on only when the player comes near): each light's share and the light on the ground round
 * the eye change smoothly, step by step, with no jump where a light takes or leaves a slot.
 */
describe("the toon shader's light slots along a walk", () => {
  const lamp = (x: number, z: number): PointLightDef => ({ position: { x, y: 2.5, z }, color: "#ffc27a", range: 6, intensity: 1 });
  /** A market of festoons: rows of lamps 3 m apart, far more than the slots. */
  const market = (lights: ToonPointLights) => {
    for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) lights.add(`festoon-${i}-${j}`, lamp(i * 3, j * 5));
  };
  /** What the shader gets: each slot's light, by where it stands, and its strength (intensity times weight). */
  const uniforms = (lights: ToonPointLights): { at: PointLightDef; strength: number }[] => {
    const arrays = new Map<string, number[]>();
    let count = 0;
    const m = { setArray4: (k: string, v: number[]) => arrays.set(k, v), setArray2: () => undefined, setFloat: (_: string, v: number) => (count = v) };
    lights.apply(m as never);
    const pos = arrays.get("pointPos")!;
    const col = arrays.get("pointColor")!;
    return Array.from({ length: count }, (_, i) => ({
      at: { position: { x: pos[i * 4]!, y: pos[i * 4 + 1]!, z: pos[i * 4 + 2]! }, color: "#ffffff", range: pos[i * 4 + 3]!, intensity: 1 },
      strength: col[i * 4 + 3]!,
    }));
  };
  /** What each light gives now, 0 out of the slots. */
  const shares = (lights: ToonPointLights): Map<string, number> => new Map(uniforms(lights).map((u) => [`${u.at.position.x},${u.at.position.z}`, u.strength]));
  /** The light on the ground at `p` from all the slots, as the shader sums it before its bands. */
  const ground = (lights: ToonPointLights, p: { x: number; z: number }): number => uniforms(lights).reduce((n, u) => n + u.strength * pointLightAt(u.at, { x: p.x, y: 0, z: p.z }), 0);

  /** The largest change of any light's share and of the ground's light under the eye between steps of 0.1 m. */
  const walk = (lights: ToonPointLights, from: { x: number; z: number }, to: { x: number; z: number }) => {
    const steps = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.1);
    let share = 0;
    let light = 0;
    let before: Map<string, number> | null = null;
    let under = 0;
    for (let k = 0; k <= steps; k++) {
      const p = { x: from.x + ((to.x - from.x) * k) / steps, z: from.z + ((to.z - from.z) * k) / steps };
      lights.setFocus(p.x, p.z);
      const now = shares(lights);
      const g = ground(lights, p);
      if (before) {
        for (const key of new Set([...before.keys(), ...now.keys()])) share = Math.max(share, Math.abs((now.get(key) ?? 0) - (before.get(key) ?? 0)));
        light = Math.max(light, Math.abs(g - under));
      }
      before = now;
      under = g;
    }
    return { share, light };
  };

  it("gives a light its slot and takes it back dark, through a market of more lamps than slots", () => {
    const lights = new ToonPointLights();
    market(lights);
    const { share, light } = walk(lights, { x: -40, z: 2.5 }, { x: 80, z: 2.5 });
    // Before 4.12 a light took its slot whole: a jump of its full strength (1.0) in one step; now some 0.07.
    expect(share).toBeLessThan(0.2);
    expect(light).toBeLessThan(0.03);
  });

  it("brings a lone light in from far off without a jump", () => {
    const lights = new ToonPointLights();
    lights.add("far", lamp(0, 0));
    const { share } = walk(lights, { x: 200, z: 0 }, { x: 0, z: 0 });
    expect(share).toBeLessThan(0.05);
    expect(shares(lights).get("0,0")).toBe(1);
  });

  it("gives the nearest the slots, whole, wherever they were registered", () => {
    const lights = new ToonPointLights();
    market(lights);
    lights.setFocus(30, 0);
    const keys = lights.slots.map((s) => s.key);
    expect(keys).toHaveLength(MAX_POINT_LIGHTS);
    expect(keys.slice(0, 3).sort()).toEqual(["festoon-10-0", "festoon-9-0", "festoon-11-0"].sort());
    expect(lights.slots[0]!.weight).toBe(1);
  });

  it("keeps a light with a priority whole, and every light whole without a focus", () => {
    const lights = new ToonPointLights();
    market(lights);
    for (const s of lights.slots) expect(s.weight).toBe(1);
    lights.add("searchlight", { ...lamp(500, 0), priority: 1 });
    lights.setFocus(0, 0);
    expect(lights.slots[0]).toMatchObject({ key: "searchlight", weight: 1 });
  });

  it("keeps an interior's own lamps whole: few, near, no edge among them", () => {
    const lights = new ToonPointLights();
    market(lights);
    for (let k = 0; k < 3; k++) lights.add(`hall-${k}`, lamp(100 + k * 4, 0));
    lights.setScope("hall-");
    lights.setFocus(104, 0);
    expect(lights.slots.map((s) => s.weight)).toEqual([1, 1, 1]);
  });

  /**
   * The NPR reference frame (`?reference`, M0 by Neon Koi): the lights there as the shader got them (probed 4.12). Slots
   * centred on the camera went to the signs round and behind it, and the lantern lighting the bar's wall 22 m ahead,
   * the frame's motivated light, had none; centred ahead of the view it keeps one.
   */
  it("gives the reference frame's lantern ahead of the view a slot, before the signs behind the camera", () => {
    const at = (x: number, z: number, range: number): PointLightDef => ({ position: { x, y: 4, z }, color: "#ffffff", range, intensity: 1 });
    const reference: [string, PointLightDef][] = [
      ["sign-koi", at(315, -92.7, 11)],
      ["lamp-behind", at(326, -91.5, 14)],
      ["sign-koi-2", at(322.9, -98.8, 11)],
      ["sign-green", at(319.4, -73.8, 11)],
      ["sign-orange", at(314, -74, 11)],
      ["lamp-pink", at(334, -81.2, 14)],
      ["lamp-blue", at(304, -77.5, 14)],
      ["sign-kusuri", at(298.4, -92.2, 11)],
      ["sign-lime", at(306.5, -73.2, 11)],
      ["sign-cyan", at(320, -68.8, 11)],
      ["lantern", at(297, -89.4, 14)],
    ];
    const camera = { x: 319.09, z: -89.87 };
    const yaw = -2.0883;
    const weightOf = (focus: [number, number]) => {
      const lights = new ToonPointLights();
      for (const [k, l] of reference) lights.add(k, l);
      lights.setFocus(...focus);
      return lights.slots.find((s) => s.key === "lantern")?.weight ?? 0;
    };
    expect(weightOf([camera.x, camera.z])).toBe(0);
    expect(weightOf(lightFocus(camera, { x: Math.sin(yaw), z: Math.cos(yaw) }))).toBeGreaterThan(0.5);
  });
});

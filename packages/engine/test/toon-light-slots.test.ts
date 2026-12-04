import { describe, expect, it } from "vitest";
import type { PointLightDef } from "../src/npr/lighting";
import { ToonPointLights, pointLightAt } from "../src/npr/toon-point-lights";
import { MAX_POINT_LIGHTS } from "../src/npr/toon-shader";

/** A frame at 60 fps (s). */
const DT = 1 / 60;

type Flat = { x: number; z: number };

/**
 * The toon shader's eight point slots as the eye walks and turns (the user's 4.12: a light must not
 * seem to switch on only when the player comes near): each light's share and the light on the ground
 * round the eye change smoothly, frame by frame, with no jump where a light takes or leaves a slot.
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
  const ground = (lights: ToonPointLights, p: Flat): number => uniforms(lights).reduce((n, u) => n + u.strength * pointLightAt(u.at, { x: p.x, y: 0, z: p.z }), 0);

  /**
   * The largest change of any light's share and of the ground's light under the eye between frames,
   * the focus and the eye of frame k from `at`, DT a frame: 0.1 m a frame is a sprint of 6 m/s, 0.05 rad
   * a frame a turn of 3 rad/s (the pad's full stick turns 2.8).
   */
  const frames = (lights: ToonPointLights, steps: number, at: (k: number) => { focus: Flat; eye: Flat }) => {
    let share = 0;
    let light = 0;
    let before: Map<string, number> | null = null;
    let under = 0;
    for (let k = 0; k <= steps; k++) {
      const { focus, eye } = at(k);
      lights.setFocus(focus.x, focus.z, DT);
      const now = shares(lights);
      const g = ground(lights, eye);
      if (before) {
        for (const key of new Set([...before.keys(), ...now.keys()])) share = Math.max(share, Math.abs((now.get(key) ?? 0) - (before.get(key) ?? 0)));
        light = Math.max(light, Math.abs(g - under));
      }
      before = now;
      under = g;
    }
    return { share, light };
  };
  /** A walk at 0.1 m a frame, the focus on the eye. */
  const walk = (lights: ToonPointLights, from: Flat, to: Flat) => {
    const steps = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.1);
    return frames(lights, steps, (k) => {
      const p = { x: from.x + ((to.x - from.x) * k) / steps, z: from.z + ((to.z - from.z) * k) / steps };
      return { focus: p, eye: p };
    });
  };
  /**
   * A full turn of the view in place at 0.05 rad a frame with the focus 8 m ahead of it, where 67fb59e7 put it: it sweeps
   * round at 24 m/s, the hardest a focus moves. The renderer now centres the slots on the player (`light-focus.ts`),
   * whom the view turns round, but the slots must hold even so.
   */
  const turn = (lights: ToonPointLights, eye: Flat, yaw: number) =>
    frames(lights, Math.ceil((2 * Math.PI) / 0.05), (k) => ({ focus: { x: eye.x + 8 * Math.sin(yaw + k * 0.05), z: eye.z + 8 * Math.cos(yaw + k * 0.05) }, eye }));
  /** Frames standing still, till every fade is over. */
  const rest = (lights: ToonPointLights, at: Flat) => {
    for (let k = 0; k < 60; k++) lights.setFocus(at.x, at.z, DT);
  };

  it("gives a light its slot and takes it back dark, through a market of more lamps than slots", () => {
    const lights = new ToonPointLights();
    market(lights);
    const { share, light } = walk(lights, { x: -40, z: 2.5 }, { x: 80, z: 2.5 });
    // Before 4.12 a light took its slot whole: a jump of its full strength (1.0) in one step.
    expect(share).toBeLessThan(0.1);
    expect(light).toBeLessThan(0.03);
  });

  it("turns the view in the market without a jump", () => {
    const lights = new ToonPointLights();
    market(lights);
    lights.setFocus(16.5, 7.5);
    const { share, light } = turn(lights, { x: 16.5, z: 7.5 }, 0);
    expect(share).toBeLessThan(0.1);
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
    // Coming in while the slots fade, it takes the faintest at once.
    lights.add("searchlight-2", { ...lamp(500, 0), priority: 1 });
    lights.setFocus(0.1, 0, DT);
    expect(lights.slots.find((s) => s.key === "searchlight-2")?.weight).toBe(1);
  });

  it("keeps an interior's own lamps whole: few, near, no edge among them", () => {
    const lights = new ToonPointLights();
    market(lights);
    for (let k = 0; k < 3; k++) lights.add(`hall-${k}`, lamp(100 + k * 4, 0));
    lights.setScope("hall-");
    lights.setFocus(104, 0);
    expect(lights.slots.map((s) => s.weight)).toEqual([1, 1, 1]);
  });

  it("fades a light out of its slot when it is taken away, and back in when it returns", () => {
    const lights = new ToonPointLights();
    lights.add("a", lamp(0, 0));
    lights.setFocus(0, 0);
    lights.remove("a");
    expect(lights.slots[0]).toMatchObject({ key: "a", weight: 1 });
    const { share } = frames(lights, 30, () => ({ focus: { x: 0, z: 0 }, eye: { x: 0, z: 0 } }));
    expect(share).toBeLessThan(0.1);
    expect(lights.count).toBe(0);
  });

  /**
   * More equal lamps than slots round the focus (the verifier's probe of 4.12): every light is as
   * important as the first left out, and a weight measured against that edge put all eight out. In a
   * ring of 12 lamps 10 m round the focus, and 2 m off its middle, the eight in the slots are whole and
   * the ground in the middle is lit at least as by the eight first registered, the slots before 4.12.
   */
  it("keeps a ring of equal lamps whole, more of them than slots", () => {
    const ring = (k: number): PointLightDef => ({
      position: { x: 10 * Math.cos((k * Math.PI) / 6), y: 4.2, z: 10 * Math.sin((k * Math.PI) / 6) },
      color: "#ffcf8a",
      range: 14,
      intensity: 0.85,
    });
    for (const at of [
      { x: 0, z: 0 },
      { x: 2, z: 0 },
      { x: 0.6, z: -1.9 },
    ]) {
      const lights = new ToonPointLights();
      for (let k = 0; k < 12; k++) lights.add(`ring-${k}`, ring(k));
      lights.setFocus(0, 0);
      walk(lights, { x: 0, z: 0 }, at);
      rest(lights, at);
      const sum = lights.slots.reduce((n, s) => n + s.weight, 0);
      expect(sum, `${at.x},${at.z}`).toBeGreaterThan(7.99);
      const before = Array.from({ length: MAX_POINT_LIGHTS }, (_, k) => ring(k)).reduce((n, l) => n + l.intensity * pointLightAt(l, { x: at.x, y: 0, z: at.z }), 0);
      expect(ground(lights, at), `${at.x},${at.z}`).toBeGreaterThanOrEqual(before - 1e-9);
    }
  });

  /**
   * The NPR reference frame (`?reference`, M0 on the deptak by Neon Koi): its point lights as probed in the browser on
   * 4.12 (the shader's uniforms), the neon signs' (0.55, 11 m) and the lamps' (0.85, 14 m). The lantern over Koi's door
   * is a street lamp of the map (a halo, no point light). Ranked by nearness to the camera, the slots went to the signs
   * round and behind it and the lamp at the deptak's end by the bar's corner had none; ranked by importance at Seki, whom
   * the camera follows, the lamps and the sign by her are whole. Turning the view there changes no light by much a frame.
   */
  const reference = (): ToonPointLights => {
    const sign = (x: number, z: number): PointLightDef => ({ position: { x, y: 3, z }, color: "#ff2e87", range: 11, intensity: 0.55 });
    const lampAt = (x: number, z: number): PointLightDef => ({ position: { x, y: 4.2, z }, color: "#ffcf8a", range: 14, intensity: 0.85 });
    const all: [string, PointLightDef][] = [
      ["sign-koi", sign(315, -92.7)],
      ["lamp-behind", lampAt(326, -91.5)],
      ["sign-koi-2", sign(322.9, -98.8)],
      ["sign-green", sign(319.4, -73.8)],
      ["sign-orange", sign(314, -74)],
      ["sign-orange-2", sign(309.4, -111.1)],
      ["lamp-pink", lampAt(334, -81.2)],
      ["lamp-blue", lampAt(304, -77.5)],
      ["sign-kusuri", sign(298.4, -92.2)],
      ["sign-lime", sign(306.5, -73.2)],
      ["sign-cyan", sign(320, -68.8)],
      ["lamp-deptak-end", lampAt(297, -89.4)],
    ];
    const lights = new ToonPointLights();
    for (const [k, l] of all) lights.add(k, l);
    return lights;
  };
  const camera = { x: 319.09, z: -89.87 };
  const yaw = -2.0883;
  const seki = { x: 314.1, z: -91.64 };

  it("keeps the reference frame's lamps and the sign by Seki whole: the most important take the slots", () => {
    const lights = reference();
    lights.setFocus(seki.x, seki.z);
    const weight = (key: string) => lights.slots.find((s) => s.key === key)?.weight ?? 0;
    for (const key of ["sign-koi", "lamp-behind", "lamp-deptak-end", "lamp-blue", "sign-kusuri", "sign-koi-2"]) expect(weight(key), key).toBe(1);
  });

  it("turns the view in the reference frame's place without a jump", () => {
    const lights = reference();
    lights.setFocus(camera.x + 8 * Math.sin(yaw), camera.z + 8 * Math.cos(yaw));
    const { share, light } = turn(lights, camera, yaw);
    expect(share).toBeLessThan(0.1);
    expect(light).toBeLessThan(0.03);
  });
});

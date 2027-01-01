import { describe, expect, it } from "vitest";
import { PLAC_ZAMKOWY_LAMPS, RUSKA_LAMPS, SCENE_LAMP_GROUPS } from "@seki/sim";
import type { PointLightDef } from "../src/npr/lighting";
import { LIGHT_FOCUS_FROM_EYE } from "../src/npr/light-focus";
import { ToonPointLights, lightImportance, lightReach } from "../src/npr/toon-point-lights";
import { MAX_POINT_LIGHTS } from "../src/npr/toon-shader";
import { SCENE_LAMP_REACH, SCENE_LAMP_SLOTS, SceneLamps } from "../src/renderer/mapcity/scene-lamps";

/** The scenes' lights on the map (ADR-0102 point 5): the nearest few within reach, none elsewhere or in a closed hall. */
describe("the scenes' lamps", () => {
  const fake = () => {
    const lights = new Map<string, PointLightDef>();
    let adds = 0;
    return {
      lights,
      adds: () => adds,
      materials: {
        addLight: (k: string, l: PointLightDef) => {
          adds++;
          lights.set(k, l);
        },
        removeLight: (k: string) => void lights.delete(k),
      },
    };
  };
  const { x, z } = PLAC_ZAMKOWY_LAMPS.centre;
  const flat = (p: { x: number; z: number }, q: { x: number; z: number }) => Math.hypot(p.x - q.x, p.z - q.z);
  const every = SCENE_LAMP_GROUPS.flatMap((g) => g.lamps);
  /** The keys of the `n` scene lights within reach of `p` most important there, as the shader ranks them. */
  const nearestTo = (p: { x: number; z: number }, n = SCENE_LAMP_SLOTS) =>
    every
      .filter((l) => flat(l.at, p) < SCENE_LAMP_REACH)
      .map((l) => ({ l, w: lightImportance({ ...l, position: l.at }, flat(l.at, p)) }))
      .sort((a, b) => b.w - a.w || (a.l.key < b.l.key ? -1 : 1))
      .slice(0, n)
      .map((e) => e.l.key);

  it("registers a light only from past the shader's fade, so it comes in dark", () => {
    for (const l of every) expect(SCENE_LAMP_REACH, l.key).toBeGreaterThanOrEqual(lightReach(l) + LIGHT_FOCUS_FROM_EYE);
    expect(SCENE_LAMP_SLOTS).toBeGreaterThan(MAX_POINT_LIGHTS);
  });

  it("registers the lights nearest the eye of every scene within reach, none farther", () => {
    for (const eye of [
      { x: x + 20, y: 0, z },
      { x: x + 300, y: 0, z },
      { x: RUSKA_LAMPS.centre.x, y: 0, z: RUSKA_LAMPS.centre.z + 40 },
    ]) {
      const { lights, materials } = fake();
      const lamps = new SceneLamps(materials);
      lamps.update(eye, true);
      expect(new Set(lights.keys())).toEqual(new Set(nearestTo(eye)));
      for (const l of lights.values()) expect(flat(l.position, eye)).toBeLessThan(SCENE_LAMP_REACH);
    }
  });

  it("lights the stalls round the eye, not the market's first ones, and follows the eye", () => {
    const { lights, materials, adds } = fake();
    const lamps = new SceneLamps(materials);
    for (const l of [RUSKA_LAMPS.lamps[0]!, RUSKA_LAMPS.lamps[RUSKA_LAMPS.lamps.length - 1]!]) {
      const eye = { x: l.at.x, y: l.at.y - 0.3, z: l.at.z + 3 };
      lamps.update(eye, true);
      expect(new Set(lights.keys())).toEqual(new Set(nearestTo(eye)));
      expect(lamps.groupsOn).toContain(RUSKA_LAMPS.id);
    }
    // A few lights registered at a time, not the market's 148 at once.
    expect(adds()).toBeLessThanOrEqual(2 * SCENE_LAMP_SLOTS);
  });
  type Flat = { x: number; z: number };
  /** The third-person camera's distance behind the player (`camera-rig.ts`). */
  const TPP = 2.2;
  /**
   * The user's 4.12: the light must not seem to switch on only when the player comes near. Frame by frame (60 fps), no
   * light the shader gets changes by much: none comes on whole, none goes off whole. `at(k)` gives the focus of frame k
   * (the player, as the renderer centres the slots, or a harder one) and the eye; it also gives the mean of the slots'
   * weights, how much of the eight the lights in them fill.
   */
  const frames = (steps: number, at: (k: number) => { focus: Flat; eye: Flat }) => {
    const slots = new ToonPointLights();
    const lamps = new SceneLamps({ addLight: (k, l) => slots.add(k, l), removeLight: (k) => slots.remove(k) });
    let before = new Map<string, number>();
    let jump = 0;
    let lit = 0;
    let filled = 0;
    for (let k = 0; k <= steps; k++) {
      const { focus, eye } = at(k);
      lamps.update({ ...eye, y: 0 }, true, [focus.x, focus.z]);
      slots.setFocus(focus.x, focus.z, 1 / 60);
      const now = new Map(slots.slots.map((s) => [s.key, s.light.intensity * s.weight]));
      if (k > 0) for (const key of new Set([...before.keys(), ...now.keys()])) jump = Math.max(jump, Math.abs((now.get(key) ?? 0) - (before.get(key) ?? 0)));
      lit = Math.max(lit, [...now.values()].reduce((a, b) => a + b, 0));
      filled += slots.slots.reduce((n, s) => n + s.weight, 0) / (steps + 1);
      before = now;
    }
    return { jump, lit, filled };
  };
  const along = (look: Flat, d: number, from: Flat): Flat => ({ x: from.x + look.x * d, z: from.z + look.z * d });

  it("brings the markets' lights in and out without a jump, walking in from 150 m and through at 0.1 m a frame", () => {
    for (const g of [RUSKA_LAMPS, PLAC_ZAMKOWY_LAMPS]) {
      const from = { x: g.centre.x + 150, z: g.centre.z + 10 };
      const to = { x: g.centre.x - 60, z: g.centre.z - 5 };
      const len = flat(from, to);
      const steps = Math.ceil(len / 0.1);
      const look = { x: (to.x - from.x) / len, z: (to.z - from.z) / len };
      const { jump, lit } = frames(steps, (k) => {
        const player = { x: from.x + ((to.x - from.x) * k) / steps, z: from.z + ((to.z - from.z) * k) / steps };
        return { focus: player, eye: along(look, -TPP, player) };
      });
      // Before 4.12 a light came on whole where its group's place came near, or as one of the five nearest.
      expect(jump, g.id).toBeLessThan(0.1);
      // And the market is lit when the eye is in it.
      expect(lit, g.id).toBeGreaterThan(2);
    }
  });

  /**
   * Turning the view in the middle of a market at 0.05 rad a frame (3 rad/s; the pad's full stick turns 2.8). The camera
   * goes round the player and the slots stay on the player: nothing changes. A focus 8 m ahead of the camera (the slots'
   * centre in 67fb59e7) sweeps round at 24 m/s and trades the slots as it goes; even then the cross-fade keeps every
   * change small, though the slots fill less while it lasts.
   */
  it("keeps the markets' lights steady while the view turns in them", () => {
    const steps = Math.ceil((4 * Math.PI) / 0.05);
    const look = (k: number): Flat => ({ x: Math.sin(k * 0.05), z: Math.cos(k * 0.05) });
    for (const g of [RUSKA_LAMPS, PLAC_ZAMKOWY_LAMPS]) {
      const player = { x: g.centre.x, z: g.centre.z };
      const orbit = frames(steps, (k) => ({ focus: player, eye: along(look(k), -TPP, player) }));
      expect(orbit.jump, g.id).toBe(0);
      const sweep = frames(steps, (k) => ({ focus: along(look(k), 8, player), eye: player }));
      expect(sweep.jump, g.id).toBeLessThan(0.1);
    }
  });

  it("keeps them off in a closed hall, however near", () => {
    const { lights, materials } = fake();
    const lamps = new SceneLamps(materials);
    lamps.update({ x, y: 0, z }, true);
    expect(lights.size).toBeGreaterThan(0);
    lamps.update({ x, y: 0, z }, false);
    expect(lights.size).toBe(0);
    expect(lamps.groupsOn).toEqual([]);
  });
});

import { verticalFov } from "@seki/core";
import { describe, expect, it } from "vitest";
import { arenaAddress } from "../src/arena/arena-address";
import { ARENA_VIEWS, arenaEye, arenaFov } from "../src/arena/arena-camera";
import { ArenaRun, arenaSimulation } from "../src/arena/arena-run";
import { CLIMB_Z, LANDING_Y, STEPS_FROM, arenaChunk, arenaFloor, arenaPoint } from "../src/arena/place";
import { SITUATIONS, SITUATION_IDS, type Situation, framesOf, inputsOf, isSituation } from "../src/arena/situations";
import { renderCalls } from "./fixtures/render-calls";

/** The arena's situations (ADR-0144): the same each time, and showing what their names and captions say. */

const run = (s: Situation, seed = s.seed) => new ArenaRun(renderCalls(), s, { hour: 13, seed });
/** Where everyone stands and how they are after each step. */
const course = (s: Situation, seed?: number): string[] => {
  const r = run(s, seed);
  return inputsOf(s).map(() => {
    r.step();
    return JSON.stringify([...r.sim.world].filter((e) => e.body).map((e) => [e.id, e.position, e.yaw, e.velocity, e.health?.current]));
  });
};
const origin = arenaPoint(0, 0, 0);
/** Her place on the arena and her speed at each picture. */
const atFrames = (s: Situation) => {
  const r = run(s);
  return framesOf(s).map(({ step, act }) => {
    while (r.steps < step) r.step();
    const { position: p, velocity: v, yaw } = r.sim.player()!;
    return { act, x: p.x - origin.x, y: p.y, z: p.z - origin.z, yaw, speed: Math.hypot(v!.x, v!.z) };
  });
};

describe("a situation played twice", () => {
  it.each(SITUATION_IDS)("%s goes the same step by step", (id) => {
    expect(course(SITUATIONS[id])).toEqual(course(SITUATIONS[id]));
  });
  it("goes otherwise from another seed, where chance has a say", () => {
    const { cios } = SITUATIONS;
    expect(course(cios, 8)).not.toEqual(course(cios));
  });
});

it.each([0, 13, 23])("starts at %i o'clock, in third person", (hour) => {
  const { clock, domain } = arenaSimulation(SITUATIONS.stop, { hour });
  expect({ seconds: clock.seconds, camera: domain.preferences.cameraMode }).toEqual({ seconds: hour * 3600, camera: "TPP" });
});

describe("the pictures of a situation", () => {
  it.each(SITUATION_IDS)("%s: in order, all within its acts", (id) => {
    const steps = framesOf(SITUATIONS[id]).map((f) => f.step);
    expect(steps).toEqual([...new Set(steps)].sort((a, b) => a - b));
    expect(steps.length).toBeGreaterThan(5);
  });
  it("names the act under way at its first and its last step, and refuses a moment outside", () => {
    const acts = [{ name: "a", seconds: 0.5 }, { name: "b", seconds: 0.5 }];
    const of = (...frames: number[]) => framesOf({ ...SITUATIONS.stop, acts, frames }).map((f) => [f.step, f.act]);
    expect(of(1 / 60, 0.5, 31 / 60, 1)).toEqual([[1, "a"], [30, "a"], [31, "b"], [60, "b"]]);
    expect(() => of(0)).toThrow("outside");
    expect(() => of(61 / 60)).toThrow("outside");
  });

  it("stop: she stands in the picture after each run, on the flat and then half way up the steps", () => {
    const shots = atFrames(SITUATIONS.stop);
    for (const s of shots) expect([s.act, s.speed > 3]).toEqual([s.act, s.act.startsWith("bieg")]);
    expect(shots.filter((s) => s.act === "stop").every((s) => s.y === 0 && s.x < STEPS_FROM)).toBe(true);
    const up = shots.filter((s) => s.act === "stop na schodach");
    expect(up.length).toBeGreaterThan(1);
    for (const s of up) {
      expect(s.y).toBeGreaterThan(LANDING_Y / 4);
      expect(s.y).toBeLessThan((3 * LANDING_Y) / 4);
      expect(s.z).toBeCloseTo(CLIMB_Z);
    }
  });

  it("chod: slower than the run, faster in the sprint, and a quarter turn to her right on the run", () => {
    const shots = atFrames(SITUATIONS.chod);
    const speed = (act: string) => shots.filter((s) => s.act === act).map((s) => s.speed);
    expect(Math.max(...speed("chod"))).toBeLessThan(Math.min(...speed("bieg")));
    expect(Math.max(...speed("bieg"))).toBeLessThan(Math.min(...speed("sprint")));
    expect(shots.at(-1)!.yaw - shots[0]!.yaw).toBeCloseTo(Math.PI / 2);
    expect(shots.every((s) => s.y === 0)).toBe(true);
  });

  it("cios: her two blows land on him and his on her, each in the very step of a picture", () => {
    const { cios } = SITUATIONS;
    const r = run(cios);
    const her = r.sim.player()!.id;
    const hits: { step: number; by: "her" | "him" }[] = [];
    // `steps` counts those done, so the step under way is the next.
    r.bus.on("DamageDealt", (e) => void hits.push({ step: r.steps + 1, by: e.sourceId === her ? "her" : "him" }));
    for (const _ of inputsOf(cios)) r.step();
    expect(hits.map((h) => h.by)).toEqual(["her", "her", "him"]);
    const steps = framesOf(cios).map((f) => f.step);
    for (const h of hits) expect(steps).toContain(h.step);
  });
});

describe("the arena's cameras", () => {
  const camera = { distance: 5, ahead: 0, frontTurn: 0, aspect: 1 };
  const at = { x: 1, y: 0, z: 2 };
  it("stand on her right and ahead of her, level with what they look at", () => {
    // Facing +z her right is +x.
    const [side, front] = ARENA_VIEWS.map((view) => arenaEye(view, at, 0, camera, () => 0));
    expect(side!.eye.x - at.x).toBeCloseTo(5);
    expect(side!.eye.z - at.z).toBeCloseTo(0);
    expect(front!.eye.x - at.x).toBeCloseTo(0);
    expect(front!.eye.z - at.z).toBeCloseTo(5);
    for (const { eye, target } of [side!, front!]) expect(eye.y).toBe(target.y);
  });
  const eyeOver = (floorAt: (x: number, z: number) => number) => arenaEye("przod", at, 0, camera, floorAt).eye.y;
  it("rise over the ground they stand on where it is higher than her, not where it is lower", () => {
    const from = (floor: number) => eyeOver((_, z) => (z > at.z + 4.95 ? floor : 0)) - floor;
    expect(from(2)).toBeCloseTo(0.9);
    expect(from(0.1)).toBeCloseTo(0.9);
    expect(eyeOver(() => 0)).toBeCloseTo(0.95);
    expect(eyeOver(() => -2)).toBeCloseTo(0.95);
  });
  it("look down a flight of steps ahead of her from high enough to see her ankles over every step drawn", () => {
    // Half a metre deep and a quarter high each, as on the arena; a ray meets the slope through their inner edges.
    const y = eyeOver((_, z) => Math.max(0, (z - at.z) * 0.5));
    expect(y).toBeCloseTo(0.1 + ((0.25 + 0.25 - 0.1) / 0.5) * 5);
    const sight = (s: number) => 0.1 + ((y - 0.1) * s) / 5;
    for (let s = 0.5; s < 5; s += 0.5) expect(sight(s)).toBeGreaterThanOrEqual(0.5 * s + 0.25 - 1e-9);
  });
  it("mind no unevenness under her ankles, nor a step at her very feet, and miss nothing as narrow as a post", () => {
    const wall = (from: number, to: number, high: number) => eyeOver((_, z) => (z > at.z + from && z < at.z + to ? high : 0));
    expect(wall(0, 5.1, 0.09)).toBeCloseTo(0.99);
    expect(wall(0, 0.48, 0.3)).toBeCloseTo(0.95);
    expect(wall(0.48, 0.52, 0.3)).toBeCloseTo(0.1 + (0.45 / 0.5) * 5);
    expect(wall(0.65, 0.75, 0.3)).toBeCloseTo(0.1 + (0.45 / 0.7) * 5);
  });
});

describe("the arena's place", () => {
  it("is a floor with steps up to a landing 3 m high and a ramp down from it", () => {
    const { world } = run(SITUATIONS.stop).sim;
    const at = (x: number, z: number) => {
      const p = arenaPoint(x, 0, z);
      return arenaFloor(world, p.x, p.z);
    };
    // On the ruler's lines a floor is as much higher as they are thick.
    expect([9.9, 13, 16.5, 19.5, 24.5, 29.1].map((x) => Math.round(at(x, 6) * 10) / 10)).toEqual([0, 1.5, 3, 3, 1.5, 0]);
    expect([3.9, 4.1, 7.9, 8.1].map((z) => at(18.5, z) > 2.9)).toEqual([false, true, true, false]);
  });
  it("is one chunk of 80 m with everything on it, and the figures too", () => {
    const { bounds: b, props } = arenaChunk([]);
    expect([b.maxX - b.minX, b.maxZ - b.minZ]).toEqual([80, 80]);
    const inside = (x: number, z: number) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ;
    for (const p of props) expect(inside(p.center.x, p.center.z)).toBe(true);
  });
});

it("her whole figure stands in the picture and fills half of it, whatever the window's shape", () => {
  for (const aspect of [2 / 3, 1, 16 / 9, 3])
    for (const id of SITUATION_IDS) {
      const share = 1.65 / (2 * SITUATIONS[id].camera.distance * Math.tan(verticalFov(arenaFov(aspect), aspect) / 2));
      expect(share).toBeGreaterThan(0.5);
      expect(share).toBeLessThan(0.7);
    }
});

it("the address names the situation and the hour, at one in the afternoon of the first one by default", () => {
  expect(arenaAddress("?arena=cios&godzina=21&quality=low")).toEqual({ situation: "cios", hour: 21 });
  expect(arenaAddress("?arena=chod&godzina=0")).toEqual({ situation: "chod", hour: 0 });
  expect(arenaAddress("?arena")).toEqual({ situation: "stop", hour: 13 });
  expect(() => arenaAddress("?arena=cioss")).toThrow("arena: cioss? (stop, chod, cios)");
});

it("knows its situations by name, and no property every object has", () => {
  expect([...SITUATION_IDS, "toString", ""].map(isSituation)).toEqual([...SITUATION_IDS.map(() => true), false, false]);
});

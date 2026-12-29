import { MELEE_KNOCKDOWN, type Vec3, WEAPON_CATALOG, verticalFov } from "@seki/core";
import { describe, expect, it } from "vitest";
import { arenaAddress, arenaSearch } from "../src/arena/arena-address";
import { ARENA_FOV_DEG, ARENA_VIEWS, type ArenaView, arenaEye, arenaFov, situationEye } from "../src/arena/arena-camera";
import { ArenaRun, arenaSimulation } from "../src/arena/arena-run";
import { CLIMB_Z, LANDING_Y, STEPS_FROM, arenaChunk, arenaFloor, arenaPoint } from "../src/arena/place";
import { SITUATIONS, SITUATION_IDS, type Situation, type SituationId, framesOf, inputsOf, isSituation } from "../src/arena/situations";
import { arenaCalls } from "./fixtures/render-calls";

/** The arena's situations (ADR-0144): the same each time, and showing what their names and captions say. */

const run = (s: Situation, seed = s.seed) => new ArenaRun(arenaCalls(), s, { hour: 13, seed });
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

describe("the knockdown", () => {
  it("powalony: she parries him and her next blow lays him down for as long as a knockdown takes, each in the step of a picture", () => {
    const { powalony } = SITUATIONS;
    const r = run(powalony);
    const him = [...r.sim.world].find((e) => e.enemy)!.id;
    const his: { step: number; seconds: number }[] = [];
    r.bus.on("Staggered", (e) => void (e.entityId === him && his.push({ step: r.steps + 1, seconds: e.duration })));
    for (const _ of inputsOf(powalony)) r.step();
    expect(his.map((s) => s.seconds)).toEqual([0.3, 0.9, MELEE_KNOCKDOWN]);
    const frames = framesOf(powalony);
    for (const { step } of his.slice(1)) expect(frames.map((f) => f.step)).toContain(step);
    // He is seen down, getting up and on his feet again.
    const up = his[2]!.step + MELEE_KNOCKDOWN * 60;
    expect(frames.filter((f) => f.step > his[2]!.step && f.step < up).length).toBeGreaterThan(7);
    expect(frames.at(-1)!.step).toBeGreaterThan(up);
    expect(frames.at(-1)!.act).toBe("stoi");
  });
});

describe("the fight from cover", () => {
  /** The shots that hit and by whom, and how the gunner was in the step of each: up or down, hiding or up for his burst. */
  const fight = (id: SituationId) => {
    const s = SITUATIONS[id];
    const r = run(s);
    const her = r.sim.player()!;
    const him = [...r.sim.world].find((e) => e.enemy)!;
    const log: { step: number; what: string }[] = [];
    r.bus.on("DamageDealt", (e) => void log.push({ step: r.steps + 1, what: e.sourceId === her.id ? "hers" : "his" }));
    const at = new Map<number, { crouch: number; hidden: number; share: number; away: number; herCrouch: number }>();
    for (const _ of inputsOf(s)) {
      r.step();
      at.set(r.steps, {
        crouch: him.posture?.amount ?? 0,
        hidden: him.cover?.t ?? 0,
        share: him.health!.current / him.health!.max,
        away: him.position.x - origin.x,
        herCrouch: her.posture?.amount ?? 0,
      });
    }
    return { at, log, frames: framesOf(s) };
  };

  it("oslona: she rises, hits him and ducks, he hides, then rises and hits her; each hit in the step of a picture", () => {
    const { at, log, frames } = fight("oslona");
    expect(log.map((l) => l.what)).toEqual(["hers", "his", "his"]);
    const steps = frames.map((f) => f.step);
    for (const l of log) expect(steps).toContain(l.step);
    const [first, second, last] = log.map((l) => at.get(l.step)!);
    expect(first!.herCrouch).toBeLessThan(0.3);
    // Both down behind their walls between the two.
    expect(frames.some(({ step }) => step > log[0]!.step && step < log[1]!.step && at.get(step)!.hidden === 1 && at.get(step)!.crouch === 1 && at.get(step)!.herCrouch > 0.9)).toBe(true);
    expect(second!.crouch).toBeLessThan(0.3);
    expect([last!.crouch, last!.herCrouch]).toEqual([0, 0]);
  });

  it("oslona-ranny: hit on his way, he walks behind the wall hurt, hides, is hit again as he stands over it and hides once more", () => {
    const { at, log, frames } = fight("oslona-ranny");
    const hers = log.filter((l) => l.what === "hers").map((l) => l.step);
    expect(hers).toHaveLength(2);
    for (const step of hers) expect(frames.map((f) => f.step)).toContain(step);
    const [first, second] = hers.map((step) => at.get(step)!);
    const last = at.get(frames.at(-1)!.step)!;
    expect(first!.away - second!.away).toBeGreaterThan(1.5);
    // Hurt as the picture tells (`HURT_FROM`) from the first hit on, badly from the second, and alive.
    expect(at.get(frames[0]!.step)!.share).toBeGreaterThanOrEqual(0.5);
    expect(first!.share).toBeLessThan(0.35);
    expect(second!.share).toBeLessThan(0.15);
    expect(second!.share).toBeGreaterThan(0);
    expect(frames.some(({ step }) => step > hers[0]! && step < hers[1]! && at.get(step)!.hidden === 1)).toBe(true);
    expect([second!.crouch, last.hidden]).toEqual([0, 1]);
  });
});

it("oslona gives her what the story has given her by then: past the fixer, no novice, a gun with three more magazines", () => {
  const { flags, progression, ammo, equipment, inventory } = arenaSimulation(SITUATIONS.oslona, { hour: 13 }).domain;
  expect([flags.includes("met_fixer"), progression.level, equipment.active]).toEqual([true, 5, "secondary"]);
  const { ammo: kind, magazine } = WEAPON_CATALOG.unity9;
  expect(inventory.items.find((i) => i.uid === equipment.secondary)).toMatchObject({ def: "unity9" });
  expect(kind && ammo[kind]).toBe(3 * magazine);
});

it("her shot from behind the wall goes to his chest", () => {
  const r = run(SITUATIONS.oslona);
  const heights: number[] = [];
  r.bus.on("DamageDealt", (e) => e.sourceId === r.sim.player()!.id && void heights.push(e.at.y - [...r.sim.world].find((o) => o.enemy)!.position.y));
  while (r.steps < r.length) r.step();
  // Over the wall (1.2 m) and under his shoulders.
  expect(heights).toHaveLength(1);
  expect(heights[0]).toBeGreaterThan(1.22);
  expect(heights[0]).toBeLessThan(1.38);
});

it("auto: she gets in, drives off, brakes to a stand and gets out beside the car", () => {
  const s = SITUATIONS.auto;
  const r = run(s);
  const car = r.sim.world.with("car").first!;
  const shots = framesOf(s).map(({ step, act }) => {
    while (r.steps < step) r.step();
    const { driving, carAct } = r.sim.session;
    return { act, way: carAct?.kind ?? (driving === null ? "on foot" : "driving"), speed: Math.hypot(car.car!.vel.x, car.car!.vel.z), x: car.position.x - origin.x };
  });
  const of = (act: string) => shots.filter((q) => q.act === act);
  expect([...new Set(shots.map((q) => `${q.act}: ${q.way}`))]).toEqual(["stoi: on foot", "wsiada: enter", "rusza: driving", "hamuje: driving", "wysiada: exit", "wysiada: on foot"]);
  expect(Math.max(...of("rusza").map((q) => q.speed))).toBeGreaterThan(5);
  for (const q of of("wysiada")) expect(q.speed).toBeLessThan(0.3);
  expect(shots.at(-1)!.x - shots[0]!.x).toBeGreaterThan(5);
  const { position: p } = r.sim.player()!;
  expect(Math.hypot(p.x - car.position.x, p.z - car.position.z)).toBeLessThan(2.5);
});

describe("the arena's cameras", () => {
  const front = { distance: 5, ahead: 0, turn: 0 };
  const at = { x: 1, y: 0, z: 2 };
  it("stand on her right and ahead of her, level with what they look at", () => {
    // Facing +z her right is +x.
    const [side, ahead] = ARENA_VIEWS.map((view) => situationEye(SITUATIONS.stop.camera, view, { position: at, yaw: 0 }, () => 0));
    expect(side!.eye.x - at.x).toBeCloseTo(5);
    expect(side!.eye.z - at.z).toBeCloseTo(0);
    expect(ahead!.eye.x - at.x).toBeCloseTo(0);
    expect(ahead!.eye.z - at.z).toBeCloseTo(5);
    for (const { eye, target } of [side!, ahead!]) expect(eye.y).toBe(target.y);
  });
  it("on a spot of the arena stay there, whatever she does, and mind no wall before them", () => {
    const { eye, target } = arenaEye({ ...front, ahead: 1, at: { x: 3, z: -4 }, yaw: Math.PI / 2 }, at, 1, (x) => (x < arenaPoint(6, 0, 0).x ? 2 : 0));
    expect(target).toEqual({ ...arenaPoint(4, 0.95, -4), z: expect.closeTo(arenaPoint(4, 0, -4).z) });
    expect(eye).toEqual({ ...arenaPoint(9, 0.95, -4), z: expect.closeTo(arenaPoint(9, 0, -4).z) });
  });
  const eyeOver = (floorAt: (x: number, z: number) => number) => arenaEye(front, at, 0, floorAt).eye.y;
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

/** Where a point of the world is in a view's picture: across and up from its middle, in halves of its height. */
const inPicture = ({ eye, target }: ReturnType<typeof arenaEye>, p: Vec3) => {
  const f = { x: target.x - eye.x, y: target.y - eye.y, z: target.z - eye.z };
  const level = Math.hypot(f.x, f.z);
  const long = Math.hypot(level, f.y);
  const d = { x: p.x - eye.x, y: p.y - eye.y, z: p.z - eye.z };
  const deep = (d.x * f.x + d.y * f.y + d.z * f.z) / long;
  const half = deep * Math.tan(((ARENA_FOV_DEG / 2) * Math.PI) / 180);
  return { across: (d.x * f.z - d.z * f.x) / level / half, up: (d.y * level - (f.y * (d.x * f.x + d.z * f.z)) / level) / long / half };
};

describe("everyone a view is for stands in it whole at every picture", () => {
  /** Whom each view shows, and how far an arm, a head thrown back or a bonnet reaches from its middle (m). */
  const SHOWN: Record<SituationId, Record<ArenaView, Partial<Record<"her" | "him" | "car", number>>>> = {
    stop: { bok: { her: 0.5 }, przod: { her: 0.5 } },
    chod: { bok: { her: 0.5 }, przod: { her: 0.5 } },
    cios: { bok: { her: 0.7, him: 0.9 }, przod: { her: 0.7, him: 0.9 } },
    // Lying he reaches some 1.6 m from where he stood.
    powalony: { bok: { her: 0.7, him: 1.7 }, przod: { her: 0.7, him: 1.7 } },
    oslona: { bok: { her: 0.7, him: 0.7 }, przod: { him: 0.7 } },
    "oslona-ranny": { bok: { him: 0.7 }, przod: { him: 0.7 } },
    auto: { bok: { her: 0.5, car: 2.2 }, przod: { her: 0.5, car: 1.8 } },
  };
  it.each(SITUATION_IDS)("%s", (id) => {
    const s = SITUATIONS[id];
    const r = run(s);
    const who = { her: r.sim.player(), him: [...r.sim.world].find((e) => e.enemy), car: r.sim.world.with("car").first };
    for (const { step } of framesOf(s)) {
      while (r.steps < step) r.step();
      for (const view of ARENA_VIEWS) {
        const camera = r.camera(view);
        for (const [name, reach] of Object.entries(SHOWN[id][view])) {
          const { position: p } = who[name as keyof typeof who]!;
          const feet = name === "car" ? 0 : p.y;
          const seen = [0, 1.75].flatMap((y) => [-reach, 0, reach].map((d) => inPicture(camera, { x: p.x + d, y: feet + y, z: p.z })));
          expect({ step, view, name, whole: Math.max(...seen.map((q) => Math.abs(q.across))) < s.camera.aspect && Math.max(...seen.map((q) => Math.abs(q.up))) < 1 }).toEqual({ step, view, name, whole: true });
        }
      }
    }
  });
});

describe("at a tenth of the speed, between the steps too", () => {
  /** Whom each view's camera goes with; one on a spot of the arena goes with nobody. */
  const FOLLOWS = { stop: "her", chod: "her", cios: "her", auto: "car" } as const;
  it.each(Object.entries(FOLLOWS).flatMap(([id, whom]) => ARENA_VIEWS.map((view) => [id as keyof typeof FOLLOWS, view, whom] as const)))("%s, %s: %s stands still in the picture, not shaken once a step", (id, view, whom) => {
    const render = arenaCalls();
    const r = new ArenaRun(render, SITUATIONS[id], { hour: 13 });
    const who = (whom === "car" ? r.sim.world.with("car").first : r.sim.player())!.id;
    const seen: { across: number; up: number }[] = [];
    const way = new Set<number>();
    while (r.steps < r.length) {
      r.advance();
      for (let tenth = 1; tenth <= 10; tenth++) {
        r.draw(tenth / 10);
        const { position: p, yaw } = render.drawn.get(who)!;
        way.add(p.x);
        // The right shoulder, so a turn counts as well as a step.
        seen.push(inPicture(r.camera(view), { x: p.x + Math.cos(yaw) * 0.25, y: p.y + 1.4, z: p.z - Math.sin(yaw) * 0.25 }));
      }
    }
    const most = (at: "across" | "up") => Math.max(...seen.slice(1).map((q, i) => Math.abs(q[at] - seen[i]![at])));
    // Half a pixel of a phone's 360 rows. She did move, and was drawn on the way.
    expect(way.size).toBeGreaterThan(50);
    expect([most("across") < 0.5 / 180, most("up") < 0.5 / 180]).toEqual([true, true]);
  });
});

it("auto: her car's stop lamps are told of each step, as the game's loop tells them: braking, then none on foot", () => {
  const render = arenaCalls();
  const r = new ArenaRun(render, SITUATIONS.auto, { hour: 13 });
  const acts = SITUATIONS.auto.acts.flatMap((a) => Array.from({ length: Math.round(a.seconds * 60) }, () => a.name));
  while (r.steps < r.length) r.step();
  expect(render.lamps).toHaveLength(r.length);
  const during = (act: string) => render.lamps.filter((_, i) => acts[i] === act).map(([car]) => car);
  const { id } = r.sim.world.with("car").first!;
  expect(during("stoi").every((c) => c === null)).toBe(true);
  expect(during("rusza").at(-1)).toEqual({ id, braking: false, reversing: false });
  expect(during("hamuje")[0]).toEqual({ id, braking: true, reversing: false });
  expect(during("wysiada").at(-1)).toBeNull();
  // Nobody pulls the stalk here.
  expect(render.lamps.every(([, press]) => press === 0)).toBe(true);
});

describe("a figure's size in the picture", () => {
  const share = (distance: number, aspect: number, wide: number) => 1.65 / (2 * distance * Math.tan(verticalFov(arenaFov(aspect, wide), aspect) / 2));
  it("half of its height or more in a view of every situation, a third in the other, whatever the window's shape", () => {
    for (const id of SITUATION_IDS) {
      const { bok, przod, aspect: wide } = SITUATIONS[id].camera;
      for (const aspect of [wide, 2.3, 3]) {
        const [near, far] = [Math.min(bok.distance, przod.distance), Math.max(bok.distance, przod.distance)];
        expect(share(near, aspect, wide)).toBeGreaterThan(0.48);
        expect(share(near, aspect, wide)).toBeLessThan(0.7);
        expect(share(far, aspect, wide)).toBeGreaterThan(0.33);
      }
    }
  });
  it("smaller in a window too narrow for the situation, by as much as the window is", () => {
    const across = (aspect: number, wide: number) => Math.tan(verticalFov(arenaFov(aspect, wide), aspect) / 2) * aspect;
    expect(share(5, 1, 2)).toBeCloseTo(share(5, 2, 2) / 2);
    expect(across(1, 2)).toBeCloseTo(across(2, 2));
    // A phone held upright.
    expect(across(360 / 800, 2.2)).toBeCloseTo(across(2.2, 2.2));
  });
});

it("the address names the situation and the hour, at one in the afternoon of the first one by default", () => {
  expect(arenaAddress("?arena=cios&godzina=21&quality=low")).toEqual({ situation: "cios", hour: 21 });
  expect(arenaAddress("?arena=chod&godzina=0")).toEqual({ situation: "chod", hour: 0 });
  expect(arenaAddress("?arena")).toEqual({ situation: "stop", hour: 13 });
  expect(() => arenaAddress("?arena=cioss")).toThrow("arena: cioss? (stop, chod, cios, powalony, oslona, oslona-ranny, auto)");
});

it("the address keeps up with the page: the situation and the hour of the moment, the rest as it was", () => {
  expect(arenaSearch("?arena&quality=low", { situation: "oslona-ranny", hour: 0 })).toBe("?arena=oslona-ranny&quality=low&godzina=0");
  expect(arenaAddress(arenaSearch("?arena=stop&godzina=5", { situation: "auto", hour: 21.5 }))).toEqual({ situation: "auto", hour: 21.5 });
});

it("knows its situations by name, and no property every object has", () => {
  expect([...SITUATION_IDS, "toString", ""].map(isSituation)).toEqual([...SITUATION_IDS.map(() => true), false, false]);
});

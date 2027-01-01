import type { HeatState } from "@seki/core";
import { describe, expect, it } from "vitest";
import { TRAFFIC_ROUTES, TRAFFIC_ROWS } from "../src/content/traffic";
import { CHASE_UNITS, allOut, chaseLacks, keptOnHunt } from "../src/world/police-chase";
import { blockRank } from "../src/world/police-block";
import { patrolBeats, patrolId } from "../src/world/police-patrol";
import { crewSeats } from "../src/world/police-seats";
import { PARKED_INPUT, type PoliceDispatch, type PoliceUnit } from "../src/world/police-unit";
import { lanePose } from "../src/world/traffic";
import { nextCarId } from "../src/world/vehicle/saved-cars";
import { v3 } from "../src/world/vehicle/frame";
import { type Entity, ground } from "../src";
import { unitRoutes } from "../src/content/police-reach";
import { dispatch, joinHunt, pullUp } from "../src/systems/police-dispatch";
import { poseOn, progressOn } from "../src/world/police-driver";
import { nearestLanePoint } from "../src/world/police-lanes";
import { afterHerCar } from "../src/world/police-pursuit";
import { carOf, ctxOf, hunted, load, tenOClock } from "./police-crew-scene";
import { morningOnGrafa, way } from "./police-way-scene";
import { carAt, teleportPlayer } from "./helpers";

/*
 * A patrol car nobody is left to drive (G-2007): it stands on the street, abandoned, till she looks away, and is none of the
 * level's cars nor of the `MAX_UNITS` out. It counted till the hunt was over, up to 192 s, and its place in it was nobody's.
 */

const heat = (level: HeatState["level"]): HeatState => ({ level, faction: "tessen", searching: false, lastKnown: { x: 0, y: 0, z: 0 }, searchLeft: 60, cooldown: 0 });
const unit = (id: number, crew: "manned" | "dead", stage: PoliceUnit["stage"] = "engage"): PoliceUnit =>
  ({ id, unit: id, stage, crew: [], seats: crew === "dead" ? ["gone", "gone"] : crewSeats(), call: { at: { x: 0, y: 0, z: 0 }, kind: "secure", seconds: 10 } }) as unknown as PoliceUnit;
const out = (...units: PoliceUnit[]): PoliceDispatch => ({ calls: [], units });

describe("a car with its crew dead in the hunt's count (G-2007)", () => {
  const [a, dead, b, c] = [unit(3, "manned"), unit(5, "dead"), unit(7, "manned"), unit(9, "manned")];

  it("the level lacks a car for it, one that joined on seeing her too; with its crew in it, none", () => {
    expect([1, 2, 3].map((level) => chaseLacks(out(dead), heat(level as 1), 0, 1 / 60))).toEqual([1, 2, 3]);
    expect(chaseLacks(out(a, unit(5, "manned")), heat(2), 0, 1 / 60)).toBe(0);
    expect(chaseLacks(out(a, dead), heat(2), 0, 1 / 60)).toBe(1);
    expect(chaseLacks(out(a, dead), heat(2), 0, 1 / 60, [5])).toBe(1);
    expect(chaseLacks(out(a, unit(5, "manned", "return")), heat(2), 0, 1 / 60)).toBe(1);
    // One man of two left drives it on.
    expect(chaseLacks(out(a, { ...dead, seats: ["in", "gone"] }), heat(2), 0, 1 / 60)).toBe(0);
  });

  it("it keeps no place in it, joined or not: the next by its id takes it, the block's too", () => {
    const d = out(a, dead, b, c);
    expect(d.units.filter((u) => keptOnHunt(d, u, heat(2))).map((u) => u.id)).toEqual([3, 7]);
    expect(keptOnHunt(d, dead, heat(3), [5])).toBe(false);
    const rank = (units: PoliceUnit[]): number[] => units.filter((u) => blockRank(out(...units), u, heat(3))).map((u) => u.id);
    expect(rank([a, dead, b, c])).toEqual(rank([a, b, c]));
  });

  it("three with a crew are all there may be, one of them going back too; one abandoned is none of them", () => {
    expect([out(a, b), out(a, b, dead), out(a, b, c), out(a, b, unit(9, "manned", "return"))].map(allOut)).toEqual([false, false, true, true]);
  });
});

/** A unit on its way along Grafa's 170 m from 190 m along it. */
const PATH = way(190);
const on = (id: number, dead = false): PoliceUnit => ({ ...unit(id, dead ? "dead" : "manned", dead ? "engage" : "respond"), path: PATH, along: 20, left: 0, stuck: 0, ghost: 0, unseen: 0, aside: 0, blocked: 0, input: PARKED_INPUT, acts: [] });

describe("a car with its crew dead beside those that go on (G-2007)", () => {
  it("the next one drives up behind her car itself, not a place further back for the dead", () => {
    /** How far along Grafa the way after her car ends for the unit 9, `others` out with it. */
    const ends = (...others: PoliceUnit[]): number => {
      const sim = morningOnGrafa();
      const p = poseOn(PATH, 125);
      const [spot, yaw] = [ground(p.x, p.z, 0.05), Math.atan2(p.tx, p.tz)];
      teleportPlayer(sim, spot, yaw);
      const hers = sim.world.add({ id: nextCarId(sim.world), position: { ...spot }, prevPosition: { ...spot }, yaw, prevYaw: yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car: carAt(sim, "sedan", spot.x, spot.z, yaw) } as Entity);
      hers.car!.vel = v3(p.tx * 6, 0, p.tz * 6);
      sim.session.driving = hers.id;
      hunted(sim, spot, 2);
      const u = on(9);
      sim.session.police.units.push(...others, u);
      const ctx = { ...ctxOf(sim), tick: 0 };
      expect(afterHerCar(ctx, ctx.world.with("player").first!, u, poseOn(PATH, 20), 10)).toBe(true);
      const end = poseOn(u.path, u.path.length);
      return progressOn(PATH, end.x, end.z, 100, 100, 100);
    };
    const alone = ends();
    expect(ends(on(5, true))).toBeCloseTo(alone, 6);
    expect(alone - ends(on(5))).toBeGreaterThan(9);
  });

  it("with more out than three for them, the next is of a beat her ring of lanes holds, or none comes", () => {
    const sim = morningOnGrafa();
    const p = poseOn(PATH, 100);
    teleportPlayer(sim, ground(p.x, p.z, 0.05), 0);
    sim.step();
    const near = nearestLanePoint(p.x, p.z)!;
    const held = unitRoutes(TRAFFIC_ROWS, patrolBeats(), sim.player()!.position.x, sim.player()!.position.z, 0, () => false);
    const [inRing, beyond] = [patrolBeats().filter((b) => held.has(b.route)), patrolBeats().filter((b) => !held.has(b.route))];
    expect([inRing.length > 3, beyond.length > 0]).toEqual([true, true]);
    const next = (dead: readonly { unit: number }[]): PoliceUnit | null => {
      sim.session.police.units = dead.map((b) => ({ ...on(patrolId(b.unit), true), unit: b.unit }));
      return dispatch(ctxOf(sim), sim.player()!, { at: { x: p.x, y: 0, z: p.z }, kind: "secure", seconds: 10 }, near);
    };
    expect(held.has(patrolBeats()[next(inRing.slice(0, 3))!.unit]!.route)).toBe(true);
    expect(next(inRing)).toBeNull();
  });
});

describe("a patrol on its beat with three out, one of them with its crew dead (G-2007)", () => {
  /** Grafa's patrol on the street, she 50 m on beside its lane, `others` out: is it out too after `take`? */
  const goes = (take: typeof pullUp | typeof joinHunt, ...others: readonly PoliceUnit[]): boolean => {
    const sim = morningOnGrafa();
    const beat = patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Emanuela Grafa")!;
    const lane = TRAFFIC_ROUTES[beat.route]!;
    const p = lanePose(lane, 200);
    const at = ground(p.x, p.z, 0);
    const patrol = sim.world.add({ id: patrolId(beat.unit), position: at, prevPosition: at, yaw: p.yaw, prevYaw: p.yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "tessen-hover", tint: 0 }, vehicle: { route: beat.route, index: 0, guest: false, half: { l: 2.3, w: 1.12 }, s: 200, v: 8, aside: 0, blocked: 0, horn: 0, panic: null, patrol: { unit: beat.unit }, damage: 0 } } as unknown as Entity);
    const h = lanePose(lane, 250, 7);
    teleportPlayer(sim, ground(h.x, h.z, 0.05), 0);
    sim.session.police.units.push(...others);
    if (take === pullUp) pullUp(ctxOf(sim), patrol, sim.player()!.position);
    else joinHunt(ctxOf(sim), patrol, sim.player()!);
    return sim.session.police.units.some((u) => u.id === patrolId(beat.unit));
  };

  it.each([["heard her shot, it pulls up", pullUp], ["sees her, it goes after her", joinHunt]] as const)("%s: with two others driven, not with three", (_, take) => {
    expect(goes(take, on(103), on(105, true), on(107))).toBe(true);
    expect(goes(take, on(103), on(105), on(107))).toBe(false);
  });
});

describe("the hunt's next car for one with its crew dead (G-2007)", () => {
  const GRAFA = TRAFFIC_ROUTES[patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Emanuela Grafa")!.route]!;

  it.each([1, 3] as const)("at level %i it sets off within a second, she looking at the abandoned one", (level) => {
    const sim = load({ ...tenOClock(), seed: 3 });
    const p = lanePose(GRAFA, 240, 7);
    const spot = ground(p.x, p.z, 0.05);
    teleportPlayer(sim, spot, p.yaw);
    const units = (): PoliceUnit[] => sim.session.police.units;
    const step = (): void => (hunted(sim, spot, level), sim.step());
    const there = (): PoliceUnit | undefined => units().find((u) => u.stage === "engage" && carOf(sim, u.id));
    for (let i = 0; i < 60 * 60 && (units().length < CHASE_UNITS[level] || !there()); i++) step();
    const dead = there()!;
    expect([dead !== undefined, units().length]).toEqual([true, CHASE_UNITS[level]]);
    [dead.seats, dead.crew, dead.acts] = [["gone", "gone"], [], []];
    const at = { ...carOf(sim, dead.id)!.position };
    // She stays alive: the next car's crew walks round the one standing there (G-2323) and shot her dead in some 13 s.
    const whole = { ...sim.player()!.health! };
    const looking = (seconds: number): void => {
      for (let i = 0; i < seconds * 60; i++) {
        teleportPlayer(sim, spot, Math.atan2(at.x - spot.x, at.z - spot.z));
        sim.player()!.health = { ...whole };
        step();
      }
    };
    looking(61 / 60);
    expect(units().filter((u) => u !== dead)).toHaveLength(CHASE_UNITS[level]);
    // It stands there abandoned past its call's 10 s and its crew's wait, while she looks at it: 3 s on from when it would go back.
    for (let s = 0; s < 20 && dead.stage !== "return"; s++) looking(1);
    expect(dead.stage).toBe("return");
    looking(3);
    expect(units()).toContain(dead);
    const now = carOf(sim, dead.id)!.position;
    expect(Math.hypot(now.x - at.x, now.z - at.z)).toBeLessThan(0.5);
  });
});

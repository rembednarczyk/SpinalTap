import type { DomainEvents } from "@seki/core";
import { beforeAll, describe, expect, it } from "vitest";
import type { Entity, Simulation } from "../src";
import { TAKEDOWN_TIME } from "../src";
import { securityKey } from "../src/world/reinforcements";
import { doorSpot } from "../src/world/vehicle/door-approach";
import { byKey, called, carOf, crewOf, stage, tenOClock, unitOf, until } from "./police-crew-scene";
import { collect, input, teleportPlayer } from "./helpers";

/*
 * One of a patrol car's crew she grabs at its door (G-1892): the clip of getting in or out stops, he stays in her hands,
 * and the car waits for him as for one late: knocked out he is left behind, let go he gets in.
 */

beforeAll(() => void tenOClock());

const CROUCH = input({ crouch: true });

/** She comes up behind the one of seat `i` in his clip of `kind` (his last steps to it over) and grabs him; the takedown's events from then on. */
const grabbed = (seed: number, kind: "enter" | "exit", i: number) => {
  const sim = called(seed);
  // The clip a third of a second under way.
  let playing = 0;
  const act = () => unitOf(sim)?.acts.find((a) => a.act.kind === kind && a.right === (i === 1) && (a.act.walk?.length ?? 0) === 0);
  expect(until(sim, () => (act() ? ++playing : 0) > 20)).toBe(true);
  const key = act()!.key;
  const e = byKey(sim, key)!;
  const events = { broken: collect<DomainEvents["TakedownBroken"]>(sim, "TakedownBroken"), done: collect(sim, "TakedownDone") };
  teleportPlayer(sim, { x: e.position.x - Math.sin(e.yaw) * 0.9, y: e.position.y, z: e.position.z - Math.cos(e.yaw) * 0.9 }, e.yaw);
  const p = sim.player()!;
  Object.assign(p.posture!, { crouched: true, amount: 1, prevAmount: 1 });
  sim.step(CROUCH);
  sim.enqueue({ type: "takedown" });
  sim.step(CROUCH);
  expect(sim.session.takedown?.target).toBe(e.id);
  return { sim, e, key, ...events };
};
const inWorld = (sim: Simulation, e: Entity): boolean => [...sim.world].includes(e);
const step = (sim: Simulation, seconds: number, each?: () => void): void => {
  for (let k = 0; k < seconds * 60; k++) {
    sim.step(CROUCH);
    each?.();
  }
};

describe("one of a patrol car's crew grabbed at its door (G-1892)", () => {
  for (const seed of [9, 17])
    for (const [kind, i] of [["enter", 0], ["enter", 1], ["exit", 0]] as const)
      it(`${kind === "enter" ? "getting in" : "getting out"}, ${i === 0 ? "the driver" : "the other"} stays in her hands, out of the clip, till he is knocked out (seed ${seed})`, () => {
        const { sim, e, key, broken, done } = grabbed(seed, kind, i);
        sim.step(CROUCH);
        expect(unitOf(sim)!.acts.some((a) => a.key === key)).toBe(false);
        expect(e.carPose).toBeUndefined();
        sim.enqueue({ type: "takedown-choose", lethal: false });
        step(sim, TAKEDOWN_TIME + 1);
        expect([broken.length, done.length, inWorld(sim, e), e.unconscious]).toEqual([0, 1, true, true]);
      });

  it("knocked out getting in, he is left behind and the other drives off alone (seed 9)", () => {
    const { sim, e } = grabbed(9, "enter", 0);
    sim.enqueue({ type: "takedown-choose", lethal: false });
    // Not for the 30 s of its wait: he is no crew any more.
    expect(until(sim, () => stage(sim) !== "remount", 10)).toBe(true);
    expect(unitOf(sim)).toMatchObject({ stage: "return", seats: ["in", "gone"], crew: [] });
    expect(inWorld(sim, e)).toBe(true);
  });

  it("let go at once, he gets in by his own door and both drive off; the car waited for him (seed 9)", () => {
    const { sim, e, key } = grabbed(9, "enter", 1);
    step(sim, 0.5);
    expect(unitOf(sim)!.crew).toContain(key);
    // Out of her hands, as when she is hit, and she off his way.
    sim.session.takedown = null;
    const car = carOf(sim)!;
    teleportPlayer(sim, { x: car.position.x - Math.sin(car.yaw) * 20, y: e.position.y, z: car.position.z - Math.cos(car.yaw) * 20 }, car.yaw);
    expect(until(sim, () => unitOf(sim)!.acts.some((a) => a.key === key && a.right), 25)).toBe(true);
    expect(Math.hypot(e.position.x - doorSpot(car.car, true).x, e.position.z - doorSpot(car.car, true).z)).toBeLessThan(1);
    expect(until(sim, () => stage(sim) === "return", 25)).toBe(true);
    expect(unitOf(sim)!.seats).toEqual(["in", "in"]);
    expect(crewOf(sim).map((g) => securityKey(g.security!))).toEqual([]);
  });

  it("held past the car's wait, he is left behind, still in the world (seed 9)", () => {
    const { sim, e } = grabbed(9, "enter", 1);
    // Her hold kept from its choice's end.
    const held = { ...sim.session.takedown! };
    step(sim, 35, () => {
      if (stage(sim) === "remount") sim.session.takedown = { ...held };
    });
    expect(stage(sim)).not.toBe("remount");
    expect(inWorld(sim, e)).toBe(true);
    expect(unitOf(sim)?.seats ?? ["in", "gone"]).toEqual(["in", "gone"]);
  });
});

import { describe, expect, it } from "vitest";
import type { Entity, Simulation } from "../src";
import { poseOn } from "../src/world/police-driver";
import { HALF_L, SEDAN, type Way, driveWay, onStreet, parkedOn, sedanOn, vehicleOn, way } from "./police-way-scene";

/*
 * The lane a unit goes round a wreck in (G-1802, G-2135): never one others drive the other way, whether or not one comes,
 * and one free till it is back in its own. Before, on Prusa and Biernackiego it stood nose to nose with one coming (105 s),
 * and on Grafa it drove off past a wreck into the side of a car standing in the left lane 14–30 m on (4.5–8.4 kJ).
 */

const AT = 80;
const PAST = AT + SEDAN.l;
type Put = (sim: Simulation, s0: number) => void;
const wreck: Put = (sim, s0) => void vehicleOn(sim, s0, { at: AT }, 1);
const waiting: Put = (sim, s0) => void vehicleOn(sim, s0, { at: AT }, 0.99);

/** `each` after every step of the scene's, with the seconds so far and how far along its way A is (m). */
const stepping = (sim: Simulation, each: (t: number, along: number) => void): void => {
  const step = sim.step.bind(sim);
  let t = 0;
  sim.step = () => {
    step();
    each((t += 1 / 60), sim.session.police.units[0]!.along);
  };
};
/** One of the traffic's coming the other way at 8 m/s from `from` m on in the lane beside, from 9 s on, as A sets out round a wreck. */
const coming = (sim: Simulation, s0: number, from: number): void => {
  const path = way(s0);
  const e = vehicleOn(sim, s0, { at: from, lat: -3.5, yaw: Math.PI });
  stepping(sim, (t) => {
    const p = poseOn(path, Math.max(0, from - 8 * Math.max(0, t - 9)));
    Object.assign(e.position, { x: p.x - 3.5 * p.tz, z: p.z + 3.5 * p.tx });
    e.yaw = Math.atan2(-p.tx, -p.tz);
    e.vehicle!.v = t > 9 ? 8 : 0;
  });
};

describe("on a two-way street a unit on a call waits behind a wreck in its lane, whoever comes (G-1802)", () => {
  for (const [street, s] of [["Bolesława Prusa", 190], ["Mieczysława Biernackiego", 400]] as const) {
    const s0 = s - AT;
    const run = (put: Put): Way => onStreet(street, () => driveWay(s0, (sim) => put(sim, s0), PAST, 25));

    it(`${street}: with nobody coming, step by step as behind one waiting there`, () => {
      const behind = run(wreck);
      expect(behind.aside).toBe(0);
      expect(behind.passed).toBe(-1);
      expect(behind.stood).toBeGreaterThan(10);
      expect(behind).toEqual(run(waiting));
      expect(run((sim) => void sedanOn(sim, s0, { at: AT })).aside).toBe(0);
    });

    it(`${street}: with one coming the other way`, () => {
      const behind = run((sim) => {
        wreck(sim, s0);
        coming(sim, s0, 165);
      });
      expect(behind.aside).toBe(0);
      expect(behind.passed).toBe(-1);
      expect(behind.hits).toBe(0);
    });

    it(`${street}: behind another unit parked on its call too (G-2135)`, () => {
      const behind = run((sim) => parkedOn(sim, s0, AT));
      expect(behind.aside).toBe(0);
      expect(behind.passed).toBe(-1);
      expect(behind.hits).toBe(0);
    });
  }
});

describe("on Grafa a unit goes round only with the left lane free till it is back in its own (G-1802, G-2135)", () => {
  const S0 = 190;
  const run = (past: number | null, stands: Put, seconds = 40): Way =>
    driveWay(S0, (sim) => {
      stands(sim, S0);
      if (past !== null) vehicleOn(sim, S0, { at: AT + past, lat: -3.4 });
    }, PAST, seconds);

  it("one standing in the left lane 14 to 22 m past the wreck: it waits", () => {
    for (const past of [14, 18, 22]) {
      const waits = run(past, wreck, 20);
      expect(waits.aside, `${past} m`).toBe(0);
      expect(waits.hits, `${past} m`).toBe(0);
    }
  });

  for (const past of [26, 30])
    it(`one standing there ${past} m past it: it goes round and touches neither`, () => {
      const goes = run(past, wreck);
      expect(goes.passed).toBeGreaterThan(0);
      expect(goes.hits).toBe(0);
      expect(goes.off).toBe(0);
      expect(goes.along).toBeGreaterThan(160);
    });

  const parked: Put = (sim, s0) => parkedOn(sim, s0, AT);

  it("one standing there 18 m past another unit parked on its call: it waits too (G-2135)", () => {
    expect(run(18, parked, 25).aside).toBe(0);
  });

  it("one standing there 30 m past another unit parked on its call: it goes round too (G-2135)", () => {
    const goes = run(30, parked);
    expect(goes.passed).toBeGreaterThan(0);
    expect(goes.hits).toBe(0);
  });

  /** One that stops in the left lane `past` m past the wreck once A is `from` m along, and drives off after 8 s: the gap A left to it (m), and its drive. */
  const stopsBefore = (past: number, from: number): { gap: number; run: Way } => {
    let gap = Infinity;
    const run = driveWay(S0, (sim) => {
      wreck(sim, S0);
      let there: Entity | null = null;
      let since = 0;
      stepping(sim, (t, along) => {
        if (!there && since === 0 && along > from) [there, since] = [vehicleOn(sim, S0, { at: AT + past, lat: -3.4 }), t];
        if (!there) return;
        gap = AT + past - SEDAN.l - along - HALF_L;
        if (t - since > 8) {
          sim.world.remove(there);
          there = null;
        }
      });
    }, PAST, 50);
    return { gap, run };
  };

  // Beside the wreck, and on its way back 5 m and 9 m past it.
  for (const [past, from] of [[14, 78], [18, 85], [22, 89]] as const)
    it(`one stopping ${past} m past the wreck while it is out there: it stops 2.5 m short of it, up to a metre more turned to its lane, and goes on once that one is off`, () => {
      const { gap, run } = stopsBefore(past, from);
      expect(run.hits).toBe(0);
      expect(gap).toBeGreaterThan(2);
      expect(gap).toBeLessThan(3.5);
      expect(run.along).toBeGreaterThan(160);
      expect(run.off).toBe(0);
    });
});

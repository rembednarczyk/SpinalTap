import { EMPTY_INPUT } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Simulation, type Entity } from "../src";
import { obstacles } from "../src/systems/police-stages";
import type { SimContext } from "../src/world/context";
import { BODY_ROOM, type Obstacle, STOP_GAP, offWay, poseOn } from "../src/world/police-driver";
import { type GoingRound, goRound } from "../src/world/police-round";
import { ROUND_MAX } from "../src/world/police-one-way";
import { type LanePath, lanePath } from "../src/world/police-lanes";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { hunted } from "./police-crew-scene";
import { HALF_L, SEDAN, type Spot, driveWay, morningOnGrafa, sedanOn, vehicleOn, way } from "./police-way-scene";

/*
 * A unit on its way to a call held up by what stands on its way for good, a wreck of the traffic or a car nobody drives, goes
 * round it as it goes round another unit parked there (G-1799), on its left where that is free (G-1802). Before, it stood
 * behind it as long as she looked (all of a 150 s drive on Grafa) and drove on with no body once she looked away. One of the traffic's
 * that only waits it waits behind.
 */

const S0 = 190;
const AT = 80;
/** Past what stands at `AT`: its nose there. */
const PAST = AT + SEDAN.l;
const wreck = (spot: Partial<Spot> = {}) => (sim: Simulation): void => void vehicleOn(sim, S0, { at: AT, ...spot }, 1);

describe("a unit on a call goes round what stands on its way for good, in her sight (G-1802)", () => {
  for (const [name, put] of [
    ["a wreck of the traffic", wreck()],
    ["a car nobody drives", (sim: Simulation) => void sedanOn(sim, S0, { at: AT })],
    ["a wreck at a slant (0.2 rad)", wreck({ yaw: 0.2 })],
  ] as const)
    it(`${name}: on its left, on the carriageway, without touching it`, () => {
      const run = driveWay(S0, put, PAST, 40);
      expect(run.passed).toBeGreaterThan(0);
      expect(run.passed).toBeLessThan(23);
      expect(run.stood).toBeGreaterThan(2);
      expect(run.stood).toBeLessThan(4);
      expect(run.aside).toBeLessThan(-2.5);
      expect(run.aside).toBeGreaterThanOrEqual(-ROUND_MAX);
      expect(run.off).toBe(0);
      expect(run.hits).toBe(0);
      expect(run.along).toBeGreaterThan(160);
    });

  it("it stops 5 m short of it, room to turn out: `STOP_GAP` and as much again as for a body", () => {
    const run = driveWay(S0, wreck(), PAST, 13);
    expect(Math.abs(AT - SEDAN.l - HALF_L - run.stopAt - 5)).toBeLessThan(0.4);
  });
});

describe("where a unit on a call waits behind it instead (G-1802)", () => {
  const waits = (put: (sim: Simulation) => void, s0 = S0, past = PAST): void => {
    const run = driveWay(s0, put, past, 25);
    expect(run.passed).toBe(-1);
    expect(run.aside).toBe(0);
    // Out of the bend it stands up to 1.5 m to its right yet, not to its left.
    expect(run.lat).toBeGreaterThan(-0.3);
    expect(run.off).toBe(0);
    expect(run.stood).toBeGreaterThan(10);
    expect(run.hits).toBe(0);
  };

  it("one of the traffic's that only waits in its lane, damaged short of a wreck", () => {
    waits((sim) => void vehicleOn(sim, S0, { at: AT }, 0.99));
  });

  it("a wreck across the lane: the way round it is further aside than `ROUND_MAX`", () => waits(wreck({ yaw: Math.PI / 2 })));

  it("a wreck where the carriageway has no room on its left (Grafa's 6.9 m at 146–166 m)", () => {
    waits((sim) => void vehicleOn(sim, 100, { at: 56 }, 1), 100, 56 + SEDAN.l);
  });

  it("a wreck in a queue: with one waiting less than 30 m past it, it has no room to come back to its lane; with more it goes round", () => {
    // Between the wreck's nose and the tail of the one waiting past it.
    const queue = (gap: number) => (sim: Simulation): void => {
      wreck()(sim);
      vehicleOn(sim, S0, { at: PAST + gap + SEDAN.l });
    };
    waits(queue(8));
    waits(queue(29));
    const run = driveWay(S0, queue(31), PAST, 40);
    expect(run.passed).toBeGreaterThan(0);
    expect(run.hits).toBe(0);
    // Another wreck so near does not hold it: it goes round both.
    const two = driveWay(S0, (sim) => [AT, AT + 8].forEach((at) => vehicleOn(sim, S0, { at }, 1)), AT + 8 + SEDAN.l);
    expect(two.passed).toBeGreaterThan(0);
    expect(two.hits).toBe(0);
    // Behind it then, back over more than half of the way across.
    expect(run.lat).toBeGreaterThan(-1.6);
  });
});

describe("a wreck by a bend (G-1802)", () => {
  // Grafa turns by 1.4 rad within a few metres at 232 m, into the roundabout.
  const at = (s: number, put = vehicleOn) => driveWay(s - AT, (sim) => void put(sim, s - AT, { at: AT }, 1), PAST, 35);

  it("short of it by more than 30 m past the wreck, it goes round it and comes back slowly, on the carriageway round the bend", () => {
    for (const s of [190, 196]) {
      const run = at(s);
      expect(run.passed, `${s} m`).toBeGreaterThan(0);
      expect(run.off, `${s} m`).toBe(0);
      expect(run.hits, `${s} m`).toBe(0);
    }
  });

  it("nearer to it, or in it, it waits in its own lane: it does not stand beside it in the other, nor run wide onto the pavement", () => {
    for (const [s, put] of [[202, vehicleOn], [215, sedanOn], [221, vehicleOn], [229, vehicleOn]] as const) {
      const run = at(s, put);
      expect(run.passed, `${s} m`).toBe(-1);
      expect(run.aside, `${s} m`).toBe(0);
      expect(Math.abs(run.lat), `${s} m`).toBeLessThan(0.3);
      expect(run.off, `${s} m`).toBe(0);
    }
  });

  it("just past it, it goes round it, farther aside than on the straight, without touching it", () => {
    const run = at(245);
    expect(run.passed).toBeGreaterThan(0);
    expect(run.aside).toBeLessThan(-3);
    expect(run.aside).toBeGreaterThanOrEqual(-ROUND_MAX);
    expect(run.off).toBe(0);
    expect(run.hits).toBe(0);
  });
});

describe("what holds it and how far aside a body puts it (G-1164, G-1802)", () => {
  /** How far aside A standing on Grafa goes `seconds` after `o`, `ahead` m on in its lane, held it. */
  const asideFor = (ahead: number, o: Pick<Obstacle, "w" | "l" | "room">, box: boolean, seconds: number): number => {
    const path = way(S0);
    const [at, p] = [poseOn(path, 70), poseOn(path, 70 + ahead)];
    const car = newCar("tessen-hover", at.x, 0, at.z, Math.atan2(at.tx, at.tz));
    const st: GoingRound = { aside: 0, blocked: 0 };
    const thing: Obstacle = { x: p.x, z: p.z, vx: 0, vz: 0, ...o, pass: true, ...(box && { yaw: Math.atan2(p.tx, p.tz) }) };
    for (let i = 0; i < seconds * 60; i++) goRound(st, car, path, 70, [thing], 1 / 60);
    return st.aside;
  };

  it("a wreck holds it within 2 m of where it stops short of it, not further off", () => {
    // From its middle to the wreck's: both half lengths, `STOP_GAP`, the wreck's room and the 2 m.
    const edge = HALF_L + SEDAN.l + STOP_GAP + BODY_ROOM + 2;
    expect(asideFor(edge - 0.1, { ...SEDAN, room: BODY_ROOM }, true, 3)).toBeLessThan(0);
    expect(asideFor(edge + 0.1, { ...SEDAN, room: BODY_ROOM }, true, 3)).toBe(0);
  });

  it("round a body 2.8 m aside at most, wide as it may be", () => {
    // 1.12 + 1.2 + 0.9 m off its middle would be 3.22 m.
    expect(Math.abs(asideFor(8, { w: 1.2, l: 1.2 }, false, 6))).toBeCloseTo(2.8, 6);
  });
});

/** A car's box `s` m along `path`, `lat` m right of it, driving along it at `v` m/s. */
const boxOn = (path: LanePath, s: number, v = 0, lat = 0): Obstacle => {
  const p = poseOn(path, s);
  return { x: p.x + p.tz * lat, z: p.z - p.tx * lat, vx: p.tx * v, vz: p.tz * v, ...SEDAN, yaw: Math.atan2(p.tx, p.tz) };
};
const stoodOn = (path: LanePath, s: number): Obstacle => ({ ...boxOn(path, s), pass: true, room: BODY_ROOM });
const carOn = (path: LanePath, s: number): CarState => {
  const p = poseOn(path, s);
  return newCar("tessen-hover", p.x, 0, p.z, Math.atan2(p.tx, p.tz));
};
/** Does A standing `s` m along `path` step out to its left within 3 s, `near` standing or driving there? */
const goes = (path: LanePath, s: number, near: readonly Obstacle[]): boolean => {
  const car = carOn(path, s);
  const st: GoingRound = { aside: 0, blocked: 0 };
  for (let i = 0; i < 180; i++) goRound(st, car, path, s, near, 1 / 60);
  return st.aside < 0;
};

describe("its lane past the wreck, to come back into (G-1802)", () => {
  /** A 10 m short of a wreck 80 m up Grafa from 190 m, and one `gap` m past the wreck, bumper to bumper, driving on at `v` m/s. */
  const free = (gap: number, v: number): boolean => {
    const path = way(S0);
    return goes(path, 70, [stoodOn(path, AT), boxOn(path, AT + 2 * SEDAN.l + gap, v)]);
  };

  it("one driving up to a queue counts where it would stop, braking at 4 m/s²: nearer than 30 m past the wreck, it waits", () => {
    // From 8 m/s it stops 8 m on.
    expect(free(21, 8)).toBe(false);
    expect(free(23, 8)).toBe(true);
    expect(free(23, 0)).toBe(false);
  });

  it("a wreck round the bend: that room is read along the way from it, not straight ahead", () => {
    const path = way(200);
    // A stands at 230.5 m, the bend at 232 m, the wreck at 241 m.
    const past = (gap: number): Obstacle => boxOn(path, 41 + 2 * SEDAN.l + gap);
    expect(goes(path, 30.5, [stoodOn(path, 41)])).toBe(true);
    expect(goes(path, 30.5, [stoodOn(path, 41), past(28)])).toBe(false);
    expect(goes(path, 30.5, [stoodOn(path, 41), past(32)])).toBe(true);
  });

  /** `to` m along Grafa from 190 m, `left` m to the left of its lane, then turning left by `turn` rad, and back `back` m on. */
  const turning = (turn: number, back = 40, left = 0, to = 35): LanePath => {
    const [a, b] = [offWay(way(S0), 0, -left), offWay(way(S0), to, -left)];
    const h = Math.atan2(b.x - a.x, b.z - a.z);
    const c = [b.x + back * Math.sin(h - turn), b.z + back * Math.cos(h - turn)] as const;
    const points = [[a.x, a.z], [b.x, b.z], c, [c[0] + 40 * Math.sin(h), c[1] + 40 * Math.cos(h)]] as const;
    return lanePath(points, points.map(() => 13));
  };

  it("a way turning by 0.7 rad there does not hold it, by 0.9 rad it does, turning back 8 m on too", () => {
    for (const [turn, free] of [[0.7, true], [0.9, false]] as const) {
      const path = turning(turn);
      expect(goes(path, 5, [stoodOn(path, 15)]), `${turn} rad`).toBe(free);
    }
    const chicane = turning(0.9, 8);
    expect(goes(chicane, 5, [stoodOn(chicane, 15)])).toBe(false);
  });

  it("where the carriageway ends on its left before it is back in its lane, it waits", () => {
    // 4 m to the left of the lane 4.5 m are left: enough going round, not coming back as the way turns to the edge.
    const [straight, edge] = [turning(0, 40, 4, 20), turning(0.5, 40, 4, 20)];
    expect(goes(straight, 7, [stoodOn(straight, 17)])).toBe(true);
    expect(goes(edge, 7, [stoodOn(edge, 17)])).toBe(false);
  });

  it("a way turning left just past the wreck: further aside than on the straight, clear of its front corner", () => {
    const asideOn = (path: LanePath): number => {
      const st: GoingRound = { aside: 0, blocked: 0 };
      for (let i = 0; i < 400; i++) goRound(st, carOn(path, 22), path, 22, [stoodOn(path, 32)], 1 / 60);
      return st.aside;
    };
    expect(asideOn(turning(0))).toBeCloseTo(-2.92, 2);
    expect(asideOn(turning(0.7))).toBeLessThan(-3.1);
  });
});

describe("coming back into its lane (G-1802)", () => {
  /** The most A may drive at `s` m of Grafa, `aside` m off its lane with nothing on it. */
  const most = (s: number, aside: number, v = 0): number => {
    const s0 = s < S0 ? 100 : S0;
    const path = way(s0);
    const car = carOn(path, s - s0);
    const p = poseOn(path, s - s0);
    car.vel = { x: p.tx * v, y: 0, z: p.tz * v };
    return goRound({ aside, blocked: 0 }, car, path, s - s0, [], 1 / 60);
  };

  it("it drives off at once where the way is straight and its side on the carriageway for 30 m, else it comes back at 2 m/s first", () => {
    expect(most(195, -2.9)).toBe(Infinity);
    // The bend at 232 m, 27 m on; in its lane again it drives as ever.
    expect(most(205, -2.9)).toBe(2);
    expect(most(205, 0)).toBe(Infinity);
    // Grafa's 3.5 m left of the lane from 146 m on.
    expect(most(140, -2.9)).toBe(2);
    expect(most(140, -1)).toBe(Infinity);
    expect(most(105, -2.9)).toBe(Infinity);
    // The other way, round a body: 3.6 m right of it.
    expect(most(140, 2.9)).toBe(2);
    expect(most(140, 1)).toBe(Infinity);
  });

  it("driving, it slows down for the bend by what it takes to brake sooner: 42 m from it at 11 m/s, not at 9 m/s", () => {
    // Braking at 4 m/s² from 9 m/s takes 10.1 m, from 11 m/s 15.1 m.
    expect(most(190, -1, 9)).toBe(Infinity);
    expect(most(190, -1, 11)).toBe(2);
  });
});

describe("straightening out as it comes back slowly (G-1802)", () => {
  it("back on its way past the wreck, it drives off only straight in it: turned by less than 0.1 rad", () => {
    const path = way(S0);
    /** The most A may drive in its lane 15 m past a wreck, turned `yaw` to its right and `lat` m right of it; `behind`: how far past the wreck. */
    const most = (yaw: number, lat = 0, behind = 15): number => {
      const p = offWay(path, AT + behind, lat);
      const car = newCar("tessen-hover", p.x, 0, p.z, Math.atan2(p.tx, p.tz) + yaw);
      return goRound({ aside: 0, blocked: 0 }, car, path, AT + behind, [stoodOn(path, AT)], 1 / 60);
    };
    expect(most(0.08, 0.05)).toBe(Infinity);
    expect(most(0.12, 0.05)).toBe(2);
    expect(most(0, -0.1)).toBe(2);
    // 2.2 m to the wreck's nose, 2.3 m to its own tail, 14.7 m back from 3.5 m aside and 6 m to straighten out: 25.2 m.
    expect(most(0.12, 0.05, 24.5)).toBe(2);
    expect(most(0.12, 0.05, 26)).toBe(Infinity);
  });

  it("back from 2.9 m aside in 6.5 s: at 0.6 m/s, over the last 0.7 m down to a tenth of it", () => {
    const path = way(S0);
    const st: GoingRound = { aside: -2.9, blocked: 0 };
    let t = 0;
    for (; st.aside !== 0 && t < 20; t += 1 / 60) goRound(st, carOn(path, 15), path, 15, [], 1 / 60);
    expect(t).toBeGreaterThan(6.1);
    expect(t).toBeLessThan(6.8);
  });

  it("it drives off along its lane before the bend, not across it to the right", () => {
    const path = way(196 - AT);
    let right = 0;
    driveWay(196 - AT, (sim) => {
      vehicleOn(sim, 196 - AT, { at: AT }, 1);
      sim.bus.on("VehicleHit", () => void (right = Infinity));
      const step = sim.step.bind(sim);
      sim.step = () => {
        step();
        const a = sim.session.police.units[0]!;
        const c = sim.world.with("car").entities.find((e) => e.id === a.id);
        if (!c || a.along < PAST || a.along > 228 - 196 + AT) return;
        const on = poseOn(path, a.along);
        right = Math.max(right, (c.position.x - on.x) * on.tz - (c.position.z - on.z) * on.tx);
      };
    }, PAST);
    // Turned to it yet it went 1.2 m past it, into one waiting there; with nothing on its way it is 0.1 m to its right there.
    expect(right).toBeLessThan(0.6);
  });
});

describe("one coming the other way round a bend (G-1802)", () => {
  /** Does A standing 70 m up Grafa from 165 m go round a wreck 10 m ahead, one `ahead` m on in the lane beside coming at 10 m/s? */
  const goesWith = (ahead: number | null): boolean => {
    const path = way(165);
    return goes(path, 70, [stoodOn(path, 80), ...(ahead === null ? [] : [boxOn(path, 70 + ahead, -10, -3.5)])]);
  };

  it("off the line straight ahead of it, but on its way round: it waits", () => {
    expect(goesWith(null)).toBe(true);
    for (const ahead of [30, 45, 60, 75]) expect(goesWith(ahead), `${ahead} m`).toBe(false);
  });
});

/** What a unit reads of `e`, put on Grafa. */
const read = (put: (sim: Simulation) => Entity): Obstacle => {
  const sim = morningOnGrafa();
  const e = put(sim);
  return obstacles(sim["context"](EMPTY_INPUT) as SimContext, 0).find((o) => Math.hypot(o.x - e.position.x, o.z - e.position.z) < 0.1)!;
};

describe("what a unit reads as standing on its way for good (G-1802)", () => {
  const rolling = (v: number) => (sim: Simulation): Entity => {
    const e = sedanOn(sim, S0, { at: AT });
    e.car!.vel = { x: v, y: 0, z: 0 };
    return e;
  };

  it("a car nobody drives while it stands (under 0.5 m/s), not one rolling on", () => {
    expect(read(rolling(0.45)).pass).toBe(true);
    expect(read(rolling(0.55)).pass).toBeFalsy();
  });

  it("not one with her at its wheel", () => {
    const hers = read((sim) => {
      const e = sedanOn(sim, S0, { at: AT });
      sim.session.driving = e.id;
      return e;
    });
    expect(hers.pass).toBeFalsy();
    expect(hers.room ?? 0).toBe(0);
  });

  it("hunting her, not the car she left: they stop before it as they did", () => {
    const left = read((sim) => {
      hunted(sim, sim.player()!.position, 3);
      return sedanOn(sim, S0, { at: AT });
    });
    expect(left.pass).toBeFalsy();
    expect(left.room ?? 0).toBe(0);
  });
});

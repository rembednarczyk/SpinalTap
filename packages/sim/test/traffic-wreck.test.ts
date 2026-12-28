import { hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES, TRAFFIC_ROWS } from "../src/content/traffic";
import { onRoad } from "../src/content/lublin/roads";
import { SIM_DT } from "../src/step-rate";
import { roundWreck, wreckAllowed, wreckBefore, wreckInWay } from "../src/systems/traffic-wrecks";
import { halfSize, lanePose } from "../src/world/traffic";
import { teleportPlayer } from "./helpers";

/*
 * The traffic behind a wreck on its lane (ADR-0130 stage 4, the user's decision 2: "it stands, they go round it, it
 * goes"). The vehicle behind it stops, sounds its horn and, held past `PASS_AFTER` (2.5 s), goes round it where the
 * carriageway has room: on Aleja Solidarności into the lane beside going its way. On Probostwo's narrow stretch there is
 * none: it waits behind it, sounding its horn. No vehicle drives or appears into the wreck, and out of her sight it goes.
 */
type V = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

const vehicles = (sim: Simulation): V[] => [...sim.world].filter((e): e is V => e.vehicle !== undefined);
const median = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

/** Do two vehicles' footprints overlap by more than 5 cm (separating axes)? */
const overlap = (a: V, b: V): boolean => {
  const corners = (v: V) => {
    const [fx, fz] = [Math.sin(v.yaw), Math.cos(v.yaw)];
    const { l, w } = v.vehicle.half;
    return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([p, q]) => [v.position.x + fx * l * p! + fz * w * q!, v.position.z + fz * l * p! - fx * w * q!] as const);
  };
  const [A, B] = [corners(a), corners(b)];
  for (const P of [A, B])
    for (let i = 0; i < 4; i++) {
      const [[x1, z1], [x2, z2]] = [P[i]!, P[(i + 1) % 4]!];
      const pa = A.map(([x, z]) => x * (z2 - z1) + z * (x1 - x2));
      const pb = B.map(([x, z]) => x * (z2 - z1) + z * (x1 - x2));
      const len = Math.hypot(z2 - z1, x1 - x2);
      if (Math.max(...pa) < Math.min(...pb) + 0.05 * len || Math.max(...pb) < Math.min(...pa) + 0.05 * len) return false;
    }
  return true;
};

const AL_SOLIDARNOSCI = "Aleja Solidarności#podzamcze-0-1.3:0";
const PROBOSTWO = "Probostwo#czechowka-1-2.2:f";

/**
 * The morning traffic of `seed` (8:00, high), the player `side` m to the right of lane `prefix` 18 m past arc length
 * `s0`, looking back at it: the first vehicle of the lane at `s0` is wrecked there. Then, for up to `seconds` or
 * `after` s past the stop of the vehicle that comes up behind it, each step: the follower's stop, its first step
 * aside, its pass (its tail past the wreck's nose), its furthest aside, its horns, and any vehicle in the wreck.
 * Played on by `to`, to the step the follower is first seen behind the wreck (`"seen"`) or to the end, so two tests can
 * share one run (G-1981: a seed of the narrow street whole took up to 79% of the limit on slow CI runners).
 */
const wreckRun = (seed: number, prefix: string, s0: number, side: number, seconds: number, after: number) => {
  const route = TRAFFIC_ROWS.findIndex((r) => r.id.startsWith(prefix));
  expect(route, prefix).toBeGreaterThanOrEqual(0);
  const lane = TRAFFIC_ROUTES[route]!;
  const sim = Simulation.create({ seed, crowd: "off", traffic: "high" });
  const now = Math.floor((sim.clock.seconds % 86400) / 60);
  sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
  sim.step();
  const [at, w0] = [lanePose(lane, s0 + 18, side), lanePose(lane, s0)];
  teleportPlayer(sim, ground(at.x, at.z), Math.atan2(w0.x - at.x, w0.z - at.z));
  let wreck: V | undefined;
  for (let i = 0; i < 40 / SIM_DT && !wreck; i++) {
    sim.step();
    wreck = vehicles(sim).find((v) => v.vehicle.route === route && v.vehicle.s >= s0 && v.vehicle.s < s0 + 3);
  }
  expect(wreck, "a vehicle of the lane at s0").toBeDefined();
  const w = wreck!;
  w.vehicle.damage = 1;
  let step = 0;
  const horns: { id: number; step: number }[] = [];
  sim.bus.on("VehicleHorned", (h) => horns.push({ id: h.vehicleId, step }));
  const out = { sim, wreck: w, follower: null as V | null, stop: -1, aside: -1, pass: -1, most: 0, into: 0, horns: [] as number[] };
  const to = (until: "seen" | "end") => {
    while (step < seconds / SIM_DT && (out.stop < 0 || step < out.stop + after / SIM_DT) && (until === "end" || !out.follower)) {
      one();
      step++;
    }
    out.horns = horns.filter((h) => h.id === out.follower?.id).map((h) => h.step);
    return out;
  };
  const one = (): void => {
    sim.step();
    expect(sim.world.has(w), "the wreck in her sight stands").toBe(true);
    const all = vehicles(sim);
    out.into += all.filter((v) => v !== w && overlap(v, w)).length;
    out.follower ??= all.filter((v) => v !== w && v.vehicle.route === route && v.vehicle.s < w.vehicle.s && v.vehicle.s > w.vehicle.s - 40).sort((a, b) => b.vehicle.s - a.vehicle.s)[0] ?? null;
    const f = out.follower?.vehicle;
    if (!f) return;
    if (out.stop < 0 && f.v < 0.05) out.stop = step;
    if (out.aside < 0 && Math.abs(f.aside) > 0.05) out.aside = step;
    if (out.pass < 0 && f.s > w.vehicle.s + w.vehicle.half.l + f.half.l) out.pass = step;
    out.most = Math.max(out.most, Math.abs(f.aside));
  };
  return to;
};
const behindWreck = (...scene: Parameters<typeof wreckRun>) => wreckRun(...scene)("end");

const SEEDS = [1, 2, 3] as const;

describe("the traffic behind a wreck (ADR-0130 stage 4)", () => {
  // Each seed its own test (a third of the time each under the coverage's 20 s), the median over the three once all are
  // in, as on the narrow street below (`twoLanes`, run once a seed: on its own the median test runs the three itself).
  const twoLaneRuns = new Map<number, ReturnType<typeof behindWreck>>();
  const twoLanes = (seed: number) => twoLaneRuns.get(seed) ?? twoLaneRuns.set(seed, behindWreck(seed, AL_SOLIDARNOSCI, 400, 6, 25, 9)).get(seed)!;

  it.each(SEEDS)("on a street of two lanes going its way (seed %i): stops, sounds the horn, and goes round it in the lane beside", (seed) => {
    const r = twoLanes(seed);
    expect(r.follower, "a vehicle came up behind the wreck").not.toBeNull();
    expect(r.into, "none drove or appeared into the wreck").toBe(0);
    expect(r.stop).toBeGreaterThanOrEqual(0);
    // Its horn once held past `HORN_AFTER` (1 s), before it steps aside.
    expect(r.horns.length).toBeGreaterThanOrEqual(1);
    expect(r.horns[0]!).toBeLessThan(r.aside);
    // Round it to its left into the lane beside: its body and the wreck's (each some 1.8 m) and the 1 m between (`PASS_ROOM`,
    // art. 24 ust. 2 PoRD by analogy, ADR-0133 P2b; at 0.5 m it went 2.33–2.37 m aside).
    expect(r.pass, "past the wreck").toBeGreaterThan(r.aside);
    expect(r.most).toBeGreaterThan(2.5);
    expect(r.most).toBeLessThan(3.3);
  });

  it("on a street of two lanes, median of three seeds: past PASS_AFTER it steps aside, and is past the wreck soon after", () => {
    const runs = SEEDS.map(twoLanes);
    // Median of three seeds: steps aside after `PASS_AFTER` (2.5 s held, the hold from just before it stood), not later
    // than a gap in the lane beside takes; past the wreck within a dozen seconds of the stop.
    const aside = median(runs.map((r) => (r.aside - r.stop) * SIM_DT));
    expect(aside).toBeGreaterThan(2);
    expect(aside).toBeLessThan(6);
    const past = median(runs.map((r) => (r.pass - r.stop) * SIM_DT));
    expect(past).toBeGreaterThan(aside);
    expect(past).toBeLessThan(12);
  });

  // Each seed two tests over one run (to the vehicle that comes up, then on to the end), the median over the three once all
  // are in (`narrow`, run once a seed: a test on its own plays what it needs itself).
  const narrowRuns = new Map<number, ReturnType<typeof wreckRun>>();
  const narrow = (seed: number, until: "seen" | "end" = "end") =>
    (narrowRuns.get(seed) ?? narrowRuns.set(seed, wreckRun(seed, PROBOSTWO, 250, 4, 40, 9)).get(seed)!)(until);

  it.each(SEEDS)("on a narrow street of one lane (seed %i): a vehicle comes up behind the wreck, none drove or appeared into it", (seed) => {
    const r = narrow(seed, "seen");
    expect(r.follower, "a vehicle came up behind the wreck").not.toBeNull();
    expect(r.into, "none drove or appeared into the wreck").toBe(0);
  });

  it.each(SEEDS)("on a narrow street of one lane (seed %i): waits behind it in its lane, sounding the horn", (seed) => {
    const lane = TRAFFIC_ROUTES[TRAFFIC_ROWS.findIndex((r) => r.id.startsWith(PROBOSTWO))]!;
    // No room on the carriageway to go round a car on either side (its outer side 3.45 m off the lane's line).
    for (let s = 240; s <= 265; s += 5)
      for (const a of [-3.45, 3.45]) expect(onRoad(lanePose(lane, s, a).x, lanePose(lane, s, a).z), `${s} ${a}`).toBe(false);
    const r = narrow(seed);
    expect(r.follower, "a vehicle came up behind the wreck").not.toBeNull();
    expect(r.into, "none drove or appeared into the wreck").toBe(0);
    expect(r.stop).toBeGreaterThanOrEqual(0);
    expect(r.aside, "never steps aside").toBe(-1);
    expect(r.pass, "never past it").toBe(-1);
    expect(r.most).toBeLessThan(0.05);
    // The first horn once held `HORN_AFTER` (1 s, the hold from just before it stood).
    expect(r.horns[0]! - r.stop).toBeGreaterThan(0.5 / SIM_DT);
    expect(r.horns[0]! - r.stop).toBeLessThan(1.5 / SIM_DT);
  });

  it("on a narrow street, median of three seeds: a horn every HORN_EVERY (3.5 s) while it waits", () => {
    // In the 9 s after the stop: at some 1, 4.5 and 8 s.
    const horns = median(SEEDS.map((seed) => narrow(seed).horns.length));
    expect(horns).toBeGreaterThanOrEqual(2);
    expect(horns).toBeLessThanOrEqual(4);
  });

  it("out of her sight the wreck goes, its place on the timetable comes back whole, and the lane drives on", () => {
    const { sim, wreck, follower } = narrow(SEEDS[0]);
    // She turns away: the wreck goes at the traffic's next look (every 10 steps), and the one behind drives on.
    sim.player()!.yaw += Math.PI;
    for (let i = 0; i < 20; i++) sim.step();
    expect(sim.world.has(wreck)).toBe(false);
    for (let i = 0; i < 3 / SIM_DT; i++) sim.step();
    expect(follower!.vehicle.v).toBeGreaterThan(1);
    const back = vehicles(sim).find((v) => v.id === wreck.id);
    expect(back?.vehicle.damage ?? 0).toBe(0);
  });

  it("lets no vehicle appear in a wreck nor short of its stopping distance behind it, nor holds one beside it", () => {
    const route = TRAFFIC_ROWS.findIndex((r) => r.id.startsWith(AL_SOLIDARNOSCI));
    const lane = TRAFFIC_ROUTES[route]!;
    const half = halfSize("sedan");
    const at = (s: number, aside = 0, v = 0, damage = 0): V => {
      const p = lanePose(lane, s, aside);
      return { id: Math.round(s * 10), position: { x: p.x, y: 0, z: p.z }, yaw: p.yaw, vehicle: { route, index: 0, guest: false, half, s, v, aside, blocked: 0, horn: 0, panic: null, patrol: null, damage } } as unknown as V;
    };
    const live = new Map([[1, at(300, 0, 0, 1)]]);
    const rules = { brake: 6, follow: 2.2, margin: 0.35, room: 0.5 };
    // At 13.9 m/s it stops in 16.1 m (v²/2a), its half length 2.25 and the gap 2.2 on: in reach of the wreck's tail
    // (2.25 m behind its middle) up to 22.75 m behind it.
    const v = 13.9;
    const reach = half.l + 2.2 + (v * v) / 12 + half.l;
    const pose = (s: number) => lanePose(lane, s);
    expect(wreckBefore(live, at(300 - reach + 0.5, 0, v), pose(300 - reach + 0.5), rules)).toBe(true);
    expect(wreckBefore(live, at(300 - reach - 0.5, 0, v), pose(300 - reach - 0.5), rules)).toBe(false);
    // In it, and just past it ahead (their bodies touching).
    expect(wreckBefore(live, at(300, 0, v), pose(300), rules)).toBe(true);
    expect(wreckBefore(live, at(300 + 2 * half.l + 0.2, 0, 0), pose(300 + 2 * half.l + 0.2), rules)).toBe(true);
    expect(wreckBefore(live, at(300 + 2 * half.l + 0.5, 0, 0), pose(300 + 2 * half.l + 0.5), rules)).toBe(false);
    // Not a whole one there, and not in the lane beside (3.2 m to its left).
    expect(wreckBefore(new Map([[1, at(300)]]), at(290, 0, v), pose(290), rules)).toBe(false);
    const beside = lanePose(lane, 290, -3.2);
    expect(wreckBefore(live, at(290, -3.2, v), beside, rules)).toBe(false);
    // Across its way: within both halves and the margin (2.17 m) of the wreck's line it would stand in its way, past them not.
    const side = 2 * half.w + 0.35;
    expect(wreckBefore(live, at(290, -(side - 0.1), v), lanePose(lane, 290, -(side - 0.1)), rules)).toBe(true);
    expect(wreckBefore(live, at(290, -(side + 0.1), v), lanePose(lane, 290, -(side + 0.1)), rules)).toBe(false);
  });

  it("goes round only where the way round is free: none coming up behind it in the lane beside, none oncoming for 6 s", () => {
    const route = TRAFFIC_ROWS.findIndex((r) => r.id.startsWith(AL_SOLIDARNOSCI));
    const pose = lanePose(TRAFFIC_ROUTES[route]!, 400);
    const half = halfSize("sedan");
    // A sedan `fwd` ahead of the pose and `lat` to its right, going its way (or oncoming) at `v`.
    const car = (id: number, fwd: number, lat: number, v = 0, damage = 0, yaw = pose.yaw): V =>
      ({ id, position: { x: pose.x + pose.tx * fwd + pose.tz * lat, y: 0, z: pose.z + pose.tz * fwd - pose.tx * lat }, yaw, vehicle: { route, index: 0, guest: false, half, s: 400 + fwd, v, aside: 0, blocked: 3, horn: 0, panic: null, patrol: null, damage } }) as unknown as V;
    const self = car(1, 0, 0);
    // The wreck 2.2 m (the gap it stops at) ahead of its nose.
    const wreck = car(2, 2 * half.l + 2.2, 0, 0, 1);
    const rules = { brake: 6, follow: 2.2, margin: 0.35, room: 0.5 };
    // Turned off its way past `SAME_WAY` (the cosine 0.7), it is no wreck in its way to go round: read as any other vehicle.
    const turned = (cos: number) =>
      wreckInWay(self, car(5, 2 * half.l + 2.2, 0, 0, 1, pose.yaw + Math.acos(cos)), pose, 20, rules);
    expect(turned(0.75)).toBe(true);
    expect(turned(0.65)).toBe(false);
    expect(turned(-1)).toBe(false);
    // Its right kept by one standing beside it there (Aleja Solidarności has room on its right as well).
    const right = car(4, 0, 3.2);
    const round = (...others: V[]): number => {
      const live = new Map([self, wreck, ...others].map((v) => [v.id, v]));
      // Read from where it drives, `aside` off its lane's line (as `lanePose`).
      const a = self.vehicle.aside;
      const at = { ...pose, x: pose.x + pose.tz * a, z: pose.z - pose.tx * a };
      expect(wreckInWay(self, wreck, at, 20, rules)).toBe(true);
      // Held where it stands (under the 0.5 m/s that holds it up, `blocked`).
      expect(wreckAllowed(self, wreck, at, rules)).toBeLessThan(0.01);
      return roundWreck(self, wreck, at, live, rules);
    };
    // Free: to its left by both bodies' halves and 0.5 m, the left first though its right is free too.
    const left = -(2 * half.w + 0.5);
    expect(round()).toBeCloseTo(left, 9);
    // One in the lane beside (3.2 m to its left) at 10 m/s stops in 8.3 m: within it, its two halves and the gap it waits.
    const behind = 2 * half.l + 2.2 + 100 / 12;
    expect(round(right, car(3, -behind + 0.5, -3.2, 10))).toBe(0);
    expect(round(right, car(3, -behind - 0.5, -3.2, 10))).toBeCloseTo(left, 9);
    // One there beside it, or standing past the wreck in the way round.
    expect(round(right, car(3, 0, -3.2))).toBe(0);
    expect(round(right, car(3, 12, -3.2))).toBe(0);
    // Oncoming on the way round at 10 m/s: 6 s of its drive past the way round's end (the wreck's tail, its length and the gap).
    const end = 2 * half.l + 2.2 + half.l + half.l + 2.2 + half.l + 60;
    expect(round(right, car(3, end - 0.5, left, 10, 0, pose.yaw + Math.PI))).toBe(0);
    expect(round(right, car(3, end + 0.5, left, 10, 0, pose.yaw + Math.PI))).toBeCloseTo(left, 9);
    // Its left taken, round on its right where that is free.
    expect(round(car(3, 0, -3.2))).toBeCloseTo(-left, 9);
    // Already stepping to its left, it goes on round there without asking.
    self.vehicle.aside = -0.5;
    expect(round(right, car(3, 0, -3.2))).toBeCloseTo(left, 9);
  });

  it("lets no vehicle appear short of its stopping distance behind a wreck in her sight when the street fills at once (a teleport)", () => {
    const route = TRAFFIC_ROWS.findIndex((r) => r.id.startsWith(AL_SOLIDARNOSCI));
    const lane = TRAFFIC_ROUTES[route]!;
    const sim = Simulation.create({ seed: 1, crowd: "off", traffic: "high" });
    const now = Math.floor((sim.clock.seconds % 86400) / 60);
    sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
    sim.step();
    // Two places 6 m off its right side, 25 m either side of the wreck, both looking at it: 50 m apart, over the 40 m
    // past which the street fills at once, in her sight too.
    const w0 = lanePose(lane, 400);
    const spots = [lanePose(lane, 425, 6), lanePose(lane, 375, 6)].map((p) => ({ at: ground(p.x, p.z), yaw: Math.atan2(w0.x - p.x, w0.z - p.z) }));
    teleportPlayer(sim, spots[0]!.at, spots[0]!.yaw);
    let wreck: V | undefined;
    for (let i = 0; i < 40 / SIM_DT && !wreck; i++) {
      sim.step();
      wreck = vehicles(sim).find((v) => v.vehicle.route === route && v.vehicle.s >= 400 && v.vehicle.s < 403);
    }
    const w = wreck!;
    w.vehicle.damage = 1;
    sim.step();
    // Every half second (7 m of a car's timetable at its 14 m/s), the street emptied but for the wreck and filled again at
    // once: the timetable's places sweep past the wreck, and every vehicle that comes there comes in the fill.
    let came = 0;
    let short = 0;
    for (let k = 1; k <= 24; k++) {
      for (const v of vehicles(sim)) if (v !== w) sim.world.remove(v);
      teleportPlayer(sim, spots[k % 2]!.at, spots[k % 2]!.yaw);
      sim.step();
      expect(sim.world.has(w), "the wreck in her sight stands").toBe(true);
      const pose = { x: w.position.x, z: w.position.z, tx: Math.sin(w.yaw), tz: Math.cos(w.yaw) };
      for (const v of vehicles(sim)) {
        if (v === w || v.vehicle.route !== route) continue;
        came++;
        // Behind the wreck on its lane: its nose short of the wreck's tail by less than the gap and its stopping distance.
        const back = -((v.position.x - pose.x) * pose.tx + (v.position.z - pose.z) * pose.tz);
        const lat = (v.position.x - pose.x) * pose.tz - (v.position.z - pose.z) * pose.tx;
        const reach = 2.2 + (v.vehicle.v * v.vehicle.v) / 12 + v.vehicle.half.l + w.vehicle.half.l;
        if (Math.abs(lat) < 1 && back > 0 && back < reach) short++;
      }
      for (let i = 0; i < 29; i++) sim.step();
    }
    expect(came, "vehicles of its lane came in the fills").toBeGreaterThan(24);
    expect(short).toBe(0);
  });
});

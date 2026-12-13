import { type SaveSnapshot, type Vec3, hm } from "@seki/core";
import { beforeAll, describe, expect, it } from "vitest";
import { type Entity, Simulation, ground } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { patrolAt, patrolBeats } from "../src/world/police-patrol";
import { type PoliceStage, callPolice } from "../src/world/police-unit";
import { CREW_WAIT } from "../src/world/police-crew";
import { doorSpot } from "../src/world/vehicle/door-approach";
import { securityKey } from "../src/world/reinforcements";
import { lanePose } from "../src/world/traffic";
import { teleportPlayer } from "./helpers";

/*
 * The crew of Tessen's patrol car on a call (ADR-0116 §4, stage 5b): two `tessen_guard` get out by
 * their doors at `dismount`, walk to the call's place on foot and stand by it while the unit secures
 * it, the heat's reinforcements all the while (ADR-0029), keeping an eye on her with no heat on her;
 * at `remount` they walk back and get in, and the car drives off with them.
 */

const GRAFA = patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Emanuela Grafa")!;
const ROUTE = TRAFFIC_ROUTES[GRAFA.route]!;

let morning: SaveSnapshot | null = null;
const tenOClock = (): SaveSnapshot => {
  if (morning) return morning;
  const base = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  base.enqueue({ type: "wait", minutes: (hm(10) - Math.floor((base.clock.seconds % 86400) / 60) + 1440) % 1440 });
  base.step();
  return (morning = base.snapshot(null, "test", ""));
};

/** Seed `seed`'s game the first minute Grafa's patrol is far enough along its beat; a call 60 m on of it, 5 m off its lane; she 20 m past the call, her back to it. */
const called = (seed: number): { sim: Simulation; call: Vec3 } => {
  const sim = Simulation.fromSnapshot({ ...tenOClock(), seed }, undefined, "off", "off");
  const s = (k: number) => patrolAt(seed, GRAFA.unit, { seconds: sim.clock.seconds + k * 60 }).s;
  const k = Array.from({ length: 60 }, (_, i) => i).find((i) => s(i) > 60 && s(i) < ROUTE.length - 240)!;
  if (k > 0) sim.enqueue({ type: "wait", minutes: k });
  sim.step();
  const at = patrolAt(seed, GRAFA.unit, sim.clock).s;
  const her = lanePose(ROUTE, at + 80, 7);
  teleportPlayer(sim, ground(her.x, her.z, 0.05), her.yaw);
  sim.step();
  const p = lanePose(ROUTE, at + 60, 5);
  const call = ground(p.x, p.z, 0);
  callPolice(sim.session.police, call, 8);
  return { sim, call };
};

const flat = (a: Vec3, b: Vec3): number => Math.hypot(a.x - b.x, a.z - b.z);
const stage = (sim: Simulation): PoliceStage | undefined => sim.session.police.units[0]?.stage;
const carOf = (sim: Simulation): Entity | undefined => [...sim.world].find((e) => e.police !== undefined && e.car !== undefined);
const crewOf = (sim: Simulation): Entity[] => {
  const keys = sim.session.police.units[0]?.crew ?? [];
  return [...sim.world.with("security")].filter((e) => keys.includes(securityKey(e.security)));
};
/** Where the clip of getting in starts at a door of the car (stage 5b2): the driver's (left) or the other's (right). */
const doorAt = (car: Entity, right: boolean): Vec3 => ({ ...doorSpot(car.car!, right), y: 0 });
const median = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

type Run = { gotIn: number; remount: number; out: number; fromCar: number; types: string[]; toPlace: number; stood: number; alerted: number; hurt: number; sent: number; stages: PoliceStage[]; left: number };

/** A call answered to its way back: the crew out at `dismount`, by the place after 7 s of walking, back in when it drives off. */
const answer = (seed: number): Run => {
  const { sim, call } = called(seed);
  const hp = sim.player()!.health!.current;
  const run: Run = { gotIn: 0, remount: 0, out: 0, fromCar: Infinity, types: [], toPlace: Infinity, stood: 0, alerted: 0, hurt: 0, sent: 0, stages: [], left: 0 };
  let engaged = 0;
  // To its way back: the crew all in by then.
  for (let i = 0; i < 80 * 60 && stage(sim) !== "return"; i++) {
    const before = crewOf(sim).map((e) => ({ id: e.id, at: { ...e.position } }));
    sim.step();
    // Who got in this step, how far from the nearer door.
    const car = carOf(sim);
    for (const b of before) if (car && !sim.world.with("security").entities.some((e) => e.id === b.id)) run.gotIn = Math.max(run.gotIn, Math.min(...[false, true].map((right) => flat(b.at, doorAt(car, right)))));
    const now = stage(sim);
    if (now && run.stages[run.stages.length - 1] !== now) {
      run.stages.push(now);
      if (now === "dismount") {
        const crew = crewOf(sim);
        run.out = crew.length;
        run.types = crew.map((e) => e.enemy?.type ?? "none");
        run.fromCar = Math.max(...crew.map((e) => flat(e.position, carOf(sim)!.position)));
      }
    }
    // 7 s of walking, as in 5b (2 s of `dismount` and 5 s into `engage`): the clip of getting out (2.29 s) comes first since 5b2.
    if (now === "engage" && ++engaged === Math.round(7.3 * 60)) {
      const crew = crewOf(sim);
      run.stood = crew.length;
      run.toPlace = Math.max(...crew.map((e) => flat(e.position, call)));
      run.sent = sim.session.watch.sent;
    }
    run.alerted += crewOf(sim).filter((e) => e.ai?.alerted).length;
    if (now === "remount") run.remount += 1 / 60;
  }
  run.hurt = hp - sim.player()!.health!.current;
  run.left = sim.world.with("security").entities.length;
  return run;
};

// A new game costs a second or two, a load a fraction: made once, before the tests' clocks start.
beforeAll(() => void tenOClock());

describe("the crew of Tessen's patrol car on a call (ADR-0116 stage 5b)", () => {
  it("two guards get out by their doors, stand by the place while it is secured, keep an eye on her, and get back in (median of seeds 9, 17, 404)", () => {
    const runs = [9, 17, 404].map(answer);
    for (const r of runs) {
      expect(r.stages).toEqual(["respond", "arrive", "dismount", "engage", "remount", "return"]);
      expect(r.out).toBe(2);
      expect(r.types).toEqual(["tessen_guard", "tessen_guard"]);
      // Out of the car at its doors; with no heat on her, the heat's own do not send them home while she is 20 m off, her back to them.
      expect(r.stood).toBe(2);
      // Two of the heat's reinforcements sent, they are what it counts (`HEAT_REINFORCEMENTS`).
      expect(r.sent).toBe(2);
      // They keep an eye on her: none alerted, she unhurt. All back in the car when it leaves.
      expect(r.alerted).toBe(0);
      expect(r.hurt).toBe(0);
      expect(r.left).toBe(0);
    }
    // At their doors: the side 1.12 m off the centre, the door 0.5 m past it.
    expect(median(runs.map((r) => r.fromCar))).toBeLessThan(1.8);
    expect(median(runs.map((r) => r.toPlace))).toBeLessThan(1.5);
    // Each got in at a door, where the clip of getting in starts (stage 5b2, within 1 cm: the hovering car drifts a little meanwhile; in 5b within 0.6 m of a door 0.5 m past the side).
    expect(Math.max(...runs.map((r) => r.gotIn))).toBeLessThan(0.01);
    // Back in within a few seconds of walking (the two seconds of getting in, then the walk from the place), not left behind (`CREW_WAIT`).
    expect(Math.max(...runs.map((r) => r.remount))).toBeLessThan(10);
  });

  it("one not back in its wait is left behind, the heat's, and the car drives off (seed 9)", () => {
    const { sim } = called(9);
    for (let i = 0; i < 60 * 60 && stage(sim) !== "remount"; i++) sim.step();
    // One of them far off (as one gone after somebody): 200 m from its door.
    const [far, near] = crewOf(sim);
    far!.position = { ...far!.position, x: far!.position.x + 200 };
    far!.prevPosition = { ...far!.position };
    let waited = 0;
    // Bounded by the literal wait, not by `CREW_WAIT`: a wait made endless fails here, it does not hang.
    for (; waited < (30 + 5) * 60 && stage(sim) === "remount"; waited++) sim.step();
    expect(stage(sim)).toBe("return");
    // Its two seconds of getting in, then its wait.
    expect(waited / 60).toBeGreaterThan(CREW_WAIT + 1.9);
    expect(waited / 60).toBeLessThan(CREW_WAIT + 2.1);
    expect(sim.session.police.units[0]!.crew).toEqual([]);
    expect(sim.world.with("security").entities.some((e) => e.id === near!.id)).toBe(false);
    // Left behind with no heat, out of her sight and far from her, it goes home as the heat's own do.
    sim.step();
    expect(sim.world.with("security").entities).toHaveLength(0);
  });

  it("with no heat on her they only watch her, 4 m before one of them (seed 9)", () => {
    const { sim } = called(9);
    let engaged = 0;
    // A second into securing the place (of eight: they are out six more).
    for (let i = 0; i < 60 * 60 && engaged < 60; i++) {
      sim.step();
      if (stage(sim) === "engage") engaged++;
    }
    const [guard] = crewOf(sim);
    const hp = sim.player()!.health!.current;
    // In its eyes (18 m, its cone round where it faces), her back to it.
    const ahead = { x: guard!.position.x + Math.sin(guard!.yaw) * 4, y: guard!.position.y, z: guard!.position.z + Math.cos(guard!.yaw) * 4 };
    teleportPlayer(sim, ahead, guard!.yaw);
    let alerted = 0;
    for (let i = 0; i < 4 * 60; i++) {
      sim.step();
      alerted += crewOf(sim).filter((e) => e.ai?.alerted || (e.ai?.suspicion ?? 0) > 0).length;
    }
    expect(crewOf(sim)).toHaveLength(2);
    expect(alerted).toBe(0);
    expect(sim.player()!.health!.current).toBe(hp);
  });

  it("they are Tessen's: with Hebi's heat on her Hebi still looks to send its own, and they keep to the place (seed 9)", () => {
    const { sim } = called(9);
    let engaged = 0;
    for (let i = 0; i < 60 * 60 && engaged < 60; i++) {
      sim.step();
      if (stage(sim) === "engage") engaged++;
    }
    const her = sim.player()!.position;
    (sim.domain as { heat: unknown }).heat = { level: 1, faction: "hebi", searching: true, lastKnown: { ...her }, searchLeft: 60, cooldown: 0 };
    for (let i = 0; i < 2 * 60; i++) sim.step();
    const crew = crewOf(sim);
    expect(crew).toHaveLength(2);
    // Not sent to look for her for Hebi: no lead given them.
    expect(crew.map((e) => e.ai?.lastKnown ?? null)).toEqual([null, null]);
    // Hebi's heat of 1 looks for an entry to bring one of its own in by (none out of her sight near Grafa,
    // so it looks again each second): the crew does not fill its one.
    expect(sim.session.watch.reinforce).toBeGreaterThan(0);
  });
});

/** What each of the crew does, step by step, by its key: in its clip (`exit`, `enter`), on foot (`walk`), back in (`in`). */
const doing = (sim: Simulation, log: Map<string, string[]>): void => {
  const u = sim.session.police.units[0];
  if (!u) return;
  const present = new Set(crewOf(sim).map((e) => securityKey(e.security!)));
  for (const key of new Set([...u.crew, ...log.keys()])) {
    const act = u.acts.find((a) => a.key === key);
    const now = act ? act.act.kind : present.has(key) ? "walk" : "in";
    const seen = log.get(key) ?? [];
    if (seen[seen.length - 1] !== now) log.set(key, [...seen, now]);
  }
};

describe("the crew at the patrol car's doors (ADR-0116 stage 5b2)", () => {
  it("gets out and back in with the clips by its own door, each door up only while its clip plays, both shut once it drives off (seed 9)", () => {
    const { sim } = called(9);
    const log = new Map<string, string[]>();
    const sides = new Map<string, boolean>();
    let [still, up, upRight, posed, inClip, stepping] = [0, 0, 0, 0, 0, 0];
    // Who was still stepping onto its spot the step before: the step it gets there it stands on it, the clip next.
    let walked = new Set<string>();
    for (let i = 0; i < 80 * 60 && stage(sim) !== "return"; i++) {
      const before = new Map(crewOf(sim).map((e) => [e.id, { ...e.position }]));
      sim.step();
      doing(sim, log);
      const u = sim.session.police.units[0]!;
      const car = carOf(sim)!.car!;
      [up, upRight] = [Math.max(up, car.door), Math.max(upRight, car.doorR)];
      for (const a of u.acts) {
        sides.set(a.key, a.right);
        const e = crewOf(sim).find((g) => securityKey(g.security!) === a.key)!;
        // Its last steps onto the clip's spot, as hers (`stepApproach`): no pose of the clip yet.
        if ((a.act.walk?.length ?? 0) > 0) {
          stepping++;
          expect(e.carPose).toBeUndefined();
          continue;
        }
        // In its clip it stands still, its pose the clip's at its own door's side.
        still = Math.max(still, before.has(e.id) && !walked.has(a.key) ? flat(before.get(e.id)!, e.position) : 0);
        inClip++;
        if (e.carPose?.act === a.act.kind && e.carPose.t === a.act.t && (e.carPose.side === "right") === a.right) posed++;
      }
      walked = new Set(u.acts.filter((a) => (a.act.walk?.length ?? 0) > 0).map((a) => a.key));
      if (u.acts.length === 0 && stage(sim) === "engage") expect(crewOf(sim).every((e) => e.carPose === undefined)).toBe(true);
    }
    const car = carOf(sim)!.car!;
    const shutAtReturn = car.door === 0 && car.doorR === 0;
    expect(stage(sim)).toBe("return");
    // Each: out with the clip, on foot to the place and back, in with the clip; one by each door.
    expect([...log.values()]).toEqual([
      ["exit", "walk", "enter", "in"],
      ["exit", "walk", "enter", "in"],
    ]);
    expect([...sides.values()].sort()).toEqual([false, true]);
    // Still within a millimetre: it stands by the car, which hovers (it drifts by some micrometres a step).
    expect(still).toBeLessThan(1e-3);
    expect(stepping).toBeGreaterThan(0);
    // Every step of every clip posed as the clip is, by its own door: some 2.3 s out and 2.7 s in, each of the two.
    expect(posed).toBe(inClip);
    expect(inClip).toBeGreaterThan(2 * 4.5 * 60);
    expect([up, upRight]).toEqual([1, 1]);
    expect(shutAtReturn).toBe(true);
  });

  it("in its clip its mind waits: with her 6 m before the car, it sees her only once out of it (seed 9)", () => {
    const { sim } = called(9);
    for (let i = 0; i < 60 * 60 && stage(sim) !== "arrive"; i++) sim.step();
    const car = carOf(sim)!;
    // 6 m ahead of its nose, facing it: before the eyes of the two, who get out facing as the car does.
    const at = { x: car.position.x + Math.sin(car.yaw) * 6, y: car.position.y, z: car.position.z + Math.cos(car.yaw) * 6 };
    teleportPlayer(sim, at, Math.atan2(car.position.x - at.x, car.position.z - at.z));
    let [inClip, sawInClip, sawAfter] = [0, 0, 0];
    for (let i = 0; i < 6 * 60; i++) {
      sim.step();
      const acts = sim.session.police.units[0]?.acts ?? [];
      for (const e of crewOf(sim)) {
        const clip = acts.some((a) => a.key === securityKey(e.security!));
        if (clip) inClip++;
        if (e.ai?.sees && clip) sawInClip++;
        else if (e.ai?.sees) sawAfter++;
      }
    }
    expect(inClip).toBeGreaterThan(2 * 2 * 60);
    expect(sawInClip).toBe(0);
    expect(sawAfter).toBeGreaterThan(0);
  });
});

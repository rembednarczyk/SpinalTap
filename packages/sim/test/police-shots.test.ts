import { type DomainEvents, type DomainState, POLICE_SHOT_RADIUS, VEHICLE_SIZE, hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { patrolAt, patrolBeats, patrolId, patrolPlan } from "../src/world/police-patrol";
import { lanePose } from "../src/world/traffic";
import { callPolice } from "../src/world/police-unit";
import { driveHeightAt } from "../src/world/drive-surface";
import { POLICE_CAR_ID, POLICE_CAR_PLACE, policeCarOf } from "../src/world/vehicle/police-car";
import { type PoliceCarPose, shotAtPolice, shotThrough } from "../src/systems/police-shots";
import { arm, collect, input, run, teleportPlayer } from "./helpers";

/*
 * A shot of hers at a patrol car of Tessen's or near one (ADR-0116 §5 point 5, stage 6): within 30 m of a
 * patrol, or through it from farther, heat 1 with Tessen hunting whatever Tessen thinks of her and with no
 * witness; through it with its crew in it, an assault its crew reports, once a car; farther off and wide of
 * it, nothing; the empty car in the car park by W-3 hears nothing.
 */

type Vehicle = Entity & { vehicle: NonNullable<Entity["vehicle"]> };
type Reported = DomainEvents["CrimeReported"];

const SEED = 3;
const TURYSTYCZNA = patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Turystyczna")!.unit;

/** An armed game of `seed` (Tessen neutral), traffic full, past 8:00 at the first minute its Turystyczna patrol is mid-lane (as `police-patrol.test`). */
const game = (seed = SEED): Simulation => {
  const sim = arm(Simulation.create({ seed, crowd: "off", traffic: "off" }));
  const now = Math.floor((sim.clock.seconds % 86400) / 60);
  sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
  sim.step();
  const length = TRAFFIC_ROUTES[patrolPlan(seed, TURYSTYCZNA).route]!.length;
  const mid = (k: number) => patrolAt(seed, TURYSTYCZNA, { seconds: sim.clock.seconds + k * 60 }).s;
  const k = Array.from({ length: 60 }, (_, i) => i).find((i) => mid(i) > 40 && mid(i) < length - 250)!;
  if (k > 0) sim.enqueue({ type: "wait", minutes: k });
  sim.step();
  return Simulation.fromSnapshot(sim.snapshot(null, "test", ""), undefined, "off", "high");
};

const patrol = (sim: Simulation): Vehicle | undefined => [...sim.world].find((e): e is Vehicle => e.id === patrolId(TURYSTYCZNA) && e.vehicle !== undefined);

/**
 * She waits 60 m ahead of the patrol for it to come onto the street, then stands `ahead` m before it on its
 * lane (`aside` m right of it): her back to it, her gun up in the air, or (`aim`) facing it, her gun on the middle of its body.
 */
const before = (sim: Simulation, ahead: number, aim = false, aside = 0): Vehicle => {
  const at = patrolAt(sim.seed, TURYSTYCZNA, sim.clock);
  const stand = (s: number) => {
    const p = lanePose(TRAFFIC_ROUTES[at.route]!, s, s === at.s + 60 ? 0 : aside);
    teleportPlayer(sim, ground(p.x, p.z, 0.05), p.yaw);
  };
  stand(at.s + 60);
  for (let i = 0; i < 900 && !patrol(sim); i++) sim.step();
  const p = patrol(sim)!;
  stand(p.vehicle.s + ahead);
  const me = sim.player()!.position;
  const [dx, dz] = [p.position.x - me.x, p.position.z - me.z];
  // Her shot leaves 1.5 m over her feet; the car's middle is 0.94 m over its own (`VEHICLE_SIZE`). A pitch up is negative.
  const up = -Math.atan2(p.position.y + VEHICLE_SIZE["tessen-hover"].height / 2 - (me.y + 1.5), Math.hypot(dx, dz));
  teleportPlayer(sim, me, aim ? Math.atan2(dx, dz) : Math.atan2(-dx, -dz), aim ? up : -0.6);
  return p;
};

const flat = (a: Entity, b: Entity): number => Math.hypot(a.position.x - b.position.x, a.position.z - b.position.z);

describe("a shot at Tessen's patrol car or near it starts the hunt (ADR-0116 stage 6)", () => {
  it("a shot into the air 20 m before a patrol, her back to it, Tessen neutral: heat 1 with Tessen hunting, no crime reported", () => {
    const sim = game();
    const p = before(sim, 20);
    const reported = collect<Reported>(sim, "CrimeReported");
    run(sim, 1, input({ fire: true }));
    expect(flat(p, sim.player()!)).toBeLessThan(POLICE_SHOT_RADIUS);
    expect(sim.domain.heat).toMatchObject({ level: 1, faction: "tessen" });
    // Where she fired from is where Tessen looks for her.
    const known = sim.domain.heat.lastKnown!;
    expect(Math.hypot(known.x - sim.player()!.position.x, known.z - sim.player()!.position.z)).toBeLessThan(0.5);
    expect(reported).toHaveLength(0);
  });

  it("the patrol that heard it pulls up and its crew gets out after her; no man of Tessen's on foot comes from anywhere else (the user's decision of 13.12)", () => {
    const sim = game();
    const p = before(sim, 20);
    run(sim, 1, input({ fire: true }));
    const unit = sim.session.police.units.find((u) => u.id === p.id);
    expect(unit?.stage).toBe("respond");
    for (let i = 0; i < 6 * 60 && unit!.crew.length === 0; i++) sim.step();
    expect(unit!.crew).toHaveLength(2);
    // Its car stopped within its stop and `PULL_UP` of where it heard the shot.
    const car = [...sim.world].find((e) => e.id === p.id && e.car !== undefined)!;
    expect(flat(car, p)).toBeLessThan(30);
    const crew = new Set(unit!.crew);
    for (let i = 0; i < 4 * 60; i++) sim.step();
    const others = sim.world.with("security").entities.filter((e) => e.faction === "tessen" && !crew.has(`security:${e.security.n}@${e.security.since}`));
    expect(others).toHaveLength(0);
  });

  it("a patrol 15 m past her that heard it pulls up within its stop and 8 m more (`PULL_UP`)", () => {
    const sim = game();
    const p = before(sim, -15);
    const [v, from] = [p.vehicle.v, { ...p.position }];
    run(sim, 1, input({ fire: true }));
    const unit = sim.session.police.units.find((u) => u.id === p.id)!;
    for (let i = 0; i < 6 * 60 && unit.crew.length === 0; i++) sim.step();
    expect(unit.crew).toHaveLength(2);
    const car = [...sim.world].find((e) => e.id === p.id && e.car !== undefined)!;
    expect(Math.hypot(car.position.x - from.x, car.position.z - from.z)).toBeLessThan((v * v) / 8 + 8 + 3);
  });

  it("a patrol 12 and 16 m behind her that heard it, nearer than its stop at 4 m/s² and 8 m: it stops before her or by her, never on her (seed 3, v1742c)", () => {
    // Before: its way ran on its stop and a metre, past her: its body on her middle, 0.17 m into her 3 m aside.
    const HALF = { w: 1.12, l: 2.3 };
    for (const [ahead, aside] of [[12, 0], [16, 0], [16, 3]] as const) {
      const sim = game();
      const p = before(sim, ahead, false, aside);
      run(sim, 1, input({ fire: true }));
      const unit = sim.session.police.units.find((u) => u.id === p.id);
      expect(unit?.stage, `${ahead} m, ${aside} m aside`).toBe("respond");
      const me = sim.player()!;
      let least = Infinity;
      for (let i = 0; i < 6 * 60; i++) {
        sim.step();
        const car = sim.world.with("car", "police").entities.find((e) => e.id === p.id);
        if (!car) continue;
        // Her middle to the car's box (her body's radius 0.35 m round it).
        const [dx, dz] = [me.position.x - car.position.x, me.position.z - car.position.z];
        const [fx, fz] = [Math.sin(car.yaw), Math.cos(car.yaw)];
        const [along, side] = [Math.abs(dx * fx + dz * fz) - HALF.l, Math.abs(dx * fz - dz * fx) - HALF.w];
        least = Math.min(least, Math.hypot(Math.max(0, along), Math.max(0, side)) - 0.35);
      }
      expect(least, `${ahead} m, ${aside} m aside`).toBeGreaterThan(0);
    }
  });

  it("the same shot with the patrol 50 m behind her: nothing", () => {
    const sim = game();
    const p = before(sim, 50);
    const shots = collect<DomainEvents["ShotFired"]>(sim, "ShotFired");
    run(sim, 1, input({ fire: true }));
    expect(shots).toHaveLength(1);
    expect(flat(p, sim.player()!)).toBeGreaterThan(POLICE_SHOT_RADIUS);
    expect(sim.domain.heat.level).toBe(0);
  });

  it("shots through a patrol 50 m off, its crew in it: heat 1 with Tessen and one assault its crew reports, not one a shot", () => {
    const sim = game();
    const p = before(sim, 50, true);
    const reported = collect<Reported>(sim, "CrimeReported");
    const shots = collect<DomainEvents["ShotFired"]>(sim, "ShotFired");
    run(sim, 1, input({ fire: true, aim: true }));
    expect(shots).toHaveLength(1);
    expect(flat(p, sim.player()!)).toBeGreaterThan(POLICE_SHOT_RADIUS);
    expect(sim.domain.heat).toMatchObject({ level: 1, faction: "tessen" });
    expect(reported).toEqual([expect.objectContaining({ crime: "assault", channel: "patrol", witnessId: p.id })]);
    // More shots through it: the hunt's contact, no second assault.
    run(sim, 20, input({ fire: true, aim: true }));
    expect(shots.length).toBeGreaterThan(1);
    expect(reported.filter((r) => r.crime === "assault")).toHaveLength(1);
  });

  it("the patrol shot through pulls up: the same car on its call, its unit's now, no second assault (G-1809)", () => {
    const sim = game();
    const p = before(sim, 50, true);
    run(sim, 1, input({ fire: true, aim: true }));
    expect(sim.session.street.shotCars.get(p.id)).toBe(p.vehicle);
    const unit = sim.session.police.units.find((u) => u.id === p.id);
    expect(unit).toBeDefined();
    run(sim, 1);
    expect(sim.session.street.shotCars.get(p.id)).toBe(unit);
  });

  it("done with its call, off the street and back on its beat from its timetable with the same id, shot through again: a second assault (G-1809)", () => {
    const sim = game();
    const calm = sim.domain.heat;
    const p = before(sim, 50, true);
    const reported = collect<Reported>(sim, "CrimeReported");
    const assaults = (): number => reported.filter((r) => r.crime === "assault").length;
    run(sim, 1, input({ fire: true, aim: true }));
    expect(assaults()).toBe(1);
    // It pulled up: a unit on a call, the same car, its crew in it. Shot through again: no second assault.
    const unit = sim.session.police.units.find((u) => u.id === p.id)!;
    expect(unit).toBeDefined();
    run(sim, 20, input({ fire: true, aim: true }));
    expect(assaults()).toBe(1);
    // Done with the call (`release`): its car off the street, Tessen calm again; the traffic brings it back on its beat.
    sim.session.police.units = sim.session.police.units.filter((u) => u !== unit);
    for (const e of [...sim.world].filter((o) => o.id === p.id)) sim.world.remove(e);
    const holder = (sim as unknown as { holder: { domain: DomainState } }).holder;
    holder.domain = { ...holder.domain, heat: calm };
    // Her pistol ready again (`interval`) before she stands and aims: the steps of the traffic bringing it back may be few.
    run(sim, 30);
    const back = before(sim, 50, true);
    expect(back.vehicle).not.toBe(p.vehicle);
    const shots = collect<DomainEvents["ShotFired"]>(sim, "ShotFired");
    run(sim, 1, input({ fire: true, aim: true }));
    expect(shots).toHaveLength(1);
    expect(assaults()).toBe(2);
  });

  it("the same shots with Hebi hunting her: their hunt stays as it was, no assault reported to raise it (stage 6b)", () => {
    const sim = game();
    before(sim, 50, true);
    const holder = (sim as unknown as { holder: { domain: DomainState } }).holder;
    holder.domain = { ...holder.domain, heat: { level: 1, faction: "hebi", searching: true, lastKnown: { ...sim.player()!.position }, searchLeft: 20, cooldown: 0 } };
    const reported = collect<Reported>(sim, "CrimeReported");
    const shots = collect<DomainEvents["ShotFired"]>(sim, "ShotFired");
    run(sim, 1, input({ fire: true, aim: true }));
    expect(shots).toHaveLength(1);
    expect(sim.domain.heat).toMatchObject({ level: 1, faction: "hebi" });
    expect(reported.filter((r) => r.crime === "assault")).toHaveLength(0);
  });

  it("the empty car in the car park by W-3: a shot beside it brings nothing", () => {
    const sim = arm(Simulation.create({ seed: SEED, crowd: "off", traffic: "off" }));
    const { x, z, yaw } = POLICE_CAR_PLACE;
    const at = { x: x - Math.cos(yaw) * 4, z: z + Math.sin(yaw) * 4 };
    teleportPlayer(sim, { x: at.x, y: driveHeightAt(sim.streamer.ground, at.x, at.z) + 0.05, z: at.z }, yaw + Math.PI / 2, -0.6);
    run(sim, 30);
    const car = policeCarOf(sim.world)!;
    expect(car.id).toBe(POLICE_CAR_ID);
    const shots = collect<DomainEvents["ShotFired"]>(sim, "ShotFired");
    run(sim, 1, input({ fire: true }));
    expect(shots).toHaveLength(1);
    expect(sim.domain.heat.level).toBe(0);
  });

  it("a unit on a call, its crew out securing the place: shots through its car bring heat 1 with Tessen and no assault (seed 9)", () => {
    // As `police-crew.test`: Grafa's patrol called 60 m on of it, she 20 m past the call, her back to it.
    const grafa = patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Emanuela Grafa")!;
    const route = TRAFFIC_ROUTES[grafa.route]!;
    const base = arm(Simulation.create({ seed: 3, crowd: "off", traffic: "off" }));
    base.enqueue({ type: "wait", minutes: (hm(10) - Math.floor((base.clock.seconds % 86400) / 60) + 1440) % 1440 });
    base.step();
    const sim = Simulation.fromSnapshot({ ...base.snapshot(null, "test", ""), seed: 9 }, undefined, "off", "off");
    const s = (k: number) => patrolAt(9, grafa.unit, { seconds: sim.clock.seconds + k * 60 }).s;
    const k = Array.from({ length: 60 }, (_, i) => i).find((i) => s(i) > 60 && s(i) < route.length - 240)!;
    if (k > 0) sim.enqueue({ type: "wait", minutes: k });
    sim.step();
    const at = patrolAt(9, grafa.unit, sim.clock).s;
    const her = lanePose(route, at + 80, 7);
    teleportPlayer(sim, ground(her.x, her.z, 0.05), her.yaw);
    sim.step();
    const p = lanePose(route, at + 60, 5);
    callPolice(sim.session.police, ground(p.x, p.z, 0), 8);
    // Her gun holstered while the crew comes and gets out: one drawn before its eyes is a warning and a report (stage 8d1).
    const gun = sim.player()!.combatant!;
    gun.holstered = true;
    for (let i = 0; i < 60 * 60 && sim.session.police.units[0]?.stage !== "engage"; i++) sim.step();
    expect(sim.session.police.units[0]?.stage).toBe("engage");
    expect(sim.domain.heat.level).toBe(0);
    gun.holstered = false;
    const car = [...sim.world].find((e) => e.police !== undefined && e.car !== undefined)!;
    // From 40 m off the car, past the 30 m, her gun on the middle of its body.
    const away = Math.atan2(sim.player()!.position.x - car.position.x, sim.player()!.position.z - car.position.z);
    const me = ground(car.position.x + Math.sin(away) * 40, car.position.z + Math.cos(away) * 40, 0.05);
    teleportPlayer(sim, me, away + Math.PI);
    const y = sim.player()!.position.y;
    teleportPlayer(sim, sim.player()!.position, away + Math.PI, -Math.atan2(car.position.y + 0.94 - (y + 1.5), 40));
    const reported = collect<Reported>(sim, "CrimeReported");
    const shots = collect<DomainEvents["ShotFired"]>(sim, "ShotFired");
    run(sim, 1, input({ fire: true, aim: true }));
    expect(shots).toHaveLength(1);
    expect(sim.domain.heat).toMatchObject({ level: 1, faction: "tessen" });
    expect(reported.filter((r) => r.crime === "assault")).toHaveLength(0);
  });
});

describe("what a patrol car hears and takes of a shot (ADR-0116 stage 6)", () => {
  const car = (over: Partial<PoliceCarPose> = {}): PoliceCarPose => ({ id: 7, at: { x: 0, y: 0, z: 0 }, yaw: 0.5, crewed: true, body: true, ...over });
  const across = (yaw: number, d: number) => ({ x: Math.cos(yaw) * d, z: -Math.sin(yaw) * d });

  it("a line across the car's box crosses it; over its roof, beside it or stopped short of it, it does not", () => {
    const c = car();
    const [l, r] = [across(0.5, -20), across(0.5, 20)];
    expect(shotThrough(c, { x: l.x, y: 1, z: l.z }, { x: r.x, y: 1, z: r.z })).toBe(true);
    const roof = VEHICLE_SIZE["tessen-hover"].height + 0.1;
    expect(shotThrough(c, { x: l.x, y: roof, z: l.z }, { x: r.x, y: roof, z: r.z })).toBe(false);
    // Along its length 3 m ahead of its nose (half its length 2.3 m).
    const ahead = { x: Math.sin(0.5) * 3, z: Math.cos(0.5) * 3 };
    expect(shotThrough(c, { x: l.x + ahead.x, y: 1, z: l.z + ahead.z }, { x: r.x + ahead.x, y: 1, z: r.z + ahead.z })).toBe(false);
    const short = across(0.5, -1.5);
    expect(shotThrough(c, { x: l.x, y: 1, z: l.z }, { x: short.x, y: 1, z: short.z })).toBe(false);
    expect(shotThrough(car({ body: false }), { x: l.x, y: 1, z: l.z }, { x: r.x, y: 1, z: r.z })).toBe(false);
  });

  it("heard within the radius it is given (a silenced gun's 10 m), the hit one first; the assault only on a crewed car", () => {
    const near = car({ id: 1, at: { x: 25, y: 0, z: 0 } });
    const from = { x: 0, y: 1.5, z: 0 };
    const wide = { x: 0, y: 30, z: 100 };
    expect(shotAtPolice([near], from, [wide], POLICE_SHOT_RADIUS)).toEqual({ heard: near, hit: null });
    expect(shotAtPolice([near], from, [wide], 10)).toEqual({ heard: null, hit: null });
    const empty = car({ id: 2, at: { x: 0, y: 0, z: 60 }, yaw: Math.PI / 2, crewed: false });
    const at = { x: 0, y: 1, z: 80 };
    expect(shotAtPolice([near, empty], from, [at], POLICE_SHOT_RADIUS)).toEqual({ heard: empty, hit: null });
    const crewed = { ...empty, crewed: true };
    expect(shotAtPolice([near, crewed], from, [at], 10)).toEqual({ heard: crewed, hit: crewed });
  });
});

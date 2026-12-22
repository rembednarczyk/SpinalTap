import { type EntityId, type HeatState, NO_HEAT, type SaveSnapshot, type Vec3, bodySpec, hm } from "@seki/core";
import { type Entity, Simulation, ground } from "../../src";
import { TRAFFIC_ROUTES, type TrafficDensity, type TrafficRoute, projectOn } from "../../src/content/traffic";
import { poseOn } from "../../src/world/police-driver";
import { type PoliceUnit, callPolice } from "../../src/world/police-unit";
import { solidIndexOf } from "../../src/world/solid-index";
import { lanePose } from "../../src/world/traffic";
import { arm, input, teleportPlayer } from "../helpers";
import { patchDomain } from "../perk-scenes";
import { type Contact, type Hit, type StrikeProbe, watchStrikes } from "./strike-probe";

/*
 * The scenes of ADR-0136's stage 0 on Grafa and Aleja Tysiąclecia at 10:00 and after, the crowd off: a car of the
 * traffic, or a patrol car on a call, driving as the game drives it, and Seki put before it at a measured gap.
 * Nothing moves the cars but the game; the scenes only put her there and give her the keys.
 */

export type Slow = "none" | "scanner" | "overdrive";
/** Across: she walks on over the carriageway. Stand: she steps in to the middle of the lane and stops. */
export type Way = "cross" | "stand";
export type Kind = "traffic" | "police";

export const STEP = 1 / 60;
export const KMH = 3.6;
/** ADR's bramka 2 reads cars at 45 km/h and more. */
export const FAST = 45 / KMH;
/** The world's pace under the scanner and the overdrive (ADR-0010, `SCAN_TIME_SCALE`), for the run-in's length only: the gap reached is measured. */
const PACE = { none: 1, scanner: 0.6, overdrive: 0.3 } as const;
/** G-1863: the cars with physics are not slowed yet; ADR-0136's stage 4 slows them, and this goes. */
const paceOf = (kind: Kind, slow: Slow): number => (kind === "police" ? 1 : PACE[slow]);
const WALK = 3.5;
/** The drivers' own stopping ways: the traffic's (`stopWay`, ADR-0133) and a patrol car's 4 m/s² with the room it leaves a body. */
export const fullStop = (kind: Kind, v: number): number => (kind === "traffic" ? v + (v * v) / 12 + 1.2 : (v * v) / 8 + 5);

const host = globalThis as { process?: { env: Record<string, string | undefined> } };
/** Stage 15: `PLAYER_STRIKES=1` turns the game's own strikes on. */
export const STRIKES_ON = host.process?.env.PLAYER_STRIKES === "1";

let morning: SaveSnapshot | null = null;
const tenOClock = (): SaveSnapshot => {
  if (morning) return morning;
  const base = arm(Simulation.create({ seed: 3, crowd: "off", traffic: "off" }));
  base.enqueue({ type: "wait", minutes: (hm(10) - Math.floor((base.clock.seconds % 86400) / 60) + 1440) % 1440 });
  base.step();
  const snap = base.snapshot(null, "test", "");
  // The overdrive's implant, for point 5: she uses it only where the scene presses its key.
  const cyberware = { ...snap.domain.character.cyberware, nervous: "kairos_overclock" as const };
  return (morning = { ...snap, domain: { ...snap.domain, character: { ...snap.domain.character, cyberware } } });
};

export interface Scene {
  readonly sim: Simulation;
  readonly probe: StrikeProbe;
}

const open = (save: SaveSnapshot, density: TrafficDensity): Scene => {
  const sim = Simulation.fromSnapshot(JSON.parse(JSON.stringify(save)) as SaveSnapshot, undefined, "off", density);
  if (STRIKES_ON) {
    if (!("playerStrikes" in sim)) throw new Error("PLAYER_STRIKES=1, but this build has no `playerStrikes` (ADR-0136 §12)");
    (sim as { playerStrikes: boolean }).playerStrikes = true;
  }
  return { sim, probe: watchStrikes(sim, STRIKES_ON) };
};

/** The game of `seed`, `minute` minutes past 10:00. */
export const game = (seed: number, minute: number, density: TrafficDensity): Scene => {
  const s = open({ ...tenOClock(), seed }, density);
  if (minute > 0) s.sim.enqueue({ type: "wait", minutes: minute });
  s.sim.step();
  return s;
};

const laneOf = (street: string): number => TRAFFIC_ROUTES.findIndex((r) => r.use === "cars" && r.street === street);
export const GRAFA = laneOf("Emanuela Grafa");
export const TYSIACLECIA = laneOf("Aleja Tysiąclecia");
export const isMain = (route: number): boolean => ["Emanuela Grafa", "Aleja Tysiąclecia"].includes(TRAFFIC_ROUTES[route]!.street);
/**
 * Where she waits for a car, 7 m right of the lane: past the turns the cars make up their timetable at 45 to 50 km/h
 * (measured: a third to three quarters of them there), elsewhere they cruise at 40 to 44 km/h, under the gate's 45.
 */
export const SPOTS = [{ route: GRAFA, s: 360 }, { route: TYSIACLECIA, s: 590 }] as const;
export const kerb = (sim: Simulation, k: number): void => {
  const { route, s } = SPOTS[k % 2]!;
  const p = lanePose(TRAFFIC_ROUTES[route]!, s, 7);
  teleportPlayer(sim, ground(p.x, p.z, 0.05), p.yaw);
};

type Pose = { x: number; z: number; tx: number; tz: number };
/** A car about to meet her: which, its half sizes, its own speed and the pose of its line `d` m ahead of its middle. */
export interface Target {
  readonly id: EntityId;
  readonly kind: Kind;
  readonly w: number;
  readonly l: number;
  readonly v: number;
  line(d: number): Pose;
}

export const carOf = (sim: Simulation, id: EntityId): Entity | undefined => sim.world.with("vehicle").entities.find((e) => e.id === id) ?? sim.world.with("car", "police").entities.find((e) => e.id === id);
const speedOf = (e: Entity): number => (e.vehicle ? e.vehicle.v : Math.hypot(e.car!.vel.x, e.car!.vel.z));
const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Is the line straight for `far` m ahead (within 6°)? */
const straight = (t: Pick<Target, "line">, far: number): boolean => {
  const a = t.line(0);
  for (let d = 4; d <= far; d += 4) {
    const b = t.line(d);
    if (a.tx * b.tx + a.tz * b.tz < Math.cos(Math.PI / 30)) return false;
  }
  return true;
};
/** `aside` m right of the line `d` m ahead, clear of the city's solids. */
const spot = (sim: Simulation, t: Pick<Target, "line">, d: number, aside: number): Vec3 | null => {
  const p = t.line(d);
  const at = ground(p.x + p.tz * aside, p.z - p.tx * aside, 0.05);
  const solids = solidIndexOf(sim.world).collidersNear(at.x - 0.6, at.z - 0.6, at.x + 0.6, at.z + 0.6);
  return solids.some((c) => c.box.min.y < at.y + 1.8 && c.box.max.y > at.y + 0.3) ? null : at;
};

const vehicles = (sim: Simulation) => sim.world.with("vehicle").entities;
/** Is another vehicle in the way between the car and `far` m ahead of it? */
const between = (sim: Simulation, t: Target, far: number): boolean =>
  vehicles(sim).some((o) => {
    if (o.id === t.id) return false;
    const p = t.line(0);
    const [dx, dz] = [o.position.x - p.x, o.position.z - p.z];
    const fwd = dx * p.tx + dz * p.tz;
    return fwd > 0 && fwd < far + o.vehicle!.half.l && Math.abs(dx * p.tz - dz * p.tx) < t.w + o.vehicle!.half.w;
  });

/** The traffic's cars she could be put before now, the lowest id first: at `v` or faster, in the world for 2 s, undisturbed, on a straight. */
export const pickTraffic = (s: Scene, v: number, ahead: (v: number) => number): Target | null => {
  const her = s.sim.player()!.position;
  for (const e of [...vehicles(s.sim)].sort((a, b) => a.id - b.id)) {
    const st = e.vehicle!;
    if (st.patrol || st.damage > 0 || st.panic || st.blocked > 0 || Math.abs(st.aside) > 0.05 || st.v < v || s.probe.age(e.id) < 2 || !isMain(st.route)) continue;
    const lane = TRAFFIC_ROUTES[st.route]!;
    const from = st.s;
    const t: Target = { id: e.id, kind: "traffic", w: st.half.w, l: st.half.l, v: st.v, line: (d) => lanePose(lane, from + d) };
    const far = t.l + ahead(st.v);
    if (from + far + 25 > lane.length || !straight(t, far + 6) || flat(t.line(far), her) > 36 || between(s.sim, t, far + 12)) continue;
    return t;
  }
  return null;
};

/** A car of the traffic of `seed`'s `k`-th minute to put her before, and the scene it drives in; `warm` readies the street. */
export const trafficMeeting = (seed: number, k: number, v: number, ahead: (v: number) => number, warm: (s: Scene) => void = () => undefined): { scene: Scene; target: Target } | null => {
  const scene = game(seed, k, "high");
  kerb(scene.sim, k);
  for (let i = 0; i < 125; i++) scene.sim.step();
  warm(scene);
  for (let i = 0; i < 20 * 60; i++) {
    const target = pickTraffic(scene, v, ahead);
    if (target) return { scene, target };
    scene.sim.step();
  }
  return null;
};

const unitTarget = (sim: Simulation, u: PoliceUnit, e: Entity): Target => {
  const h = bodySpec(e.car!.model).half;
  const { path, along } = u;
  return { id: e.id, kind: "police", w: h.x, l: h.z, v: speedOf(e), line: (d) => poseOn(path, along + d) };
};

/**
 * Patrol cars on calls past her, their siren on, saved on the way every 0.75 s they drive at `FAST` on a straight:
 * each moment is loaded again for each thing done before it, so every way of meeting it starts from the same car.
 */
export const policeMoments = (seed: number, want: number): SaveSnapshot[] => {
  const out: SaveSnapshot[] = [];
  for (let k = 0; k < 120 && out.length < want; k++) {
    const { sim } = game(seed, k * 3, "off");
    kerb(sim, k);
    sim.step();
    const { route, s: at } = SPOTS[k % 2]!;
    const goal = lanePose(TRAFFIC_ROUTES[route]!, at + 30 + ((k * 13) % 60), 3);
    callPolice(sim.session.police, ground(goal.x, goal.z, 0), 5);
    let wait = 0;
    for (let i = 0; i < 60 * 60 && out.length < want; i++) {
      sim.step();
      wait--;
      const u = sim.session.police.units[0];
      if (i > 5 && (!u || u.stage !== "respond")) break;
      const e = u && carOf(sim, u.id);
      if (!u || !e || wait > 0) continue;
      const t = unitTarget(sim, u, e);
      if (t.v < FAST || u.path.length - u.along < 75 || !straight(t, 60)) continue;
      out.push(sim.snapshot(null, "test", ""));
      wait = 45;
    }
  }
  return out;
};
export const policeMeeting = (save: SaveSnapshot): { scene: Scene; target: Target } => {
  const scene = open(save, "off");
  const u = scene.sim.session.police.units[0]!;
  return { scene, target: unitTarget(scene.sim, u, carOf(scene.sim, u.id)!) };
};

export interface Meeting {
  /** The gap between the car's bumper and her as she came into its way (m), and the car's own speed then (m/s); NaN if she never did. */
  gap: number;
  v: number;
  hit: Hit | null;
  /** The last word of her contact with it (`Contact`), "none" if they never touched. */
  met: Contact | "none";
  /** Hits by other cars meanwhile. */
  others: number;
}

const frame = (slow: Slow, i: number, walk: boolean) => input({ moveZ: walk ? 1 : 0, scan: slow === "scanner", ability: slow === "overdrive" && i === 0 });

/**
 * She walks into the way of `target` from beside it, `gap` m before its bumper as she comes into it, the world slowed
 * from her first step. `side` 1 from the right, -1 from the left; the other one where that is built up; null if both are.
 */
export const walkInto = ({ sim, probe }: Scene, target: Target, gap: number, way: Way, slow: Slow, side: 1 | -1): Meeting | null => {
  const r = sim.player()!.body!.radius;
  // From where no driver holds for her yet (0.35 m beside its way) and a step more.
  const out = target.w + r + 0.5;
  const run = 0.5 / WALK;
  const ahead = target.l + r + gap + target.v * paceOf(target.kind, slow) * run;
  const from = ([side, -side] as const).flatMap((s) => (spot(sim, target, ahead, s * out) ? [s] : []))[0];
  if (from === undefined) return null;
  const line = target.line(ahead);
  // Right of the heading is (tz, -tx): she walks the other way.
  teleportPlayer(sim, spot(sim, target, ahead, from * out)!, Math.atan2(-line.tz * from, line.tx * from));
  const m: Meeting = { gap: NaN, v: NaN, hit: null, met: "none", others: 0 };
  const seen = probe.contacts.length;
  let still = 0;
  for (let i = 0; i < 10 * 60; i++) {
    const p = sim.player()!.position;
    const lat = ((p.x - line.x) * line.tz - (p.z - line.z) * line.tx) * from;
    sim.step(frame(slow, i, way === "cross" || lat > 0.06));
    const e = carOf(sim, target.id);
    const hits = probe.contacts.slice(seen).filter((h) => h.kind === "throw" || h.kind === "stumble");
    m.hit = hits.find((h) => h.car === target.id) ?? null;
    m.met = probe.contacts.slice(seen).filter((c) => c.car === target.id).at(-1)?.kind ?? "none";
    m.others = hits.filter((h) => h.car !== target.id).length;
    const now = sim.player()!.position;
    // Read along the line where she crosses it: the car's own heading is off it by a bend between them.
    const off = (now.x - line.x) * line.tz - (now.z - line.z) * line.tx;
    if (e && Number.isNaN(m.gap) && Math.abs(off) < target.w + r) {
      m.gap = (now.x - e.position.x) * line.tx + (now.z - e.position.z) * line.tz - target.l - r;
      m.v = speedOf(e);
    }
    if (m.hit || !e) break;
    still = speedOf(e) < 0.05 ? still + 1 : 0;
    const past = (now.x - e.position.x) * Math.sin(e.yaw) + (now.z - e.position.z) * Math.cos(e.yaw) < -target.l - r - 0.5;
    if (past || still > 30 || (way === "cross" && lat < -out - 1)) break;
  }
  return m;
};

/** She stands in the middle of the way `gap` m before the bumper of `target` for `seconds`; the hits by any car. */
export const standBefore = ({ sim, probe }: Scene, target: Target, gap: number, seconds: number): Hit[] | null => {
  const at = spot(sim, target, target.l + sim.player()!.body!.radius + gap, 0);
  if (!at) return null;
  teleportPlayer(sim, at, sim.player()!.yaw);
  const seen = probe.contacts.length;
  for (let i = 0; i < seconds * 60; i++) sim.step();
  return probe.contacts.slice(seen).filter((h) => h.kind === "throw" || h.kind === "stumble");
};

/** Would another car of the traffic have less than its full stop to `target`'s point `gap` m ahead (no fair test of point 1)? */
export const crowdedSpot = (sim: Simulation, target: Target, gap: number): boolean => {
  const p = target.line(target.l + 0.38 + gap);
  return vehicles(sim).some((o) => {
    if (o.id === target.id) return false;
    const st = o.vehicle!;
    const lane = TRAFFIC_ROUTES[st.route]!;
    const on = projectOn(lane.points, p.x, p.z);
    const to = on.s - st.s - st.half.l - 0.38;
    return on.d < st.half.w + 0.38 + 0.5 && to > -2 * st.half.l - 1 && to < fullStop("traffic", st.v);
  });
};

/** How far right of a lane's line at `s` a point is (m). */
const projectAside = (lane: TrafficRoute, s: number, p: Vec3): number => {
  const on = lanePose(lane, s);
  return (p.x - on.x) * on.tz - (p.z - on.z) * on.tx;
};
const tessen = (level: HeatState["level"], at: Vec3): HeatState => ({ level, faction: "tessen", searching: false, lastKnown: at, searchLeft: 60, cooldown: 0 });

/**
 * How she moves on the street: up and down the whole of it along the middle of its lane, the same weaving from pavement
 * to pavement across it every 8 s, or weaving so on 80 m of it by `SPOTS` and never leaving it.
 */
export type Run = "lane" | "weave" | "block";
export interface Pursuit {
  readonly hits: Hit[];
  /** The police cars' bumpers that reached her under `HARM_FROM`. */
  readonly touches: number;
  /** Seconds, a police car at 5 m/s and more within 30 m of her, its nearest pass (m), cars that took fright and ran. */
  readonly seconds: number;
  readonly near: number;
  readonly least: number;
  readonly fled: number;
  /** Her shots, and the seconds a unit of the hunt drove with its car on the street and out of it, all units together. */
  readonly shots: number;
  readonly driving: number;
  readonly bodiless: number;
  /** Times she was held up and set 3 m on. */
  readonly stuck: number;
}

/**
 * `minutes` of her on foot along the street, half on Grafa and half on Tysiąclecia. `hunt`: she sprints, Tessen hunts her
 * and knows where she is, a third of the time at each level of the heat; `shoot`: no hunt, she walks and fires into the
 * air 6 s of every 12. Held up by something standing, she goes round it. Her health and rounds are filled up each step:
 * the scene measures the cars, not the gunmen.
 */
export const onTheStreet = (seed: number, minutes: number, run: Run, what: "hunt" | "shoot"): Pursuit => {
  const scene = game(seed, seed, "high");
  const { sim, probe } = scene;
  const steps = minutes * 3600;
  const fled = new Set<string>();
  let [stuck, dir, still, round, shots, driving, bodiless] = [0, 1, 0, 0, 0, 0, 0];
  sim.bus.on("Disturbance", (d) => {
    if (d.kind === "gunshot") shots++;
  });
  for (let i = 0; i < steps; i++) {
    const half = i < steps / 2 ? 0 : 1;
    const at = SPOTS[half]!;
    const lane = TRAFFIC_ROUTES[at.route]!;
    const [from, till] = run === "block" ? [at.s - 40, at.s + 40] : [25, lane.length - 25];
    const aside = run === "lane" ? 0 : Math.floor(i / 480) % 2 === 0 ? 6 : -6;
    if (i === 0 || i === Math.floor(steps / 2)) {
      const p = lanePose(lane, from + 30, aside);
      teleportPlayer(sim, ground(p.x, p.z, 0.05), p.yaw);
      dir = 1;
    }
    const p = sim.player()!;
    const s = projectOn(lane.points, p.position.x, p.position.z).s;
    if (s > till) dir = -1;
    else if (s < from) dir = 1;
    // Round what holds her: 2.4 m to one side for a second and a half, then the other.
    if (still === 10) round = round > 0 ? -90 : 90;
    round -= Math.sign(round);
    const to = lanePose(lane, s + dir * (round ? 2 : 5), round ? projectAside(lane, s, p.position) + Math.sign(round) * 2.4 : aside);
    if (p.health) p.health = { ...p.health, current: p.health.max };
    if (what === "hunt") {
      const level = (1 + (Math.floor((i % (steps / 2)) / (steps / 6)) % 3)) as 1 | 2 | 3;
      patchDomain(sim, (d) => ({ ...d, heat: tessen(level, { ...p.position }) }));
    } else {
      patchDomain(sim, (d) => ({ ...d, heat: NO_HEAT, ammo: { ...d.ammo, "9mm": 48 } }));
    }
    const turn = Math.atan2(to.x - p.position.x, to.z - p.position.z) - p.yaw;
    const was = { ...p.position };
    const fire = what === "shoot" && i % 720 < 360 && i % 12 < 6;
    sim.step(input({ moveZ: 1, sprint: what === "hunt", reload: what === "shoot" && i % 720 === 360, lookYaw: Math.atan2(Math.sin(turn), Math.cos(turn)), lookPitch: what === "shoot" ? -0.6 - p.pitch : 0, fire }));
    still = flat(was, sim.player()!.position) < 0.01 ? still + 1 : 0;
    if (still > 120) {
      const on = lanePose(lane, s + dir * 3, 0);
      teleportPlayer(sim, ground(on.x, on.z, 0.05), p.yaw);
      [still, stuck] = [0, stuck + 1];
    }
    for (const u of sim.session.police.units) {
      if (u.stage !== "respond") continue;
      if (carOf(sim, u.id)) driving += STEP;
      else bodiless += STEP;
    }
    for (const v of vehicles(sim)) if (v.vehicle!.panic?.kind === "flee") fled.add(`${v.id}@${Math.floor(i / 720)}`);
  }
  const touches = probe.contacts.filter((c) => c.police && c.kind === "touch").length;
  return { hits: probe.hits(), touches, seconds: steps * STEP, near: probe.near.seconds, least: probe.near.least, fled: fled.size, shots, driving, bodiless, stuck };
};

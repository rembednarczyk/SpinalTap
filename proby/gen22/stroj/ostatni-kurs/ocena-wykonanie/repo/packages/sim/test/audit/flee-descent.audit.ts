import { afterAll, describe, it } from "vitest";
import { type Contract, type InputFrame, type ReputationState, type Vec3, contractTag } from "@seki/core";
import { type Entity, SIM_HZ, Simulation, W3_CORE_BLIND_SPOT, ground, lineOfSight, makePrism, w3, EYE_HEIGHT } from "../../src";
import { safetyWork } from "../../src/systems/ai/flee-map";
import { steeringWork } from "../../src/systems/ai/steering";
import { solidIndexOf } from "../../src/world/solid-index";
import { bareChunk } from "../fixtures/bare-chunk";
import { type RouteWalk, input, passerbyOnDeptak, residentNamed, run, setWalkerDown, teleportPlayer } from "../helpers";
import { type Scene, WALL_SCENES } from "./flee-scenes";

/**
 * ADR-0113's measurement (stages 1 and 2): every scene of the escapes run twice, with `fleeDescent` off
 * (the probes of `fleeTurn`) and on (down the safety map), and per scene
 * - moved: steps a runner moved while it fled;
 * - jumps: turns of a runner's heading by more than 0.4 rad from one step to the next, while it moves;
 * - towards: steps it runs towards what it flees (its velocity closer to it by 0.05 m/s and more);
 * - distance: how far from it it ends (several runners: the median);
 * - units: the steering's work a step (`steeringWork`, W-3 corridor's budget) and the safety maps' (`safetyWork`);
 * - ms: a step's time (a report: the machine's load moves it).
 * Run from the repository's root: `pnpm exec vitest run --config packages/sim/test/audit/flee-descent.config.ts`;
 * the table goes to the console.
 */

interface Metrics {
  /** Steps a runner moved while it fled (all runners): 0, the scene did not run the escape. */
  moved: number;
  jumps: number;
  towards: number;
  distance: number;
  units: number;
  ms: number;
}

const host = globalThis as { console?: { info(s: string): void }; performance?: { now(): number } };
const now = (): number => host.performance?.now() ?? 0;
const turn = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const byId = (sim: Simulation, id: number) => [...sim.world].find((e) => e.id === id)!;
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) / 2)] ?? NaN;
const work = (sim: Simulation) => steeringWork(sim.world) + safetyWork(sim.world);

/**
 * Watches runners for `steps` steps: `threat` gives what each flees at a step (null: not
 * fleeing then), `after` moves the world on after each step (a chase). Units and time from
 * `from` steps on.
 */
const watch = (sim: Simulation, ids: readonly number[], steps: number, threat: (e: Entity) => Vec3 | null, after?: (i: number) => void, from = 0, frame?: () => InputFrame): Metrics => {
  const last = new Map<number, number>();
  let [moved, jumps, towards, w0, t0] = [0, 0, 0, work(sim), now()];
  for (let i = 0; i < steps; i++) {
    if (i === from) [w0, t0] = [work(sim), now()];
    sim.step(frame?.());
    for (const id of ids) {
      const e = byId(sim, id);
      const t = threat(e);
      if (!t || !e.velocity || Math.hypot(e.velocity.x, e.velocity.z) < 0.05) continue;
      moved++;
      const [ox, oz] = [e.position.x - t.x, e.position.z - t.z];
      const d = Math.hypot(ox, oz);
      if (d > 1e-6 && (e.velocity.x * ox + e.velocity.z * oz) / d < -0.05) towards++;
      const was = last.get(id);
      if (was !== undefined && turn(e.yaw, was) > 0.4) jumps++;
      last.set(id, e.yaw);
    }
    after?.(i);
  }
  const span = Math.max(1, steps - from);
  const distance = median(ids.map((id) => {
    const e = byId(sim, id);
    const t = threat(e) ?? sim.player()!.position;
    return Math.hypot(e.position.x - t.x, e.position.z - t.z);
  }));
  return { moved, jumps, towards, distance, units: (work(sim) - w0) / span, ms: (now() - t0) / span };
};

const hostile = (seed: number, chunks?: ReturnType<typeof bareChunk>, reputation: Partial<ReputationState> = { civilians: -60 }, crowd: "high" | "off" = "high"): Simulation => {
  const snap = Simulation.create({ seed, crowd, ...(chunks ? { chunks } : {}) }).snapshot(null, "test", "");
  return Simulation.fromSnapshot({ ...snap, domain: { ...snap.domain, reputation: { ...snap.domain.reputation, ...reputation } } }, undefined, crowd, crowd, chunks);
};

/** A chase as `flee-wall.test.ts`'s: the player runs after the walker at `speed` up to `stop` metres. */
const chaseAfter = (sim: Simulation, id: number, speed: number, stop: number) => () => {
  const p = sim.player()!.position;
  const e = byId(sim, id);
  const [ox, oz] = [e.position.x - p.x, e.position.z - p.z];
  const d = Math.hypot(ox, oz);
  if (d <= stop) return;
  const s = Math.min(speed / 60, d - stop);
  teleportPlayer(sim, { x: p.x + (ox / d) * s, y: p.y, z: p.z + (oz / d) * s });
};

/** The row of posts on Narutowicza without its two chains (G-1056), as `flee-wall.test.ts` has it. */
const rowWithGaps = (sim: Simulation): void => {
  for (const e of solidIndexOf(sim.world).near(265, -156, 269, -145, true)) {
    const [post, chain] = e.prisms ?? [];
    if (!post || !chain || !e.seeThrough) continue;
    if (![[266.6, -153.5], [267.8, -147.8]].some(([x, z]) => Math.hypot(e.position.x - x!, e.position.z - z!) < 0.05)) continue;
    sim.world.remove(e);
    Object.assign(e, { prisms: [post], solid: post.box });
    sim.world.add(e);
  }
};

/** A scene of `flee-wall.test.ts` (and the facade's, the ADR's): one walker of the deptak's crowd, the player off it. */
const wallScene = (s: Scene, on: boolean): Metrics => {
  const sim = hostile(s.seed);
  sim.fleeDescent = on;
  if (s.posts) rowWithGaps(sim);
  const name = s.id;
  const walker = passerbyOnDeptak(sim, 2, name === undefined ? undefined : (e) => e.id === residentNamed(sim, name));
  const [x, z] = s.at;
  if (Math.hypot(walker.position.x - x, walker.position.z - z) > 1e-6) setWalkerDown(sim, walker, x, z, s.walk as RouteWalk | undefined);
  const at = byId(sim, walker.id).position;
  teleportPlayer(sim, { x: at.x + s.dx, y: at.y, z: at.z + s.dz });
  const chase = s.chase ? chaseAfter(sim, walker.id, s.chase.speed, s.chase.stop) : undefined;
  return watch(sim, [walker.id], s.steps ?? 300, () => sim.player()!.position, chase);
};

/** Aims at the nearest guard of the job she sees, as `w3-corridor-steering.test.ts` does; true when there is one. */
const aimAtNearest = (sim: Simulation, c: Contract): boolean => {
  const p = sim.player()!;
  const eye = (e: Entity) => ({ x: e.position.x, y: e.position.y + EYE_HEIGHT, z: e.position.z });
  const chest = (e: Entity) => ({ x: e.position.x, y: e.position.y + 1.25, z: e.position.z });
  const seen = [...sim.world.with("enemy", "health")]
    .filter((e) => e.tag === contractTag(c.id) && e.health.current > 0 && lineOfSight(sim.world, eye(p), chest(e)))
    .sort((a, b) => Math.hypot(a.position.x - p.position.x, a.position.z - p.position.z) - Math.hypot(b.position.x - p.position.x, b.position.z - p.position.z))[0];
  if (!seen) return false;
  const [from, to] = [eye(p), chest(seen)];
  p.yaw = Math.atan2(to.x - from.x, to.z - from.z);
  p.pitch = -Math.atan2(to.y - from.y, Math.hypot(to.x - from.x, to.z - from.z));
  return true;
};

const rows: { group: string; scene: string; off: Metrics; on: Metrics }[] = [];
const measure = (group: string, scene: string, run: (on: boolean) => Metrics) => {
  it(`${group}: ${scene}`, () => {
    rows.push({ group, scene, off: run(false), on: run(true) });
  });
};

describe("ADR-0113: escapes with the descent off and on", () => {
  for (const s of WALL_SCENES) measure(s.group, s.name, (on) => wallScene(s, on));

  /** One civilian alone, set running from a danger 5 m behind it (`flee-far-way.test.ts`). */
  const runner = (sim: Simulation, pick: (e: Entity) => boolean, from: Vec3, k: number): Metrics => {
    const c = [...sim.world].find((e) => e.civilian && pick(e))!;
    for (const e of [...sim.world]) if (e.civilian && e !== c) sim.world.remove(e);
    const h = (k * Math.PI) / 4;
    Object.assign(c, { position: { ...from }, prevPosition: { ...from }, velocity: { x: 0, y: 0, z: 0 }, yaw: h });
    const danger = { x: from.x - Math.sin(h) * 5, y: from.y, z: from.z - Math.cos(h) * 5 };
    c.civilian!.crowd = { state: "fleeing", timer: 8, from: danger, call: null, scared: 0 };
    return watch(sim, [c.id], 5 * SIM_HZ, () => danger);
  };
  const fence = (tree: boolean) => (x: number, z: number, k: number) => (on: boolean) => {
    const sim = Simulation.create({ seed: 3, crowd: "low", fleeDescent: on });
    teleportPlayer(sim, ground(2382, 485), 0);
    for (let i = 0; i < 3 * SIM_HZ; i++) sim.step();
    if (tree) {
      for (const e of [...sim.world.with("solid")]) if (Math.hypot(e.position!.x - 2368.5, e.position!.z - 464.5) < 0.3) sim.world.remove(e);
      const at = ground(2366.5, 459.5);
      const ring = Array.from({ length: 8 }, (_, i) => ({ x: at.x + 0.7 * Math.cos(((i + 0.5) * Math.PI) / 4), z: at.z + 0.7 * Math.sin(((i + 0.5) * Math.PI) / 4) }));
      const trunk = makePrism(ring, at.y - 0.3, at.y + 3);
      sim.world.add({ id: 9300, position: at, prevPosition: at, yaw: 0, prevYaw: 0, pitch: 0, chunk: sim.player()!.chunk ?? "", seeThrough: true, solid: trunk.box, prisms: [trunk] });
    }
    return runner(sim, (e) => !e.vehicle, ground(x, z), k);
  };
  for (const [x, z, k] of [[2322, 437, 0], [2362, 449, 2], [2346, 445, 4], [2334, 437, 0]] as const) measure("flee-far-way", `fence (${x}; ${z}) k${k}`, fence(false)(x, z, k));
  measure("flee-far-way", "fence with a tree (2362; 449) k2", fence(true)(2362, 449, 2));
  for (const [x, z, k] of [[2519, 396, 5], [2519, 396, 6], [2519, 396, 7], [2519, 436, 0]] as const) {
    measure("flee-far-way", `W-3 hall (${x}; ${z}) k${k}`, (on) => {
      const sim = Simulation.create({ seed: 3, fleeDescent: on });
      teleportPlayer(sim, W3_CORE_BLIND_SPOT, 0);
      sim.step();
      sim.enqueue({ type: "accept-contract", kind: "sabotage" });
      for (let i = 0; i < 2 * SIM_HZ + 1; i++) sim.step();
      for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
      return runner(sim, (e) => !!e.staff, w3(x, 0, z), k);
    });
  }

  // The dead zone's stand-offs (`flee-dead-zone.test.ts`): 30 s with the player 2 m off.
  const standOff = (seed: number, chunks?: ReturnType<typeof bareChunk>, reputation?: Partial<ReputationState>, pick?: () => number) => (on: boolean) => {
    const id = pick?.();
    const sim = hostile(seed, chunks, reputation, chunks ? "high" : "off");
    sim.fleeDescent = on;
    const walker = passerbyOnDeptak(sim, 2, id === undefined ? undefined : (e) => e.id === id);
    return watch(sim, [walker.id], 1800, () => sim.player()!.position);
  };
  measure("flee-dead-zone", "seed 3", standOff(3));
  measure("flee-dead-zone", "seed 17", standOff(17));
  const DEPTAK = bareChunk(300, -84);
  // The first three walkers of the crowd routes in a calm game of seed 3, once the crowd is out (as the test finds them).
  let lanes: number[] | undefined;
  const laneWalker = (n: number) => (): number => {
    if (!lanes) {
      const sim = hostile(3, DEPTAK, {});
      passerbyOnDeptak(sim);
      lanes = [...sim.world].filter((e) => e.civilian && e.passerby?.lane && !e.interactable).map((e) => e.id).sort((a, b) => a - b);
    }
    return lanes[n]!;
  };
  for (const [tier, reputation] of [["hostile", { civilians: -60 }], ["wary", { civilians: -30 }]] as const) {
    for (const n of [0, 1, 2]) measure("flee-dead-zone", `crowd route walker ${n + 1}, ${tier}`, standOff(3, DEPTAK, reputation, laneWalker(n)));
  }

  // A shot on the deptak (`crowd.test.ts`): everyone who runs, from where the shot scared it.
  measure("crowd", "a shot on the deptak (seed 8)", (on) => {
    const sim = Simulation.create({ seed: 8, crowd: "high", fleeDescent: on });
    const deptak = ground(300, -84);
    teleportPlayer(sim, deptak, Math.PI / 2);
    run(sim, 2);
    sim.player()!.pitch = -0.6;
    sim.step(input({ fire: true }));
    run(sim, 2);
    teleportPlayer(sim, ground(266, -73), -Math.PI / 2);
    const near = [...sim.world].filter((e) => e.view?.kind === "crowd" && Math.hypot(e.position.x - deptak.x, e.position.z - deptak.z) < 15).map((e) => e.id);
    return watch(sim, near, 10 * SIM_HZ, (e) => (e.civilian?.crowd?.state === "fleeing" ? e.civilian.crowd.from : null));
  });

  // W-3's corridor S fight (`w3-corridor-steering.test.ts`): the technicians run from the shots; units after the first second.
  measure("w3-corridor-steering", "technicians in the fight", (on) => {
    const sim = Simulation.create({ seed: 3, fleeDescent: on });
    teleportPlayer(sim, W3_CORE_BLIND_SPOT, 0);
    sim.step();
    sim.enqueue({ type: "accept-contract", kind: "sabotage" });
    sim.step();
    const contract = sim.domain.contracts.active!;
    teleportPlayer(sim, w3(2555, 0, 402), Math.PI);
    sim.step();
    sim.step(input({ interact: true }));
    teleportPlayer(sim, w3(2552, 0, 405), -Math.PI / 2);
    const technicians = [...sim.world].filter((e) => e.staff).map((e) => e.id);
    const fire = () => input({ fire: aimAtNearest(sim, contract), aim: true });
    return watch(sim, technicians, 8 * SIM_HZ, (e) => (e.civilian?.crowd?.state === "fleeing" ? e.civilian.crowd.from : null), undefined, SIM_HZ, fire);
  });

  // The table to the console, and to the file `FLEE_AUDIT_OUT` names (a passing test's console may be cut).
  afterAll(async () => {
    const f = (m: Metrics) => `${m.moved} | ${m.jumps} | ${m.towards} | ${m.distance.toFixed(1)} | ${m.units.toFixed(0)} | ${m.ms.toFixed(2)}`;
    const lines = ["| grupa | scena | ruch wył. | skoki wył. | ku zagr. wył. | odl. wył. | jedn./krok wył. | ms/krok wył. | ruch wł. | skoki wł. | ku zagr. wł. | odl. wł. | jedn./krok wł. | ms/krok wł. |", "|---|---|---|---|---|---|---|---|---|---|---|---|---|---|"];
    for (const r of rows) lines.push(`| ${r.group} | ${r.scene} | ${f(r.off)} | ${f(r.on)} |`);
    const sum = (k: "off" | "on", m: "jumps" | "towards") => rows.reduce((s, r) => s + r[k][m], 0);
    lines.push(`| razem | ${rows.length} scen | | ${sum("off", "jumps")} | ${sum("off", "towards")} | | | | | ${sum("on", "jumps")} | ${sum("on", "towards")} | | | |`);
    const text = `${lines.join("\n")}\n`;
    host.console?.info(`\n[ADR-0113]\n${text}`);
    const out = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.FLEE_AUDIT_OUT;
    if (out) ((await import("node:fs" as string)) as { writeFileSync(path: string, data: string): void }).writeFileSync(out, text);
  });
});

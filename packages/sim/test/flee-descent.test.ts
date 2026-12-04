import { describe, expect, it } from "vitest";
import { CIVILIAN_FLEE_SPEED, type Entity, FLEE_DEAD_ZONE, FLEE_DESCENT, FLEE_RADIUS, SIM_HZ, Simulation, W3_CORE_BLIND_SPOT, stateHash, w3 } from "../src";
import { safetyWork } from "../src/systems/ai/flee-map";
import { steeringWork } from "../src/systems/ai/steering";
import { bareChunk } from "./fixtures/bare-chunk";
import { passerbyOnDeptak, residentNamed, setWalkerDown, teleportPlayer, watchStandOff } from "./helpers";

/**
 * The escape down the safety map (ADR-0113): the game's since the switch of 2.12, off only as an
 * emergency switch; either way a passer-by of a hostile street runs down the map of the player's
 * cell past the flee radius and stands in the dead zone, as with the probes. Stage 2: variant C's
 * way along the wall, and the cost of a threat on the move. The stages' measurement of every scene
 * is `audit/flee-descent.audit.ts`.
 */
const DEPTAK = bareChunk(300, -84);

/** A hostile street of game `seed`: the deptak's bare chunk, or with `null` the city. */
const hostile = (fleeDescent: boolean, seed = 3, bare: ReturnType<typeof bareChunk> | null = DEPTAK): Simulation => {
  const chunks = bare ?? undefined;
  const snap = Simulation.create({ seed, crowd: "high", ...(chunks ? { chunks } : {}) }).snapshot(null, "test", "");
  const sim = Simulation.fromSnapshot({ ...snap, domain: { ...snap.domain, reputation: { ...snap.domain.reputation, civilians: -60 } } }, undefined, "high", "high", chunks);
  sim.fleeDescent = fleeDescent;
  return sim;
};

const byId = (sim: Simulation, id: number): Entity => [...sim.world].find((e) => e.id === id)!;

/** Units of the steering's and the safety maps' work so far (`steeringWork`, `safetyWork`). */
const work = (sim: Simulation): number => steeringWork(sim.world) + safetyWork(sim.world);

/** W-3 corridor S fight's budget of the steering's work a step (`w3-corridor-steering.test.ts`). */
const UNITS_A_STEP = 1_150;

describe("the escape down the safety map (ADR-0113)", () => {
  it("is on by default (the switch of 2.12), and can be turned off", () => {
    expect(FLEE_DESCENT).toBe(true);
    expect(Simulation.create({ seed: 3, chunks: DEPTAK }).fleeDescent).toBe(true);
    expect(Simulation.create({ seed: 3, chunks: DEPTAK, fleeDescent: false }).fleeDescent).toBe(false);
  });

  // Not saved: a load used to turn it off whatever the game saved from or a new game had.
  it("a loaded game has it as a new game has, or as it is given", () => {
    const snap = Simulation.create({ seed: 3, chunks: DEPTAK, fleeDescent: true }).snapshot(null, "test", "");
    expect(Simulation.fromSnapshot(snap, undefined, "off", "off", DEPTAK).fleeDescent).toBe(FLEE_DESCENT);
    expect(Simulation.fromSnapshot(snap, undefined, "off", "off", DEPTAK, true).fleeDescent).toBe(true);
    expect(Simulation.fromSnapshot(snap, undefined, "off", "off", DEPTAK, false).fleeDescent).toBe(false);
  });

  it.each([false, true])("runs a passer-by past the flee radius and stands it in the dead zone (descent %s)", (on) => {
    const sim = hostile(on);
    const walker = passerbyOnDeptak(sim);
    const before = safetyWork(sim.world);
    const w = watchStandOff(sim, walker.id, 600);
    expect(w.flips).toBeLessThanOrEqual(2);
    expect(w.min).toBeGreaterThanOrEqual(FLEE_RADIUS);
    expect(w.max).toBeLessThanOrEqual(FLEE_RADIUS + FLEE_DEAD_ZONE);
    // Down the map only with the flag: the probes make no map in the open.
    expect(safetyWork(sim.world) > before).toBe(on);
  });

  // Variant C (stage 2): a technician of W-3 set running from a shot 5 m east of it, in a corridor
  // whose only way out leads past the shot. Stage 1's map stood it where it was (5 s, 5 m off), the
  // probes swung it on the spot (204 jumps, 159 steps towards the shot). Along the wall to the end
  // of the corridor, and there it stands, its back to the wall.
  it("with no way down the map away from the threat, runs along the wall to the end of the road and stands there", () => {
    const sim = Simulation.create({ seed: 3, fleeDescent: true });
    teleportPlayer(sim, W3_CORE_BLIND_SPOT, 0);
    sim.step();
    sim.enqueue({ type: "accept-contract", kind: "sabotage" });
    for (let i = 0; i < 2 * SIM_HZ + 1; i++) sim.step();
    for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
    const c = [...sim.world].find((e) => !!e.staff)!;
    for (const e of [...sim.world]) if (e.civilian && e !== c) sim.world.remove(e);
    const from = w3(2519, 0, 396);
    Object.assign(c, { position: { ...from }, prevPosition: { ...from }, velocity: { x: 0, y: 0, z: 0 }, yaw: -Math.PI / 2 });
    const danger = { x: from.x + 5, y: from.y, z: from.z };
    c.civilian!.crowd = { state: "fleeing", timer: 8, from: danger, call: null, scared: 0 };
    let [towards, jumps, moved, last] = [0, 0, 0, null as number | null];
    for (let i = 0; i < 5 * SIM_HZ; i++) {
      sim.step();
      const v = c.velocity!;
      if (Math.hypot(v.x, v.z) < 0.05) continue;
      moved++;
      if (v.x * (c.position.x - danger.x) + v.z * (c.position.z - danger.z) < 0) towards++;
      if (last !== null && Math.abs(Math.atan2(Math.sin(c.yaw - last), Math.cos(c.yaw - last))) > 0.4) jumps++;
      last = c.yaw;
    }
    expect(Math.hypot(c.position.x - from.x, c.position.z - from.z)).toBeGreaterThan(4);
    expect(towards).toBe(0);
    expect(jumps).toBeLessThanOrEqual(1);
    // Most of the 5 s it stands at the end: it does not run on the spot.
    expect(moved).toBeLessThan(3 * SIM_HZ);
    expect(c.velocity).toEqual({ x: 0, y: 0, z: 0 });
  });

  // G-883 with the descent: the docker of W-3's yard, saved by key (the crowd is not saved), runs
  // from the player on a hostile street, and the game is saved mid-escape. Its fear is the street's
  // opinion, which a save keeps, not the crowd's (`calmForSave` does not calm it). Its path is not
  // saved, so a load plans it anew: the loaded game may run otherwise than the one saved from, but
  // two loads of the same save run the same, step by step.
  it("saved mid-escape, two loads of the save run the same (G-883)", () => {
    const city = Simulation.create({ seed: 3 });
    teleportPlayer(city, w3(2561, 0, 449.4), Math.PI / 2);
    for (let i = 0; i < 5; i++) city.step();
    const start = city.snapshot(null, "test", "");
    const sim = Simulation.fromSnapshot({ ...start, domain: { ...start.domain, reputation: { ...start.domain.reputation, civilians: -60 } } }, undefined, "off", "off", undefined, true);
    const docker = (s: Simulation): Entity => [...s.world].find((e) => e.key === "doker")!;
    for (let i = 0; i < SIM_HZ / 2; i++) sim.step();
    const v = docker(sim).velocity!;
    expect(Math.hypot(v.x, v.z)).toBeGreaterThan(0.9 * CIVILIAN_FLEE_SPEED);
    sim.calmForSave();
    const save = JSON.stringify(sim.snapshot(null, "mid", ""));
    const runs = [0, 1].map(() => {
      const loaded = Simulation.fromSnapshot(JSON.parse(save), undefined, "off", "off", undefined, true);
      const before = safetyWork(loaded.world);
      const path: string[] = [];
      for (let i = 0; i < 3 * SIM_HZ; i++) {
        loaded.step();
        const p = docker(loaded).position;
        path.push(`${p.x},${p.z}`);
      }
      // Down the map, and out past the flee radius.
      expect(safetyWork(loaded.world)).toBeGreaterThan(before);
      const p = loaded.player()!.position;
      const end = docker(loaded).position;
      expect(Math.hypot(end.x - p.x, end.z - p.z)).toBeGreaterThan(FLEE_RADIUS);
      return { path, hash: stateHash(loaded.snapshot(null, "end", "")) };
    });
    expect(runs[1]).toEqual(runs[0]);
  });

  // Stage 2's cost: chased up the blind alley of seed 11 at 6 m/s, the player stopping 1 m off.
  // Stage 1's map of the near window, a whole one for each cell the player stepped into: 4,662
  // units a step; the probes 658.
  it("chased by the player, costs less a step than W-3 corridor's budget", () => {
    const sim = hostile(true, 11, null);
    const walker = passerbyOnDeptak(sim, 2, (e) => e.id === residentNamed(sim, 1002001));
    if (Math.hypot(walker.position.x - 312.8, walker.position.z + 99.89) > 1e-6) setWalkerDown(sim, walker, 312.8, -99.89);
    const at = byId(sim, walker.id).position;
    teleportPlayer(sim, { x: at.x, y: at.y, z: at.z - 2 });
    const w0 = work(sim);
    for (let i = 0; i < 300; i++) {
      sim.step();
      const p = sim.player()!.position;
      const e = byId(sim, walker.id);
      const d = Math.hypot(e.position.x - p.x, e.position.z - p.z);
      if (d <= 1) continue;
      const s = Math.min(6 / SIM_HZ, d - 1);
      teleportPlayer(sim, { x: p.x + ((e.position.x - p.x) / d) * s, y: p.y, z: p.z + ((e.position.z - p.z) / d) * s });
    }
    expect((work(sim) - w0) / 300).toBeLessThan(UNITS_A_STEP);
  });
});

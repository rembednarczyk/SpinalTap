import { type DomainState, type HeatState, type SaveSnapshot, type Vec3, hm, quickhacksFor } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { patrolBeats } from "../src/world/police-patrol";
import { lanePose } from "../src/world/traffic";
import { DRONE_HITS, DRONE_HOVER, DRONE_RADIUS, DRONE_SIDE, droneGoal, flyToward, shotThroughDrone } from "../src/world/scout-drones";
import { hackTargetKind } from "../src/systems/scanner-system";
import { arm, input, run, teleportPlayer } from "./helpers";

/*
 * Tessen's scout drones (ADR-0116 stage 7b), on Grafa on the Nabrzeże: at the hunt's level 3 two drones fly in
 * and hang over her, one on each side; seeing her, they keep Tessen in contact, so the hunt has where she is;
 * three hits of hers bring one down, and so does a short circuit; under 3 they fly off. Traffic and crowd off.
 */

const GRAFA = TRAFFIC_ROUTES[patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Emanuela Grafa")!.route]!;

let morning: SaveSnapshot | null = null;
const tenOClock = (): SaveSnapshot => {
  if (morning) return morning;
  const base = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  base.enqueue({ type: "wait", minutes: (hm(10) - Math.floor((base.clock.seconds % 86400) / 60) + 1440) % 1440 });
  base.step();
  return (morning = base.snapshot(null, "test", ""));
};
const load = (): Simulation => Simulation.fromSnapshot(JSON.parse(JSON.stringify(tenOClock())) as SaveSnapshot, undefined, "off", "off");
const onGrafa = (s: number, aside = 7): Vec3 => {
  const p = lanePose(GRAFA, s, aside);
  return ground(p.x, p.z, 0.05);
};
const holder = (sim: Simulation): { domain: DomainState } => (sim as unknown as { holder: { domain: DomainState } }).holder;
const setHeat = (sim: Simulation, heat: HeatState): void => {
  holder(sim).domain = { ...holder(sim).domain, heat };
};
const tessen = (level: HeatState["level"], at: Vec3, searching = false): HeatState => ({ level, faction: "tessen", searching, lastKnown: at, searchLeft: 40, cooldown: 0 });
type Drone = Entity & { scoutDrone: NonNullable<Entity["scoutDrone"]> };
const drones = (sim: Simulation): Drone[] => [...sim.world.with("scoutDrone")] as Drone[];
const flat = (a: Vec3, b: Vec3): number => Math.hypot(a.x - b.x, a.z - b.z);
const SECOND = 60;

/** She on foot by Grafa at `s`, Tessen at `level` with contact where she is. */
const hunted = (level: HeatState["level"], s = 200): Simulation => {
  const sim = load();
  teleportPlayer(sim, onGrafa(s));
  setHeat(sim, tessen(level, onGrafa(s)));
  return sim;
};

describe("Tessen's scout drones (ADR-0116 stage 7b)", () => {
  it("rules: over her on its side at the hover, at the cruise height while far; a line within the radius hits", () => {
    const her = { x: 10, y: 2, z: 20 };
    expect(droneGoal(0, her, { x: 5, y: 12, z: 20 })).toEqual({ x: 10 - DRONE_SIDE, y: 2 + DRONE_HOVER, z: 20 });
    expect(droneGoal(1, her, { x: 15, y: 12, z: 20 }).x).toBe(10 + DRONE_SIDE);
    expect(droneGoal(1, her, { x: 200, y: 12, z: 20 }).y).toBeGreaterThan(2 + DRONE_HOVER);
    expect(flyToward({ x: 0, y: 0, z: 0 }, { x: 100, y: 0, z: 0 }, 1).x).toBe(25);
    const at = { x: 0, y: 10, z: 0 };
    expect(shotThroughDrone(at, { x: 0, y: 1.5, z: -10 }, { x: 0, y: 18.5, z: 10 })).toBe(true);
    expect(shotThroughDrone(at, { x: -10, y: 10 + DRONE_RADIUS * 0.9, z: 0 }, { x: 10, y: 10 + DRONE_RADIUS * 0.9, z: 0 })).toBe(true);
    expect(shotThroughDrone(at, { x: -10, y: 10 + DRONE_RADIUS * 1.5, z: 0 }, { x: 10, y: 10 + DRONE_RADIUS * 1.5, z: 0 })).toBe(false);
    // Short of it: the line stopped before the drone.
    expect(shotThroughDrone(at, { x: 0, y: 1.5, z: -10 }, { x: 0, y: 5.75, z: -5 })).toBe(false);
  });

  it("level 3: two drones fly in from afar and hang over her, 10 m up and 5 m to each side; none at level 2", () => {
    const sim = hunted(3);
    const her = sim.player()!.position;
    run(sim, 1);
    expect(drones(sim).map((d) => Math.round(flat(d.position, her)))).toEqual([250, 250]);
    run(sim, 12 * SECOND);
    const over = drones(sim).sort((a, b) => a.scoutDrone.rank - b.scoutDrone.rank);
    expect(over.map((d) => d.scoutDrone.rank)).toEqual([0, 1]);
    for (const d of over) {
      expect(flat(d.position, her)).toBeCloseTo(DRONE_SIDE, 1);
      expect(Math.abs(d.position.y - her.y - DRONE_HOVER)).toBeLessThan(0.1);
      expect(d.view).toEqual({ kind: "drone" });
    }
    const two = hunted(2);
    run(two, 2 * SECOND);
    expect(drones(two)).toHaveLength(0);
  });

  it("they see her and keep Tessen in contact where she goes; with them gone, the search goes on", () => {
    const sim = hunted(3);
    run(sim, 1);
    // Nobody of Tessen's sees her yet: the search starts.
    expect(sim.domain.heat.searching).toBe(true);
    run(sim, 12 * SECOND);
    expect(sim.domain.heat).toMatchObject({ level: 3, searching: false });
    // She goes 30 m down the street: the drones follow, and the hunt knows where she is.
    teleportPlayer(sim, onGrafa(230));
    run(sim, 3 * SECOND);
    expect(sim.domain.heat.searching).toBe(false);
    expect(flat(sim.domain.heat.lastKnown!, onGrafa(230))).toBeLessThan(0.5);
    const without = hunted(3);
    for (let i = 0; i < 12 * SECOND; i++) {
      for (const d of drones(without)) without.world.remove(d);
      run(without, 1);
    }
    expect(without.domain.heat).toMatchObject({ level: 3, searching: true });
  });

  it("her shots bring one down: it falls and is gone, the other stays, and no other comes for a minute", () => {
    const sim = arm(hunted(3));
    run(sim, 12 * SECOND);
    const [target] = drones(sim).filter((d) => d.scoutDrone.rank === 0);
    const p = sim.player()!;
    const [dx, dy, dz] = [target!.position.x - p.position.x, target!.position.y - (p.position.y + 1.5), target!.position.z - p.position.z];
    teleportPlayer(sim, p.position, Math.atan2(dx, dz), -Math.atan2(dy, Math.hypot(dx, dz)));
    let steps = 0;
    while (target!.scoutDrone.falling === 0 && steps++ < 3 * SECOND) run(sim, 1, input({ fire: true, aim: true }));
    expect(target!.scoutDrone.hits).toBeGreaterThanOrEqual(DRONE_HITS);
    run(sim, 2 * SECOND);
    expect(sim.world.has(target!)).toBe(false);
    expect(drones(sim).map((d) => d.scoutDrone.rank)).toEqual([1]);
    // Tessen's crews shoot back: she is kept alive to see that no other drone comes yet.
    for (let t = 0; t < 8; t++) {
      sim.player()!.health = { current: 100, max: 100 };
      run(sim, SECOND);
    }
    expect(drones(sim).map((d) => d.scoutDrone.rank)).toEqual([1]);
  });

  it("a drone is a device to her scanner, and a short circuit brings it down", () => {
    const sim = hunted(3);
    run(sim, 1);
    const [d] = drones(sim);
    expect(hackTargetKind(d!)).toBe("device");
    expect(quickhacksFor("device")).toContain("short_circuit");
    d!.device!.broken = 15;
    run(sim, 2 * SECOND);
    expect(sim.world.has(d!)).toBe(false);
    expect(drones(sim)).toHaveLength(1);
  });

  it("the level drops: they fly off and are gone; a game loaded at level 3 has them come in again", () => {
    const sim = hunted(3);
    run(sim, 12 * SECOND);
    const save = sim.snapshot(null, "test", "");
    // Not saved: the save holds as many entities with them as with them gone.
    const kept = drones(sim);
    for (const d of kept) sim.world.remove(d);
    expect(save.entities).toHaveLength(sim.snapshot(null, "test", "").entities.length);
    for (const d of kept) sim.world.add(d);
    setHeat(sim, tessen(2, sim.player()!.position));
    run(sim, 12 * SECOND);
    expect(drones(sim)).toHaveLength(0);
    const loaded = Simulation.fromSnapshot(JSON.parse(JSON.stringify(save)) as SaveSnapshot, undefined, "off", "off");
    expect(drones(loaded)).toHaveLength(0);
    run(loaded, 1);
    expect(drones(loaded).map((d) => Math.round(flat(d.position, loaded.player()!.position)))).toEqual([250, 250]);
  });
});

import { type DomainState, type HeatState, type SaveSnapshot, type Vec3, hm, quickhacksFor } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground, stateHash, type Entity } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { patrolBeats } from "../src/world/police-patrol";
import { lanePose } from "../src/world/traffic";
import { scoutBack, scoutsOut } from "../src/world/scout-drones";
import { hackTargetKind } from "../src/systems/scanner-system";
import { input, run, teleportPlayer } from "./helpers";

/*
 * Quickhacks on Tessen's scout drones (ADR-0116 stage 7c), on Grafa on the Nabrzeże at the hunt's level 3: a drone
 * is a target of its own kind (`drone`: ping and short circuit, no distraction), only while it flies, and an upload
 * into one is saved by its rank, so a game saved mid-upload runs on as the saved one. Traffic and crowd off.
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
const reload = (s: SaveSnapshot): Simulation => Simulation.fromSnapshot(JSON.parse(JSON.stringify(s)) as SaveSnapshot, undefined, "off", "off");
const onGrafa = (s: number): Vec3 => {
  const p = lanePose(GRAFA, s, 7);
  return ground(p.x, p.z, 0.05);
};
const holder = (sim: Simulation): { domain: DomainState } => (sim as unknown as { holder: { domain: DomainState } }).holder;
const tessen = (at: Vec3): HeatState => ({ level: 3, faction: "tessen", searching: false, lastKnown: at, searchLeft: 40, cooldown: 0 });
type Drone = Entity & { scoutDrone: NonNullable<Entity["scoutDrone"]> };
const drones = (sim: Simulation): Drone[] => [...sim.world.with("scoutDrone")] as Drone[];
const rank0 = (sim: Simulation): Drone => drones(sim).find((d) => d.scoutDrone.rank === 0 && d.scoutDrone.falling === 0)!;
const SECOND = 60;
const SCAN = input({ scan: true });

/** She at Grafa 200, Tessen at level 3, both drones over her after 12 s, her eyes on drone 0. */
const overHer = (): Simulation => {
  const sim = reload(tenOClock());
  teleportPlayer(sim, onGrafa(200));
  holder(sim).domain = { ...holder(sim).domain, heat: tessen(onGrafa(200)) };
  run(sim, 12 * SECOND);
  const p = sim.player()!;
  const at = rank0(sim).position;
  const [dx, dy, dz] = [at.x - p.position.x, at.y - (p.position.y + 1.5), at.z - p.position.z];
  teleportPlayer(sim, p.position, Math.atan2(dx, dz), -Math.atan2(dy, Math.hypot(dx, dz)));
  return sim;
};

/** Both runs stepped together with the scanner held: the first step (1-based) where they part, null when they never do. */
const firstDivergence = (a: Simulation, b: Simulation, steps: number): number | null => {
  for (let i = 1; i <= steps; i++) {
    a.step(SCAN);
    b.step(SCAN);
    if (stateHash(a.snapshot(null, "t", "")) !== stateHash(b.snapshot(null, "t", ""))) return i;
  }
  return null;
};

describe("quickhacks on Tessen's scout drones (ADR-0116 stage 7c)", () => {
  it("a drone is a target of its own kind: ping and short circuit, no distraction; the other kinds keep their lists", () => {
    expect(quickhacksFor("drone")).toEqual(["ping", "short_circuit"]);
    expect(quickhacksFor("device")).toEqual(["ping", "distract", "short_circuit"]);
    expect(quickhacksFor("camera")).toEqual(["ping", "reboot_optics"]);
    expect(quickhacksFor("person")).toEqual(["ping", "reboot_optics", "cripple_movement", "short_circuit"]);
  });

  it("only a flying drone is a target: a falling one and a leaving one are not", () => {
    const sim = overHer();
    const d = rank0(sim);
    expect(hackTargetKind(d)).toBe("drone");
    d.scoutDrone.falling = 0.5;
    expect(hackTargetKind(d)).toBeNull();
    d.scoutDrone.falling = 0;
    d.scoutDrone.leaving = true;
    expect(hackTargetKind(d)).toBeNull();
  });

  it("the scanner's slot 2 on a drone shorts it and brings it down; slot 3 starts nothing", () => {
    const sim = overHer();
    const d = rank0(sim);
    sim.step(SCAN);
    sim.step(input({ scan: true, quickhack: 3 }));
    expect(sim.domain.netrun.upload).toBeNull();
    sim.step(input({ scan: true, quickhack: 2 }));
    expect(sim.domain.netrun.upload).toMatchObject({ hackId: "short_circuit", target: "scout:0" });
    run(sim, 3 * SECOND, SCAN);
    expect(d.scoutDrone.falling).toBeGreaterThan(0);
    expect(scoutsOut(sim.domain.flags).map((s) => s.rank)).toEqual([1]);
    expect(scoutBack(sim.domain.flags, 0).back).toBeGreaterThan(sim.tick);
  });

  it("saved and loaded mid-upload into a drone: the loaded game runs on as the saved one, and the drone comes down in both", () => {
    const sim = overHer();
    sim.step(SCAN);
    sim.step(input({ scan: true, quickhack: 2 }));
    run(sim, 20, SCAN);
    expect(sim.domain.netrun.upload).toMatchObject({ hackId: "short_circuit", target: "scout:0" });
    const loaded = reload(sim.snapshot(null, "test", ""));
    expect(firstDivergence(sim, loaded, 3 * SECOND)).toBeNull();
    for (const x of [sim, loaded]) {
      expect(scoutsOut(x.domain.flags).map((s) => s.rank)).toEqual([1]);
      expect(scoutBack(x.domain.flags, 0).back).toBeGreaterThan(x.tick);
    }
  });
});

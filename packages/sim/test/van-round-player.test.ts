import { type SaveSnapshot, hm } from "@seki/core";
import { expect, it } from "vitest";
import { type Entity, Simulation, ground } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { SIM_DT } from "../src/step-rate";
import { CIVIL } from "../src/world/driver-profile";
import { halfSize, lanePose } from "../src/world/traffic";
import { teleportPlayer } from "./helpers";

/*
 * A delivery van going round the player on a pedestrian street reads what stands there (G-2285): between the planters and the
 * bollards it waits for her, where the street is free it goes round.
 */

type V = Entity & { vehicle: NonNullable<Entity["vehicle"]> };
const HALF = halfSize("delivery");

let base: SaveSnapshot | null = null;
const at8 = (): SaveSnapshot => {
  if (base) return base;
  const sim = Simulation.create({ seed: 1, crowd: "off", traffic: "off" });
  sim.enqueue({ type: "wait", minutes: (hm(8) - Math.floor((sim.clock.seconds % 86400) / 60) + 1440) % 1440 });
  sim.step();
  return (base = sim.snapshot(null, "t", "") as SaveSnapshot);
};

/** The street at 8:00 with one van on it, alone, standing at `s` of its lane held up by the player `ahead` m before it, `off` m to its right. */
const stood = (lane: number, s: number, ahead: number, off: number): { sim: Simulation; van: V } => {
  const sim = Simulation.fromSnapshot(JSON.parse(JSON.stringify(at8())) as SaveSnapshot, undefined, "off", "high");
  const p = lanePose(TRAFFIC_ROUTES[lane]!, s);
  teleportPlayer(sim, ground(p.x, p.z), 0);
  let van: V | undefined;
  for (let k = 0; k < 20 / SIM_DT && !van; k++) {
    sim.step();
    van = [...sim.world].find((e): e is V => e.vehicle !== undefined && !e.vehicle.patrol);
  }
  if (!van) throw new Error("no vehicle to drive");
  const r = TRAFFIC_ROUTES[lane]!;
  const q = lanePose(r, s);
  for (const e of [...sim.world]) if (e.vehicle && e !== van) sim.world.remove(e);
  Object.assign(van.vehicle, { route: lane, index: 0, s, v: 0, aside: 0, blocked: 3, horn: 5, panic: null, damage: 0, guest: true, driver: CIVIL, bend: null, half: HALF });
  van.position = van.prevPosition = ground(q.x, q.z);
  van.yaw = van.prevYaw = q.yaw;
  teleportPlayer(sim, ground(q.x + q.tx * ahead + q.tz * off, q.z + q.tz * ahead - q.tx * off), q.yaw + Math.PI);
  return { sim, van };
};

/** How far aside the van is a few steps on, she standing `off` m to the right of its line 4.5 m before it (m). */
const aside = (id: string, s: number, off: number): number => {
  const { sim, van } = stood(TRAFFIC_ROUTES.findIndex((r) => r.id === id), s, 4.5, off);
  for (let k = 0; k < 6; k++) sim.step();
  return van.vehicle.aside;
};
const PODWALE = "Podwale#stare-miasto-1-1.14:d";

it("waits for her where what stands on the street leaves no way round, and goes round on the side that is free", () => {
  expect(TRAFFIC_ROUTES.find((r) => r.id === PODWALE)!.use).toBe("deliveries");
  expect(aside(PODWALE, 156, 0)).toBe(0);
  expect(aside(PODWALE, 160, 0.6)).toBe(0);
  expect(aside(PODWALE, 164, 0)).toBeGreaterThan(0.05);
});

it("goes round her where the street is free", () => {
  expect(aside("Walerego Wróblewskiego#krakowskie-2-0.4:d", 36, 0.6)).toBeLessThan(-0.05);
});

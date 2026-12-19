import { describe, expect, it } from "vitest";
import { hm } from "@seki/core";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES, TRAFFIC_ROWS } from "../src/content/traffic";
import { lanePose, timetable, vehicleCount, vehicleId, vehiclePlan } from "../src/world/traffic";
import { teleportPlayer } from "./helpers";

/**
 * A vehicle does not come onto the street where its body would meet that of one beside it going its way before it
 * could stop (G-1648). At Rondo Cybulskiego, Mełgiewska's lane 1 off the roundabout turns sharply left 5 m on from where
 * a car came at 11 m/s, beside a car of Grafa's lane 0 crawling past the corner: its body turns at once with its lane,
 * its tail swung into the other's front, and it could not stop in 4 m. Appearing, it read such bodies of oncoming
 * vehicles only (G-744), and the centre lines of those beside it (`crowded`), which never come close there.
 *
 * The scene is built: the lane-1 car is kept off the street until its timetable is due just short of where it came, and
 * a car waits on Grafa's lane where the other was then, to crawl on as it did (seed 4, 14.7 s into the morning rush).
 */
type V = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

const routeOf = (prefix: string, end: string): number => TRAFFIC_ROWS.findIndex((r) => r.id.startsWith(prefix) && r.id.endsWith(end));
const OFF = routeOf("Rondo Porucznika Henryka Cybulskiego#nabrzeze-1-0.6:1>", ">Mełgiewska#nabrzeze-0-1.3:1");
const GRAFA = routeOf("Emanuela Grafa#nabrzeze-0-0.6:0>", ">Mełgiewska#nabrzeze-0-1.3:0");
/** Where the car came onto lane 1, and where the car of Grafa's lane was beside it then (m along each). */
const CAME = 47;
const BESIDE = 226.4;
/** Seki 45 m south-west of the roundabout's way in, looking away from it. */
const HER = { x: 2500, z: 230 };

/** Overlap of two vehicles' footprints (separating axes on the two rectangles). */
const overlap = (a: V, b: V): boolean => {
  const boxes = [a, b].map((v) => ({ x: v.position.x, z: v.position.z, yaw: v.yaw, ...v.vehicle.half }));
  for (const axis of boxes.flatMap((o) => [o.yaw, o.yaw + Math.PI / 2])) {
    const [ax, az] = [Math.sin(axis), Math.cos(axis)];
    const [p, q] = boxes.map((o) => {
      const c = o.x * ax + o.z * az;
      const r = o.l * Math.abs(Math.sin(o.yaw) * ax + Math.cos(o.yaw) * az) + o.w * Math.abs(Math.cos(o.yaw) * ax - Math.sin(o.yaw) * az);
      return [c - r, c + r] as const;
    });
    if (p![1] < q![0] || q![1] < p![0]) return false;
  }
  return true;
};

describe("a vehicle appearing beside one going its way (G-1648)", () => {
  it("does not come where its body turning with its lane meets the other's before it could stop: it comes once clear", () => {
    expect(OFF, "Mełgiewska's lane 1 off the roundabout").toBeGreaterThanOrEqual(0);
    expect(GRAFA, "Grafa's lane 0 on to Mełgiewska").toBeGreaterThanOrEqual(0);
    const sim = Simulation.create({ seed: 4, crowd: "off", traffic: "high" });
    const now = Math.floor((sim.clock.seconds % 86400) / 60);
    sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
    sim.step();
    teleportPlayer(sim, ground(HER.x, HER.z), Math.PI + 0.6);
    for (let i = 0; i < 12; i++) sim.step();
    const count = vehicleCount(sim.seed, OFF, "high", sim.clock);
    const due = (k: number) => timetable(vehiclePlan(sim.seed, OFF, k), sim.clock).s;
    // Of lane 1's cars, the one due at CAME soonest; the other one the hour's count keeps on Grafa's lane.
    const k = Array.from({ length: count }, (_, i) => i).sort((p, q) => ((CAME - due(p) + 1e4) % 1e4) - ((CAME - due(q) + 1e4) % 1e4))[0]!;
    const id = vehicleId(OFF, k);
    const keep = vehicleCount(sim.seed, GRAFA, "high", sim.clock);
    const a = [...sim.world].find((e): e is V => e.vehicle !== undefined && !e.vehicle.patrol && e.vehicle.index < keep)!;
    const holdOut = (...kept: unknown[]) => {
      for (const e of [...sim.world]) if (e.vehicle !== undefined && !kept.includes(e) && !kept.includes(e.id)) sim.world.remove(e);
    };
    // It waits there (a guest keeps no timetable, a fright stops it), then crawls on at 2.2 m/s as the other did.
    const at = lanePose(TRAFFIC_ROUTES[GRAFA]!, BESIDE);
    Object.assign(a.vehicle, { route: GRAFA, s: BESIDE, v: 0, aside: 0, guest: true, panic: { kind: "stop", left: 1e6 } });
    [a.position, a.yaw] = [{ ...a.position, x: at.x, z: at.z }, at.yaw];
    for (let i = 0; i < 60 * 60 && (CAME - due(k) + 1e4) % 1e4 > 1.5; i++) {
      holdOut(a);
      sim.step();
    }
    expect(CAME - due(k), "lane 1's car due just short of where it came").toBeLessThanOrEqual(1.5);
    expect(sim.world.has(a), "the car on Grafa's lane").toBe(true);
    Object.assign(a.vehicle, { v: 2.2, panic: null });
    const met: string[] = [];
    let came = false;
    for (let i = 0; i < 180; i++) {
      holdOut(a, id);
      sim.step();
      const c = [...sim.world].find((e): e is V => e.id === id && e.vehicle !== undefined);
      came ||= c !== undefined;
      if (c && overlap(a, c)) met.push(`${i}: s ${c.vehicle.s.toFixed(2)} v ${c.vehicle.v.toFixed(2)}`);
    }
    expect(met, "steps lane 1's car stood in the other").toEqual([]);
    expect(came, "lane 1's car came once past the other").toBe(true);
  });
});

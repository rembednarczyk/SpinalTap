import { describe, expect, it } from "vitest";
import { hm, vehicleSpec } from "@seki/core";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { lanePose, timetable, vehicleCount, vehiclePlan } from "../src/world/traffic";
import { nextCarId } from "../src/world/vehicle/saved-cars";
import { carAt, teleportPlayer } from "./helpers";

/**
 * A vehicle jumping back onto its timetable lands only where it may drive on at its speed L: nothing stands within s0 and
 * its reaction's and braking way L·T + L²/(2b) ahead (Gipps's gap, art. 19 ust. 2 pkt 3 PoRD, ADR-0133 P2b, G-1849).
 * Read off the braking way alone it landed within its reaction's way of the vehicle ahead and braked hard at once; the same
 * check holds a vehicle appearing (`admit`) short of a body or a car with physics. Each place it is read against, the one
 * ahead of its lane, the player's body and her car, stands half a metre inside the gap (it does not land) and then half a
 * metre outside it (it lands), the scene built round seed 3's morning (as `traffic-resync-landing`).
 */

type V = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

/** The traffic's numbers (`traffic-system.ts`, `traffic-headway.ts`): the gaps at rest, braking and the reaction. */
const FOLLOW_GAP = 2.2;
const STOP_GAP = 1.2;
const BRAKE = 6;
const T = 1;
/** Over RESYNC (40 m) behind its timetable: it jumps on its next step where nothing holds it back. */
const LAG = 45;
/** Further than a vehicle drives in a step: a jump back onto the timetable (m). */
const JUMP = 5;
/** Steps each side of the gap is watched for. */
const STEPS = 30;

const stopWay = (l: number): number => l * T + (l * l) / (2 * BRAKE);

const rush = (): Simulation => {
  const sim = Simulation.create({ seed: 3, crowd: "off", traffic: "high" });
  const now = Math.floor((sim.clock.seconds % 86400) / 60);
  sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
  sim.step();
  teleportPlayer(sim, ground(820, 352), 0);
  for (let i = 0; i < 12; i++) sim.step();
  return sim;
};

describe("a vehicle landing on its timetable keeps Gipps's gap to what stands ahead (G-1849, ADR-0133 P2b)", () => {
  it("lands only past s0 and its reaction's and braking way of the vehicle ahead, the player and her car, and drives on unbraked", () => {
    const sim = rush();
    const tt = (e: V) => timetable(vehiclePlan(sim.seed, e.vehicle.route, e.vehicle.index), sim.clock);
    const all = () => [...sim.world].filter((e): e is V => e.vehicle !== undefined);
    // The fastest of a long lane with room before and after its timetable's place.
    const v = all()
      .filter((e) => !e.vehicle.patrol && !e.vehicle.guest && e.view?.kind === "vehicle" && e.view.model !== "trolleybus")
      .filter((e) => {
        const lane = TRAFFIC_ROUTES[e.vehicle.route]!;
        const s = tt(e).s;
        return !lane.ring && !lane.ownWay && lane.length > 4 * LAG && s > LAG + 10 && s < lane.length - 120;
      })
      .sort((a, b) => tt(b).v - tt(a).v || a.id - b.id)[0]!;
    expect(v, "a vehicle of a long lane round the player").toBeDefined();
    const lane = TRAFFIC_ROUTES[v.vehicle.route]!;
    const count = vehicleCount(sim.seed, v.vehicle.route, "high", sim.clock);
    const o = all().find((e) => e !== v && !e.vehicle.patrol && e.vehicle.index < count)!;
    // Held `LAG` behind its timetable at its timetable's speed L (it lands at the less of its own and the timetable's).
    const hold = (): { at: number; l: number } => {
      const { s, v: l } = tt(v);
      const from = lanePose(lane, s - LAG);
      Object.assign(v.vehicle, { s: s - LAG, v: l, aside: 0, blocked: 0, panic: null });
      [v.position, v.yaw] = [{ ...v.position, x: from.x, z: from.z }, from.yaw];
      return { at: s + l / 60, l };
    };
    /** Where it would land, the obstacle put `ahead(l)` on from there each step; how many steps it jumped in `STEPS`. */
    const jumps = (put: (s: number) => void, keep: V[], ahead: (l: number) => number): { jumped: number; l: number } => {
      let [jumped, l] = [0, 0];
      for (let i = 0; i < STEPS && !jumped; i++) {
        for (const e of all()) if (!keep.includes(e)) sim.world.remove(e);
        const h = hold();
        l = h.l;
        put(h.at + ahead(l));
        const was = v.vehicle.s;
        sim.step();
        if (Math.abs(v.vehicle.s - was) > JUMP) jumped++;
      }
      return { jumped, l };
    };
    /** The player `side` m beside the lane `s` m along it (0: on it, looking along it; else looking straight off it). */
    const her = (s: number, side: number) => {
      const p = lanePose(lane, s);
      teleportPlayer(sim, ground(p.x + p.tz * side, p.z - p.tx * side), side === 0 ? p.yaw : Math.atan2(p.tz, -p.tx));
    };
    expect(stopWay(tt(v).v), "a timetable fast enough for its reaction's way to matter").toBeGreaterThan(10);

    // The vehicle ahead of its lane, standing (a guest keeps no timetable, a fright stops it): leaderAt's centre to centre.
    const leader = (s: number) => {
      const there = lanePose(lane, s);
      Object.assign(o.vehicle, { route: v.vehicle.route, s, v: 0, aside: 0, guest: true, panic: { kind: "stop", left: 1e6 } });
      [o.position, o.yaw] = [{ ...o.position, x: there.x, z: there.z }, there.yaw];
      her(s - 20, 6);
    };
    const toLeader = (l: number) => v.vehicle.half.l + o.vehicle.half.l + FOLLOW_GAP + stopWay(l);
    expect(jumps(leader, [v, o], (l) => toLeader(l) - 0.5).jumped, "within the gap behind the one ahead").toBe(0);
    const out = jumps(leader, [v, o], (l) => toLeader(l) + 0.5);
    expect(out.jumped, "past the gap behind the one ahead").toBe(1);
    // Landed, it brakes for the one stood ahead no harder than BRAKE over its first 0.5 s, Gipps's approach to one standing
    // (b·v/(v + b·T), some 4 m/s² here; `onItsWay` reads its body some 2 m nearer). Within its braking way alone it braked at
    // 9 m/s² from 12.5 m/s to 7 (G-1849).
    for (let i = 0; i < 30; i++) sim.step();
    expect(out.l - v.vehicle.v, "speed lost in 0.5 s after landing (m/s)").toBeLessThan(BRAKE * 0.5);
    sim.world.remove(o);

    // The player standing on its lane, her back to it: clearOfBodies' footprint and way ahead, her body's radius on.
    const r = sim.player()!.body!.radius;
    const toHer = (l: number) => v.vehicle.half.l + STOP_GAP + stopWay(l) + r;
    expect(jumps((s) => her(s, 0), [v], (l) => toHer(l) - 0.5).jumped, "within the gap before her").toBe(0);
    expect(jumps((s) => her(s, 0), [v], (l) => toHer(l) + 0.5).jumped, "past the gap before her").toBe(1);

    // Her car left standing along its lane, she beside it looking away: clearOfCars' way ahead and the car's half length.
    const ext = vehicleSpec("sedan").half.z;
    let car: Entity | null = null;
    const herCar = (s: number) => {
      const p = lanePose(lane, s);
      const g = ground(p.x, p.z);
      if (car) sim.world.remove(car);
      const state = carAt(sim, "sedan", g.x, g.z, p.yaw, g.y);
      const id = nextCarId(sim.world);
      car = sim.world.add({ id, position: g, prevPosition: g, yaw: p.yaw, prevYaw: p.yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car: state });
      her(s - 10, 6);
    };
    const toCar = (l: number) => v.vehicle.half.l + STOP_GAP + stopWay(l) + ext;
    expect(jumps(herCar, [v], (l) => toCar(l) - 0.5).jumped, "within the gap before her car").toBe(0);
    expect(jumps(herCar, [v], (l) => toCar(l) + 0.5).jumped, "past the gap before her car").toBe(1);
  });
});

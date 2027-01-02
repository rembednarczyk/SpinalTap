import { hm } from "@seki/core";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES, TRAFFIC_ROWS } from "../src/content/traffic";
import { placeEntity } from "../src/world/vehicle/world-car";
import { carAt, teleportPlayer } from "./helpers";

/** A minute of the traffic by a junction or a bend, as the traffic tests drive it (ADR-0055, G-006, G-744). */

type V = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

const vehicles = (sim: Simulation): V[] => [...sim.world].filter((e): e is V => e.vehicle !== undefined);

const corners = (v: V) => {
  const [fx, fz] = [Math.sin(v.yaw), Math.cos(v.yaw)];
  const { l, w } = v.vehicle.half;
  return [
    [1, 1],
    [1, -1],
    [-1, -1],
    [-1, 1],
  ].map(([a, b]) => [v.position.x + fx * l * a! + fz * w * b!, v.position.z + fz * l * a! - fx * w * b!] as const);
};

/** Do two vehicles' footprints overlap by more than 5 cm (separating axes)? */
const overlap = (a: V, b: V): boolean => {
  if (Math.hypot(a.position.x - b.position.x, a.position.z - b.position.z) > 12) return false;
  const [A, B] = [corners(a), corners(b)];
  for (const P of [A, B])
    for (let i = 0; i < 4; i++) {
      const [x1, z1] = P[i]!;
      const [x2, z2] = P[(i + 1) % 4]!;
      const [nx, nz] = [z2 - z1, x1 - x2];
      const pa = A.map(([x, z]) => x * nx + z * nz);
      const pb = B.map(([x, z]) => x * nx + z * nz);
      if (Math.max(...pa) < Math.min(...pb) + 0.05 || Math.max(...pb) < Math.min(...pa) + 0.05) return false;
    }
  return true;
};

/** The city at 8:00 with the player at `player` looking north, the morning rush on the streets round her. */
const rushAt = (seed: number, player: { readonly x: number; readonly z: number }): Simulation => {
  const sim = Simulation.create({ seed, crowd: "high" });
  const now = Math.floor((sim.clock.seconds % 86400) / 60);
  sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
  sim.step();
  teleportPlayer(sim, ground(player.x, player.z), 0);
  return sim;
};

/** A sedan of the player's left standing at `at`, a car with physics (ADR-0097) no traffic moves. */
const leaveCar = (sim: Simulation, at: { readonly x: number; readonly z: number; readonly yaw: number }): void => {
  const position = { x: at.x, y: 0, z: at.z };
  const car = carAt(sim, "sedan", at.x, at.z, at.yaw);
  const e = { id: 9_990_001 as Entity["id"], position, prevPosition: { ...position }, yaw: at.yaw, prevYaw: at.yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car } as Entity;
  placeEntity(sim.world.add(e) as Entity & { car: NonNullable<Entity["car"]> }, car);
};

/**
 * The morning rush as `drive` drives it, played on in pieces: `to(seconds)` steps it on to that
 * many seconds from the start and gives what `drive` gives for the run so far. Tests split one
 * run over several (G-1816) and keep it in memory between them.
 *
 * `held`: the same of the vehicles alone seen on a route whose id `of` picks, on whatever route they drive on from there and on
 * a lane's last 40 m too (a lane ending in view is where they stood, G-1597), and `longest` the most one stood at a stretch.
 * `left`: where a car of the player's is left standing (G-2375).
 */
export const driving = (seed: number, x: number, z: number, player: { readonly x: number; readonly z: number } = { x, z: z - 25 }, of?: (route: string) => boolean, left?: Parameters<typeof leaveCar>[1]) => {
  const sim = rushAt(seed, player);
  if (left) leaveCar(sim, left);
  const pairs = new Set<string>();
  let collisions = 0;
  let stacked = 0;
  let stood = 0;
  let t = 0;
  const each = new Map<V["id"], number>();
  const picked = new Set<V["id"]>();
  const run = new Map<V["id"], number>();
  const held = { stood: 0, longest: 0 };
  const hold = (v: V): void => {
    if (of!(TRAFFIC_ROWS[v.vehicle.route]!.id)) picked.add(v.id);
    const still = picked.has(v.id) && Math.abs(v.vehicle.v) < 0.1 && Math.hypot(v.position.x - x, v.position.z - z) <= 60;
    const n = still ? (run.get(v.id) ?? 0) + 1 : 0;
    run.set(v.id, n);
    held.stood += still ? 1 : 0;
    held.longest = Math.max(held.longest, n);
  };
  const to = (seconds: number) => {
    for (; t < seconds * 60; t++) {
      sim.step();
      const vs = vehicles(sim);
      const now = new Set<string>();
      for (let i = 0; i < vs.length; i++)
        for (let j = i + 1; j < vs.length; j++) {
          const [a, b] = [vs[i]!, vs[j]!];
          if (!overlap(a, b)) continue;
          const key = `${a.id}-${b.id}`;
          now.add(key);
          if (pairs.has(key)) continue;
          collisions++;
          // Stacked: two of one route at one place along it (a long route may also cross itself at a roundabout).
          if (a.vehicle.route === b.vehicle.route && Math.abs(a.vehicle.s - b.vehicle.s) < a.vehicle.half.l + b.vehicle.half.l + 1) stacked++;
        }
      pairs.clear();
      for (const k of now) pairs.add(k);
      if (of) vs.forEach(hold);
      for (const v of vs) {
        if (Math.hypot(v.position.x - x, v.position.z - z) > 60 || Math.abs(v.vehicle.v) >= 0.1) continue;
        if (v.vehicle.s >= TRAFFIC_ROUTES[v.vehicle.route]!.length - 40) continue;
        stood++;
        each.set(v.id, (each.get(v.id) ?? 0) + 1);
      }
    }
    return { collisions, stacked, stood: stood / 60, longest: Math.max(0, ...each.values()) / 60, held: { stood: held.stood / 60, longest: held.longest / 60 } };
  };
  return { to };
};

/**
 * A seed's minute of the morning rush at (x, z), in two tests of 30 s (G-1816: the minute went past 75% of the 20 s limit
 * on slow CI runners): the second goes on with the first's run, kept in memory, or plays the first 30 s itself when it runs
 * alone. Its steps and its count of the vehicles meeting are the minute's as one test. `halvesOf` gives the tests' cases.
 */
export const minutes = (x: number, z: number) => {
  const runs = new Map<number, ReturnType<typeof driving>>();
  return (seed: number, seconds: number) => {
    const run = runs.get(seed) ?? runs.set(seed, driving(seed, x, z)).get(seed)!;
    if (seconds >= 60) runs.delete(seed);
    return run.to(seconds);
  };
};

export const halvesOf = (seeds: readonly number[]) =>
  seeds.flatMap((seed) => [[seed, "its first 30 s", 30] as const, [seed, "the whole minute", 60] as const]);

/**
 * One minute of the morning rush with the player 25 m south of a junction looking at it (or at
 * `player`): the times two vehicles came to overlap, the times two of one route did, and the
 * vehicle-seconds stood within 60 m of it, away from the last 40 m of a lane (held at a lane's end
 * in view is ADR-0050's rule, and a lane fed through the junctions now reaches its end in view),
 * and the most one vehicle stood there (s). `seconds` shorter than the minute: a file's fixture
 * (`beforeAll`) that builds the city round the junction before its first test (ADR-0083, 6.12).
 */
export const drive = (seed: number, x: number, z: number, player: { readonly x: number; readonly z: number } = { x, z: z - 25 }, seconds = 60) =>
  driving(seed, x, z, player).to(seconds);

/**
 * What `run`, made once a seed, gives at each of `stops` (seconds, the shorter first) it is asked for: tests of one seed at one
 * place read one minute of the simulation, whichever of them comes first and however few of them run.
 */
export const readAt = <T>(run: (seed: number) => { to(seconds: number): T }, stops: readonly number[]) => {
  const runs = new Map<number, { going: { to(seconds: number): T } | null; readonly read: Map<number, T> }>();
  return (seed: number, seconds: number): T => {
    const of = runs.get(seed) ?? runs.set(seed, { going: run(seed), read: new Map() }).get(seed)!;
    for (const stop of stops) if (stop <= seconds && !of.read.has(stop)) of.read.set(stop, of.going!.to(stop));
    // The last stop: the city goes, what it gave stays.
    if (of.read.size === stops.length) of.going = null;
    return of.read.get(seconds)!;
  };
};

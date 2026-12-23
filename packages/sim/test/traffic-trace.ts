import { createHash } from "node:crypto";
import type { Entity, Simulation } from "../src";

/*
 * The trace of the street's traffic (ADR-0050, ADR-0133, H5), for `traffic-golden.test.ts`: after every step each vehicle in
 * the order the world keeps them, all its fields bit for bit (its lane, how far along it, speed, step aside, how long held
 * up, horn, fright, watch, indicators), where it stands and turns, every body it could push, who came and went, and every
 * event of the step in its order. The save's version and the rest of the world are not in it.
 */

type Car = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

export interface Golden {
  /** The trace's hash after every five seconds, the last at its end: where two runs part. */
  readonly hashes: string;
  readonly steps: number;
  /** What the scene shows, so that one gone empty is seen: the most vehicles at once, how many came and went. */
  readonly cars: string;
  /** Vehicle-steps stood, held up by her past a second, frightened (stopped, fleeing) and driven as a guest; the furthest aside each way (m). */
  readonly seen: string;
  /** How many of each event there were. */
  readonly events: string;
}

export interface Trace {
  /** Takes in what the traffic is now, after a step, with the events since the last one. */
  readonly take: () => void;
  readonly end: () => Golden;
}

const EVERY = 300;

export const carsOf = (sim: Simulation): Car[] => sim.world.with("vehicle").entities as unknown as Car[];

export const traceOf = (sim: Simulation): Trace => {
  let sum = createHash("sha256");
  const hashes: string[] = [];
  const events: string[] = [];
  const counts = new Map<string, number>();
  const seen = { stood: 0, held: 0, stop: 0, flee: 0, guest: 0, left: 0, right: 0 };
  let ids = new Set<number>();
  let [steps, most, came, went] = [0, 0, 0, 0];
  const emit = sim.bus.emit.bind(sim.bus);
  sim.bus.emit = (type, payload) => {
    events.push(`${type} ${JSON.stringify(payload)}`);
    counts.set(type, (counts.get(type) ?? 0) + 1);
    emit(type, payload);
  };
  const close = (): void => {
    const digest = sum.digest("hex");
    hashes.push(digest.slice(0, 12));
    // Chained: each holds every step before it too.
    sum = createHash("sha256").update(digest);
  };
  const count = (cars: readonly Car[]): void => {
    const now = new Set(cars.map((c) => c.id));
    for (const id of now) if (!ids.has(id)) came++;
    for (const id of ids) if (!now.has(id)) went++;
    ids = now;
    most = Math.max(most, now.size);
    for (const { vehicle: v } of cars) {
      if (v.v === 0) seen.stood++;
      if (v.blocked > 1) seen.held++;
      if (v.panic) seen[v.panic.kind]++;
      if (v.guest) seen.guest++;
      seen.left = Math.max(seen.left, -v.aside);
      seen.right = Math.max(seen.right, v.aside);
    }
  };
  // The numbers go in as their bits, the objects a vehicle keeps from step to step as text when it takes a new one: as text
  // every step they took as long as the traffic itself.
  const numbers: number[] = [];
  const kept = new Map<number, readonly unknown[]>();
  const add = (e: Pick<Entity, "position" | "id">): void => void numbers.push(e.id, e.position.x, e.position.y, e.position.z);
  const carNow = (c: Car): void => {
    const { route, index, guest, s, v, aside, blocked, horn, damage, panic, patrol, half, signal, bend, driver, ...rest } = c.vehicle;
    add(c);
    numbers.push(c.yaw, c.velocity?.x ?? NaN, c.velocity?.y ?? NaN, c.velocity?.z ?? NaN);
    numbers.push(route, index, Number(guest), s, v, aside, blocked, horn, damage, signal ?? NaN, panic ? 1 : 0, panic?.left ?? 0);
    const objects = [panic?.kind, half, bend, driver] as const;
    const was = kept.get(c.id);
    if (was && !patrol && objects.every((o, i) => o === was[i]) && Object.keys(rest).length === 0) return;
    kept.set(c.id, objects);
    sum.update(JSON.stringify([c.id, objects, patrol, rest]));
  };
  const take = (): void => {
    steps++;
    const cars = carsOf(sim);
    count(cars);
    cars.forEach(carNow);
    for (const e of sim.world.with("body")) add(e);
    numbers.push(cars.length, ...[...sim["streamer"].streamedOut].sort((a, b) => a - b));
    sum.update(new Float64Array(numbers.splice(0)));
    if (events.length > 0) sum.update(events.splice(0).join("\n"));
    if (steps % EVERY === 0) close();
  };
  const end = (): Golden => {
    if (steps % EVERY !== 0) close();
    const { stood, held, stop, flee, guest, left, right } = seen;
    return {
      hashes: hashes.join(" "),
      steps,
      cars: `${most} at most, ${came} came, ${went} went`,
      seen: `stood ${stood}, held ${held}, stopped by a shot ${stop}, fleeing ${flee}, guests ${guest}, aside ${left.toFixed(2)} left ${right.toFixed(2)} right`,
      events: [...counts].map(([t, n]) => `${t} ${n}`).sort().join(", "),
    };
  };
  return { take, end };
};

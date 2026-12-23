import { createHash } from "node:crypto";
import type { SaveSnapshot } from "@seki/core";
import { type Simulation } from "../src";
import type { LanePath, PoliceUnit } from "../src/world/components/police";
import type { Car } from "./police-pit-scene";
import { load, saveOf } from "./police-crew-scene";

/*
 * The trace of Tessen's units on calls (ADR-0116, H4), for `police-unit-golden.test.ts`: after every step each unit in the
 * order the dispatch keeps them, all its fields bit for bit (its way in full when it takes a new one), its live car or none,
 * its crew out on foot, the domain's flags and heat, the order of the world's cars, and every event of the step in its order.
 * The save's version and the rest of the world are not in it, so a change elsewhere does not move it.
 */

export interface Trace {
  /** Takes in what the simulation is now, after a step, with the events since the last one. */
  readonly take: () => void;
  /** The trace's hash, the steps in it and the stages each unit went through. */
  readonly end: () => Golden;
}

export interface Golden {
  readonly hash: string;
  readonly steps: number;
  /** The stages seen, in the order the units came to them: `<unit's place among those seen>:<stage>@<step>`, `!` with no body, `-` on past the end of its way back. */
  readonly stages: string;
  /** How many of each of the units' own events there were. */
  readonly events: string;
}

// One string: every event is in the hash, the test watches for none of them, and `test:related` reads a quoted name as a watch (G-1721).
const COUNTED = "PoliceSiren PoliceJoined PoliceWarning VehicleHit".split(" ");

const carNow = (e: Car | undefined): unknown => (e ? [e.position, e.yaw, e.car.pos, e.car.q, e.car.vel, e.car.ang, e.car.hold !== null, e.car.asleep] : null);

export const traceOf = (sim: Simulation): Trace => {
  const sum = createHash("sha256");
  const events: string[] = [];
  const counts = new Map<string, number>();
  const ways = new Map<number, LanePath>();
  const stages: string[] = [];
  const last = new Map<number, string>();
  const ids: number[] = [];
  let steps = 0;
  const emit = sim.bus.emit.bind(sim.bus);
  sim.bus.emit = (type, payload) => {
    events.push(`${type} ${JSON.stringify(payload)}`);
    if (COUNTED.includes(type)) counts.set(type, (counts.get(type) ?? 0) + 1);
    emit(type, payload);
  };
  const unitNow = (u: PoliceUnit): unknown => {
    const body = sim.world.with("car").entities.find((e) => e.id === u.id) as Car | undefined;
    const way = ways.get(u.id) === u.path ? null : u.path;
    ways.set(u.id, u.path);
    if (!ids.includes(u.id)) ids.push(u.id);
    const at = `${ids.indexOf(u.id)}:${u.stage}${u.stage === "return" && u.left < 0 ? "-" : ""}${body ? "" : "!"}`;
    if (last.get(u.id) !== at) stages.push(`${at}@${steps}`);
    last.set(u.id, at);
    const { path: _, ...rest } = u;
    return [rest, way, carNow(body), body?.police === u, sim["streamer"].streamedOut.has(u.id)];
  };
  const take = (): void => {
    steps++;
    const { units, calls } = sim.session.police;
    const now = units.map(unitNow);
    for (const id of ids) if (last.has(id) && !units.some((u) => u.id === id)) {
      stages.push(`${ids.indexOf(id)}:off@${steps}`);
      last.delete(id);
    }
    const crew = sim.world.with("security").entities.map((e) => [e.id, e.security, e.position, e.yaw, e.ai, e.seated ?? null]);
    const cars = sim.world.with("car").entities.map((e) => e.id);
    sum.update(JSON.stringify([now, calls, crew, cars, sim.domain.flags, sim.domain.heat, events.splice(0)]));
  };
  const end = (): Golden => ({
    hash: sum.digest("hex").slice(0, 16),
    steps,
    stages: stages.join(" "),
    events: COUNTED.flatMap((t) => (counts.has(t) ? [`${t} ${counts.get(t)}`] : [])).join(", "),
  });
  return { take, end };
};

/** The game saved now and loaded, `steps` steps of its own traced: what the save gives of the units and how they go on from it. */
export const loadedTrace = (sim: Simulation, steps: number): Golden => {
  const save: SaveSnapshot = saveOf(sim);
  const loaded = load(save);
  const t = traceOf(loaded);
  t.take();
  for (let i = 0; i < steps; i++) {
    loaded.step();
    t.take();
  }
  return t.end();
};

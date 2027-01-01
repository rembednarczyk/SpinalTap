import { describe, expect, it } from "vitest";
import { type EntityId, type TurnSignal, hm } from "@seki/core";
import { RenderSync, Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES, TRAFFIC_ROWS } from "../src/content/traffic";
import { trafficSignal } from "../src/systems/traffic-signal";
import { timetable, vehiclePlan } from "../src/world/traffic";
import { realSeconds } from "../src/world/crowd";
import { teleportPlayer } from "./helpers";
import { port } from "./strike-helpers";

/**
 * The street cars' turn signals in the city (ADR-0134 stage 3): twenty seconds of the morning rush by Peowiaków and
 * Kołłątaja, the renderer's transforms as `RenderSync` sends them. Every signal the cars showed and put out within
 * them came before a turn its way (the heading summed over the signal's run), and it reached the picture as it is.
 * A trolleybus at its stop signals left over its dwell's last seconds and its pull away (art. 17).
 */

type V = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

/** Farther than this in one step (m) no car drives: it was put there. */
const JUMP = 2;

const turnOf = (from: number, to: number): number => {
  const d = (to - from) % (2 * Math.PI);
  return d > Math.PI ? d - 2 * Math.PI : d <= -Math.PI ? d + 2 * Math.PI : d;
};

describe("the street cars' turn signals in the morning rush (ADR-0134 stage 3)", () => {
  it("each signal put out came before a turn its way, and the picture gets it", () => {
    const sim = Simulation.create({ seed: 3, crowd: "high" });
    const now = Math.floor((sim.clock.seconds % 86400) / 60);
    sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
    sim.step();
    teleportPlayer(sim, ground(-98.7, -168.6 - 25), 0);
    const { p, transforms } = port();
    const sync = new RenderSync(p);
    // Each car's signal run now: its side, and its heading's turn summed over it.
    const runs = new Map<EntityId, { side: TurnSignal; yaw: number; turn: number; x: number; z: number; trolley: boolean }>();
    const done: { side: TurnSignal; turn: number }[] = [];
    let shown = 0;
    for (let t = 0; t < 20 * 60; t++) {
      sim.step();
      sync.sync(sim.world, 1);
      for (const e of sim.world) {
        if (!e.vehicle) continue;
        const v = e as V;
        const side = v.vehicle.signal ?? 0;
        expect(transforms.get(v.id)?.signal ?? 0).toBe(side);
        if (side !== 0) shown++;
        // Gone at its lane's end out of her sight and on again at its start (G-2288: some now end in a turn): no signal put out.
        const last = runs.get(v.id);
        if (last && Math.hypot(v.position.x - last.x, v.position.z - last.z) > JUMP) runs.delete(v.id);
        const run = runs.get(v.id);
        if (run && run.side === side) {
          run.turn += turnOf(run.yaw, v.yaw);
          [run.yaw, run.x, run.z] = [v.yaw, v.position.x, v.position.z];
          continue;
        }
        if (run && !run.trolley) done.push({ side: run.side, turn: run.turn });
        if (side === 0) runs.delete(v.id);
        else runs.set(v.id, { side, yaw: v.yaw, turn: 0, x: v.position.x, z: v.position.z, trolley: v.view?.kind === "vehicle" && v.view.model === "trolleybus" });
      }
    }
    expect(shown).toBeGreaterThan(0);
    expect(done.length).toBeGreaterThan(0);
    // Seed 3 (20.12): 2949 car-steps signalled, 8 runs put out, a right turn of 1.67 rad and left ones of 2.6-3.1 (turns round).
    for (const r of done) {
      expect(Math.sign(r.turn)).toBe(r.side);
      expect(Math.abs(r.turn)).toBeGreaterThan(0.5);
    }
  }, 60_000);

  it("a trolleybus at its stop: left over its dwell's last seconds and its pull away, none before", () => {
    const route = TRAFFIC_ROWS.findIndex((r, i) => r.use === "trolley" && TRAFFIC_ROUTES[i]!.stops.length > 0);
    const lane = TRAFFIC_ROUTES[route]!;
    const plan = vehiclePlan(7, route, 0);
    const stop = lane.stops[0]!;
    // The seconds (real, on the timetable) it reaches the stop at, and leaves it at.
    let t = 0;
    while (timetable(plan, { seconds: t * 60 }).s !== stop) t += 0.05;
    const reached = t;
    while (timetable(plan, { seconds: t * 60 }).s === stop) t += 0.05;
    const left = t;
    const at = (seconds: number) => {
      const tt = timetable(plan, { seconds: seconds * 60 });
      return trafficSignal({ lane, plan, s: tt.s, v: tt.v, pullOver: null, clock: { seconds: seconds * 60 }, wreck: false, timetabled: true });
    };
    expect(realSeconds({ seconds: 60 })).toBe(1);
    expect(at(reached + 1)).not.toBe(-1);
    expect(at(left - 3 - 0.2)).not.toBe(-1);
    expect(at(left - 3 + 0.2)).toBe(-1);
    expect(at(left + 0.3)).toBe(-1);
    // 3 s before it leaves (`PULL_AWAY_SIGNAL`) and 8 m past the stop (`PULL_AWAY_OUT`); past them its way's again.
    expect(at(left + 7 / plan.speed)).toBe(-1);
    expect(at(left + 9 / plan.speed)).not.toBe(-1);
    // Held up a metre short of the stop as its timetable leaves it (more than `AT_STOP`, 0.5 m, off it): not at the stop.
    const short = trafficSignal({ lane, plan, s: stop - 1, v: 0, pullOver: null, clock: { seconds: (left - 1) * 60 }, wreck: false, timetabled: true });
    expect(trafficSignal({ lane, plan, s: stop - 0.4, v: 0, pullOver: null, clock: { seconds: (left - 1) * 60 }, wreck: false, timetabled: true })).toBe(-1);
    expect(short).not.toBe(-1);
    // Off its timetable (a guest, a patrol): no dwell, no pull away.
    expect(trafficSignal({ lane, plan, s: stop, v: 0, pullOver: null, clock: { seconds: (left - 1) * 60 }, wreck: false, timetabled: false })).not.toBe(-1);
  });
});

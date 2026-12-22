import { type DomainState, type Vec3, contractTag } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, Simulation, W3_CORE_BLIND_SPOT, W3_STATION_SPOTS, w3 } from "../src";
import { gangerAt } from "./corpse-scenes";
import { run, teleportPlayer } from "./helpers";
import { crimes, record } from "./strike-helpers";

/*
 * What her charges on W-3's line do to people (the user's decisions of 22.12): a crime as a shot is
 * (G-1966), and herself they hurt by her armour and the difficulty (G-1967).
 */

/** `m` from the station S2 on the aisle, in the hall: no camera nor guard there sees her. */
const byS2 = (m: number): Vec3 => w3(W3_STATION_SPOTS.S2.x, 0, W3_STATION_SPOTS.S2.z + m);
/** Out of the hall in the east yard, before Tessen's eyes. */
const YARD = w3(2585, 0, 415);

type Blast = { sim: Simulation; blow: () => void };

/** The loud way with one charge on S2, the job's guards away; `blow` lights it off, a second passes. She stands at `at`. */
const charged = (at: Vec3, patch: (d: DomainState) => DomainState = (d) => d): Blast => {
  const sim = Simulation.create({ seed: 3 });
  teleportPlayer(sim, W3_CORE_BLIND_SPOT, 0);
  sim.step();
  sim.enqueue({ type: "accept-contract", kind: "sabotage" });
  sim.step();
  const c = sim.domain.contracts.active!;
  for (const e of [...sim.world]) if (e.tag === contractTag(c.id)) sim.world.remove(e);
  teleportPlayer(sim, at, Math.PI);
  sim.step();
  return {
    sim,
    blow: () => {
      const holder = (sim as unknown as { holder: { domain: DomainState } }).holder;
      const d = patch(holder.domain);
      holder.domain = { ...d, contracts: { ...d.contracts, active: { ...c, route: "loud", charges: ["S2"], fuseTick: sim.tick } } };
      run(sim, 60);
    },
  };
};

/** The hall's worker nearest to the charge, with `hp` left. */
const worker = (sim: Simulation, hp: number): Entity => {
  const s2 = byS2(0);
  const d = (e: Entity) => Math.hypot(e.position.x - s2.x, e.position.z - s2.z);
  const w = [...sim.world].filter((e) => e.staff && e.health).sort((a, b) => d(a) - d(b))[0]!;
  w.health = { ...w.health!, current: hp };
  return w;
};

describe("her charge is a crime as her shot is (G-1966)", () => {
  it("a worker it kills is an assault and a murder, reported when someone saw her; unseen it is not", () => {
    const deed = (at: Vec3) => {
      const { sim, blow } = charged(at);
      const w = worker(sim, 1);
      const seen = crimes(sim);
      const killed = record(sim, "EntityKilled");
      const reports = record(sim, "CrimeReported");
      const calls = record(sim, "WitnessCalling");
      blow();
      expect(killed.map((k) => k.entityId)).toContain(w.id);
      return { of: seen.filter((c) => c.victim === w.id).map((c) => c.crime), known: reports.length + calls.length > 0 };
    };
    expect(deed(YARD)).toEqual({ of: ["assault", "murder"], known: true });
    expect(deed(byS2(4))).toEqual({ of: ["assault", "murder"], known: false });
  });

  it("a guard fighting her is neither", () => {
    const { sim, blow } = charged(byS2(4));
    const g = gangerAt(sim, 4104, byS2(0.4), 1, "tessen_guard");
    g.ai!.alerted = true;
    const seen = crimes(sim);
    const killed = record(sim, "EntityKilled");
    blow();
    expect(killed.map((k) => [k.entityId, k.killerId])).toContainEqual([g.id, sim.player()!.id]);
    expect(seen.filter((c) => c.victim === g.id)).toEqual([]);
  });
});

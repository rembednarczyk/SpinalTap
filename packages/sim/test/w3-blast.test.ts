import { DIFFICULTY_PRESETS, type DifficultyPresetId, type DomainState, type SaveSnapshot, type Vec3, contractTag } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, Simulation, W3_CORE_BLIND_SPOT, W3_STATION_SPOTS, stateHash, w3 } from "../src";
import { gangerAt, plac } from "./corpse-scenes";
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

type Blast = { sim: Simulation; blow: (steps?: number) => void };

/** The loud way with one charge on S2, the job's guards dead; `blow` lights it off, `steps` pass. She stands at `at`. */
const charged = (at: Vec3, patch: (d: DomainState) => DomainState = (d) => d): Blast => {
  const sim = Simulation.create({ seed: 3 });
  teleportPlayer(sim, W3_CORE_BLIND_SPOT, 0);
  sim.step();
  sim.enqueue({ type: "accept-contract", kind: "sabotage" });
  sim.step();
  const c = sim.domain.contracts.active!;
  for (const e of [...sim.world]) if (e.tag === contractTag(c.id)) e.health = { current: 0, max: e.health!.max };
  sim.step();
  teleportPlayer(sim, at, Math.PI);
  sim.step();
  return {
    sim,
    blow: (steps = 60) => {
      const holder = (sim as unknown as { holder: { domain: DomainState } }).holder;
      const d = patch(holder.domain);
      holder.domain = { ...d, contracts: { ...d.contracts, active: { ...d.contracts.active!, route: "loud", charges: ["S2"], fuseTick: sim.tick } } };
      run(sim, steps);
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

  it("saved in the step of the blast, the assault and the murder are the same after a load", () => {
    const { sim, blow } = charged(YARD);
    const w = worker(sim, 1);
    const reports = record(sim, "CrimeReported");
    blow(1);
    expect(w.health!.current).toBe(0);
    sim.calmForSave();
    expect(reports.map((r) => r.crime)).toContain("murder");
    const loaded = Simulation.fromSnapshot(JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))) as SaveSnapshot);
    for (let i = 0; i < 30; i++) {
      sim.step();
      loaded.step();
      expect(stateHash(loaded.snapshot(null, "t", "")), `step ${i}`).toBe(stateHash(sim.snapshot(null, "t", "")));
    }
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

/** What a ballistic vest in full repair takes off a hit on the torso. */
const VEST = 5;
/** What her implants take off it with nothing on. */
const OWN = 2;

/** Nothing on her torso, or the vest `def` in full repair. */
const wearing = (d: DomainState, vest: boolean): DomainState => ({
  ...d,
  inventory: { ...d.inventory, items: [...d.inventory.items, { uid: "i9", def: "ballistic_vest", rarity: "common", condition: 100 }], nextUid: d.inventory.nextUid + 1 },
  equipment: { ...d.equipment, torso: vest ? "i9" : null },
});

describe("her charge on herself (G-1967)", () => {
  const LEVELS: readonly DifficultyPresetId[] = ["story", "normal", "hard"];

  it("past her armour, and by the difficulty's share, as a shot; a guard beside her takes all of it", () => {
    const hurt = (level: DifficultyPresetId, vest: boolean) => {
      const { sim, blow } = charged(byS2(3), (d) => ({ ...wearing(d, vest), difficulty: DIFFICULTY_PRESETS[level] }));
      const g = gangerAt(sim, 4104, byS2(3), 500, "tessen_guard");
      const dealt = record(sim, "DamageDealt");
      // The step of the blast alone: the guard shoots her after it.
      blow(1);
      const of = (id: number) => dealt.filter((h) => h.targetId === id).map((h) => h.amount);
      const [hers, his] = [of(sim.player()!.id), of(g.id)];
      expect([hers.length, his.length]).toEqual([1, 1]);
      return { hers: hers[0]!, his: his[0]! };
    };
    const raw = hurt("normal", false).his;
    expect(raw).toBeGreaterThan(20);
    for (const level of LEVELS) {
      const share = DIFFICULTY_PRESETS[level].damageTaken;
      const [bare, clad] = [hurt(level, false), hurt(level, true)];
      expect(bare, level).toEqual({ hers: Math.round((raw - OWN) * share), his: raw });
      expect(clad, level).toEqual({ hers: Math.round((raw - OWN - VEST) * share), his: raw });
    }
  });

  it("a fall costs her the same at every level and in the vest", () => {
    const falls = LEVELS.flatMap((level) =>
      [false, true].map((vest) => {
        const sim = plac();
        const holder = (sim as unknown as { holder: { domain: DomainState } }).holder;
        holder.domain = { ...wearing(holder.domain, vest), difficulty: DIFFICULTY_PRESETS[level] };
        sim.step();
        const p = sim.player()!;
        p.position = { ...p.position, y: p.position.y + 8 };
        p.prevPosition = { ...p.position };
        const dealt = record(sim, "DamageDealt");
        run(sim, 180);
        expect(dealt).toHaveLength(1);
        return dealt[0]!.amount;
      }),
    );
    expect(falls[0]).toBeGreaterThan(0);
    expect(new Set(falls).size).toBe(1);
  });
});

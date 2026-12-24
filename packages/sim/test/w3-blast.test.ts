import { DIFFICULTY_PRESETS, type DifficultyPresetId, type DomainState, type SaveSnapshot, type Vec3, WEAR_PER_HIT, type W3StationId, blastDamageAt, contractTag } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, Simulation, W3_CORE_BLIND_SPOT, W3_STATION_SPOTS, stateHash, w3 } from "../src";
import { stationChargeAt } from "../src/content/tessen-w3";
import { chestOf } from "../src/world/hitscan";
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

type Blast = { sim: Simulation; blow: (steps?: number, charges?: readonly W3StationId[]) => void };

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
    blow: (steps = 60, charges = ["S2"]) => {
      const holder = (sim as unknown as { holder: { domain: DomainState } }).holder;
      const d = patch(holder.domain);
      holder.domain = { ...d, contracts: { ...d.contracts, active: { ...d.contracts.active!, route: "loud", charges, fuseTick: sim.tick } } };
      run(sim, steps);
    },
  };
};

/** Half way from S1 to S2, on the aisle: in clear line of both. */
const between = (): Vec3 => {
  const { S1, S2 } = W3_STATION_SPOTS;
  return { x: (S1.x + S2.x) / 2, y: S1.y, z: (S1.z + S2.z) / 2 + 0.4 };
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

  it("a worker in reach of two charges that go off together takes both blasts and is one assault (G-2025)", () => {
    const deed = (hp: number, charges: readonly W3StationId[]) => {
      const { sim, blow } = charged(YARD);
      const w = worker(sim, hp);
      w.health = { current: hp, max: 200 };
      w.position = between();
      const seen = crimes(sim);
      const dealt = record(sim, "DamageDealt");
      const chest = chestOf(w);
      // The dead are told of the step after the blast.
      blow(2, charges);
      const raw = charges.map((s) => {
        const c = stationChargeAt(s);
        return blastDamageAt(Math.hypot(chest.x - c.x, chest.y - c.y - 0.3, chest.z - c.z));
      });
      return { of: seen.filter((c) => c.victim === w.id).map((c) => c.crime), hits: dealt.filter((h) => h.targetId === w.id).map((h) => h.amount), raw, left: w.health.current };
    };
    const both = deed(200, ["S1", "S2"]);
    expect(Math.min(...both.raw)).toBeGreaterThan(0);
    // The rule of the damage as before: each charge its own, the whole of it their sum.
    expect(both.hits).toEqual(both.raw);
    expect(both.left).toBe(200 - both.raw[0]! - both.raw[1]!);
    expect(both.of).toEqual(["assault"]);
    // Wounded by the first and killed by the second: the assault and the murder of one deed.
    expect(deed(both.raw[0]! + 1, ["S1", "S2"]).of).toEqual(["assault", "murder"]);
    // The other charge alone is an assault too: whichever reaches first tells it.
    expect(deed(200, ["S1"]).of).toEqual(["assault"]);
    expect(deed(200, ["S2"]).of).toEqual(["assault"]);
  });

  it("two workers, each in reach of the two charges, are an assault each (G-2025)", () => {
    const { sim, blow } = charged(YARD);
    const w = worker(sim, 100);
    w.position = between();
    const other = [...sim.world].find((e) => e.staff && e.health && e.id !== w.id)!;
    other.position = { ...between(), x: between().x + 0.8 };
    const seen = crimes(sim);
    blow(1, ["S1", "S2"]);
    for (const e of [w, other]) expect(seen.filter((c) => c.victim === e.id).map((c) => c.crime)).toEqual(["assault"]);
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

  it("wears the vest that weakened it by what a bullet does, once a charge; one it does not reach wears nothing (G-2025)", () => {
    const worn = (at: Vec3, charges: readonly W3StationId[], perks: DomainState["progression"]["perks"] = {}) => {
      const { sim, blow } = charged(at, (d) => {
        const w = wearing(d, true);
        return { ...w, progression: { ...w.progression, perks } };
      });
      const dealt = record(sim, "DamageDealt");
      blow(1, charges);
      const hits = dealt.filter((h) => h.targetId === sim.player()!.id).length;
      return { hits, wear: 100 - sim.domain.inventory.items.find((i) => i.uid === "i9")!.condition! };
    };
    expect(worn(byS2(3), ["S2"])).toEqual({ hits: 1, wear: WEAR_PER_HIT });
    expect(worn(between(), ["S1", "S2"])).toEqual({ hits: 2, wear: 2 * WEAR_PER_HIT });
    expect(worn(byS2(12), ["S2"])).toEqual({ hits: 0, wear: 0 });
    // Reinforced Seams halves it, as for a bullet (ADR-0059).
    expect(worn(byS2(3), ["S2"], { tech_reinforced_seams: 1 })).toEqual({ hits: 1, wear: WEAR_PER_HIT / 2 });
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

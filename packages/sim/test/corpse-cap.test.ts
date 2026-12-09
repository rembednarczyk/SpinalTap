import { describe, expect, it } from "vitest";
import type { DomainState, HeatState } from "@seki/core";
import { CORPSE_CAP_INTERIM, Simulation, type Entity } from "../src";
import { reinforcementEntity } from "../src/world/reinforcements";
import { enemyScalingOf } from "../src/world/enemy-grade";
import { ALLEY_START, AWAY, alleySim, byKey, run, teleportPlayer } from "./helpers";
import { besideHer, corpse, corpses, gangerAt, plac } from "./corpse-scenes";

/*
 * The interim cap on corpses (ADR-0119 §3, E1): at most 12, in the world and asleep together; past
 * it the oldest by the tick of death go (the older id on a tie), never one carried or hidden, and
 * one forgotten asleep does not come back with its chunk.
 */

/** Kills `gs` in one step, by her hand. */
const fell = (sim: Simulation, ...gs: Entity[]): void => {
  for (const g of gs) {
    g.health = { ...g.health!, current: 0 };
    g.lastHitBy = sim.player()!.id;
  }
  sim.step();
};

/** `n` gangers in a row 8 m north of her, ids from `from`. */
const row = (sim: Simulation, n: number, from: number): Entity[] => Array.from({ length: n }, (_, i) => gangerAt(sim, from + i, besideHer(sim, i - n / 2, 8), 80));

/** The corpses the cap counts: in the world, not carried nor hidden, and asleep. */
const counted = (sim: Simulation): number =>
  corpses(sim).filter((c) => !c.downed.carried && !c.downed.hidden).length + sim.streamer.dormantSnapshots().filter((s) => s.downed?.dead).length;

describe("the interim cap on corpses (ADR-0119 E1)", () => {
  it("13 killed leave 12 corpses: the oldest by its tick goes, of two killed together the older id", () => {
    const sim = plac();
    sim.step();
    const gs = row(sim, 13, 4200);
    // The first two die in the same step, 4201 named first: the tie goes by the id.
    fell(sim, gs[1]!, gs[0]!);
    for (const g of gs.slice(2)) fell(sim, g);
    expect(CORPSE_CAP_INTERIM).toBe(12);
    expect(corpses(sim)).toHaveLength(12);
    expect(corpse(sim, gs[0]!.id)).toBeUndefined();
    expect(corpses(sim).map((c) => c.id).sort()).toEqual(gs.slice(1).map((g) => g.id));
    // Its death stays on the record: nobody of that key comes back.
    expect(sim.domain.flags).toContain(`dead:${gs[0]!.key}`);
  });

  it("one carried and one hidden are not pushed out: the oldest lying is", () => {
    const sim = plac();
    sim.step();
    const [a] = row(sim, 1, 4300);
    a!.position = besideHer(sim, 0, 1.2);
    fell(sim, a!);
    sim.step();
    sim.enqueue({ type: "carry-body" });
    sim.step();
    expect(sim.session.carrying).toBe(a!.id);
    const gs = row(sim, 13, 4310);
    for (const g of gs.slice(0, 12)) fell(sim, g);
    // On her shoulder it is no corpse of the street's: 12 lie, none goes.
    expect(corpses(sim)).toHaveLength(13);
    fell(sim, gs[12]!);
    expect(corpse(sim, a!.id)?.downed.carried).toBe(true);
    expect(corpse(sim, gs[0]!.id)).toBeUndefined();
    // Into a dumpster: hidden, it does not count either.
    const p = sim.player()!.position;
    const center = { x: p.x - 2, y: p.y + 0.7, z: p.z };
    sim.world.add({
      id: 4500,
      position: center,
      prevPosition: center,
      yaw: 0,
      prevYaw: 0,
      pitch: 0,
      chunk: sim.player()!.chunk ?? "",
      view: { kind: "block", size: { x: 2.4, y: 1.4, z: 1.4 }, material: "metal" },
      solid: { min: { x: center.x - 1.2, y: p.y, z: center.z - 0.7 }, max: { x: center.x + 1.2, y: p.y + 1.4, z: center.z + 0.7 } },
      hide: "dumpster",
    });
    sim.step();
    sim.enqueue({ type: "drop-body" });
    sim.step();
    expect(corpse(sim, a!.id)?.downed.hidden).toBe(true);
    fell(sim, gangerAt(sim, 4330, besideHer(sim, 3, 3), 80));
    expect(corpse(sim, a!.id)?.downed.hidden).toBe(true);
    expect(corpse(sim, gs[1]!.id)).toBeUndefined();
    expect(counted(sim)).toBe(12);
  });

  it("a corpse asleep with its chunk counts, and pushed out it does not come back with the chunk", () => {
    const back = (extra: number): Entity | undefined => {
      const sim = alleySim({ seed: 21 });
      sim.step();
      fell(sim, byKey(sim, "guard")!);
      teleportPlayer(sim, AWAY);
      run(sim, 3);
      expect(sim.streamer.dormantSnapshots().find((s) => s.key === "guard")?.downed?.death).toMatchObject({ byPlayer: true });
      for (const g of row(sim, extra, 4400)) fell(sim, g);
      expect(counted(sim)).toBe(Math.min(CORPSE_CAP_INTERIM, extra + 1));
      teleportPlayer(sim, ALLEY_START);
      run(sim, 3);
      return byKey(sim, "guard");
    };
    // With room to spare it lies where she left it; one past the cap, the oldest, and it is gone for good.
    expect(back(11)?.downed?.dead).toBe(true);
    expect(back(12)).toBeUndefined();
  });

  it("a fight at heat 3, its reinforcements killed one after another, never leaves more than 12", () => {
    // The deptak by Plac Łokietka, as the reinforcements' own tests (G-179), its gangers gone.
    const start = alleySim({ seed: 21 });
    const fresh = start.snapshot(null, "t", "");
    const heat: HeatState = { level: 3, faction: "hebi", searching: true, lastKnown: ALLEY_START, searchLeft: 30, cooldown: 0 };
    const sim = Simulation.fromSnapshot({ ...fresh, domain: { ...fresh.domain, heat } });
    for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
    const holder = (sim as unknown as { holder: { domain: DomainState } }).holder;
    let most = 0;
    let fallen = 0;
    for (let i = 0; i < 400 && fallen < 30; i++) {
      // The heat held up and its wait cut short (REINFORCE_INTERVAL): a fight of minutes in a few hundred steps.
      holder.domain = { ...holder.domain, heat };
      sim.session.watch.reinforce = 0;
      const up = sim.world.with("security").entities.filter((e) => !e.downed && e.health && e.health.current > 0);
      for (const e of up) e.health = { ...e.health!, current: 0 };
      fallen += up.length;
      sim.step();
      most = Math.max(most, counted(sim));
    }
    expect(fallen).toBeGreaterThanOrEqual(30);
    expect(most).toBe(CORPSE_CAP_INTERIM);
    // A reinforcement made by hand next to her is one more body, and the cap still holds.
    fell(sim, sim.world.add(reinforcementEntity(4600, 99, sim.tick, "hebi_ganger", besideHer(sim, 1, 1), enemyScalingOf(sim.domain))));
    expect(counted(sim)).toBe(CORPSE_CAP_INTERIM);
  });
});

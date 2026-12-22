import { describe, expect, it } from "vitest";
import { CORPSE_FAR, CORPSE_IN_VIEW_SECONDS, CORPSE_LOCAL, CORPSE_POOL, CORPSE_POOL_LOW, type CorpseDeath, type DomainState, type HeatState } from "@seki/core";
import { SIM_HZ, Simulation, type Entity } from "../src";
import { reinforcementEntity } from "../src/world/reinforcements";
import { enemyScalingOf } from "../src/world/enemy-grade";
import { ALLEY_START, AWAY, alleySim, byKey, run, teleportPlayer } from "./helpers";
import { besideHer, corpse, corpses, gangerAt, plac } from "./corpse-scenes";

/*
 * Clearing corpses away (ADR-0119 §3, E2): one far from her (45 m) and out of sight goes, in sight
 * it stays; at most 10 round a fight (25 m) and 32 in the world (24 on "low"), the oldest out of
 * sight going first, one in sight only after a minute over the limit; a chunk put to sleep takes
 * its corpses with it, for good. Never one carried or hidden. The system looks every 15 steps and
 * at each death.
 */

/** Steps to one look of the corpse system at least. */
const LOOK = 16;

/** Kills `gs` in one step, by her hand. */
const fell = (sim: Simulation, ...gs: Entity[]): void => {
  for (const g of gs) {
    g.health = { ...g.health!, current: 0 };
    g.lastHitBy = sim.player()!.id;
  }
  sim.step();
};

/** Plac Litewski, she facing east (yaw π/2) down the open square: east of her is in sight, west of her not. */
const facingEast = (): Simulation => {
  const sim = plac();
  sim.step();
  const p = sim.player()!;
  teleportPlayer(sim, { ...p.position }, Math.PI / 2);
  return sim;
};

/** `n` gangers in a row north to south `dx` m east of her (west when negative), ids from `from`. */
const row = (sim: Simulation, n: number, from: number, dx: number): Entity[] =>
  Array.from({ length: n }, (_, i) => gangerAt(sim, from + i, besideHer(sim, dx, i - n / 2), 80));

/** The corpses the rules count: in the world, not carried nor hidden. */
const lying = (sim: Simulation): Entity[] => corpses(sim).filter((c) => !c.downed.carried && !c.downed.hidden);

/** Moves `c`'s death `seconds` back, as if it had lain that long. */
const agedBy = (c: Entity, seconds: number): void => {
  const d = c.downed!.death!;
  (c.downed as { death?: CorpseDeath }).death = { ...d, tick: d.tick - Math.round(seconds * SIM_HZ) };
};

describe("clearing corpses away (ADR-0119 E2)", () => {
  it("one 50 m away out of sight goes; in sight it stays until she turns away", () => {
    const sim = facingEast();
    const [ahead] = row(sim, 1, 4100, 50);
    // 46 m off, north and a little west of her: out of her sight (the square's own chunk; due west is another).
    const behind = gangerAt(sim, 4110, besideHer(sim, -10, 45), 80);
    const [near] = row(sim, 1, 4120, -20);
    fell(sim, ahead!, behind!, near!);
    run(sim, LOOK);
    expect(CORPSE_FAR).toBe(45);
    expect(corpse(sim, behind!.id)).toBeUndefined();
    expect(corpse(sim, ahead!.id)?.downed.dead).toBe(true);
    // Behind her but within 45 m: it stays.
    expect(corpse(sim, near!.id)?.downed.dead).toBe(true);
    // Its death stays on the record: nobody of that key comes back.
    expect(sim.domain.flags).toContain(`dead:${behind!.key}`);
    teleportPlayer(sim, { ...sim.player()!.position }, -Math.PI / 2);
    run(sim, LOOK);
    expect(corpse(sim, ahead!.id)).toBeUndefined();
    expect(corpse(sim, near!.id)?.downed.dead).toBe(true);
  });

  it("the 11th corpse of a fight out of sight pushes out the oldest; in sight all 11 stay for a minute", () => {
    const out = facingEast();
    const gs = row(out, 11, 4200, -8);
    for (const g of gs.slice(0, 10)) fell(out, g);
    run(out, LOOK);
    expect(lying(out)).toHaveLength(CORPSE_LOCAL);
    fell(out, gs[10]!);
    run(out, LOOK);
    expect(lying(out)).toHaveLength(CORPSE_LOCAL);
    expect(corpse(out, gs[0]!.id)).toBeUndefined();

    const seen = facingEast();
    const hs = row(seen, 11, 4300, 8);
    for (const h of hs) fell(seen, h);
    run(seen, LOOK);
    expect(lying(seen)).toHaveLength(11);
    // Over the limit since the 11th died: a second short of the minute, all stay; past it, the oldest sinks.
    for (const c of lying(seen)) agedBy(c, CORPSE_IN_VIEW_SECONDS - 1);
    run(seen, LOOK);
    expect(lying(seen)).toHaveLength(11);
    for (const c of lying(seen)) agedBy(c, 1);
    run(seen, LOOK);
    expect(lying(seen)).toHaveLength(CORPSE_LOCAL);
    expect(corpse(seen, hs[0]!.id)).toBeUndefined();
  });

  it("the region keeps 32, and 24 on the low setting, the oldest out of sight going", () => {
    const sim = facingEast();
    // Five fights 40 m from her, out of her sight (north, south, west) and 30 m apart, 7 corpses each: 35.
    const spots = [
      [0, 40],
      [0, -40],
      [-40, 0],
      [-28, 28],
      [-28, -28],
    ] as const;
    const all = spots.flatMap(([x, z], s) => Array.from({ length: 7 }, (_, i) => gangerAt(sim, 4400 + s * 10 + i, besideHer(sim, x + (i % 3), z + Math.floor(i / 3)), 80)));
    for (const g of all) fell(sim, g);
    run(sim, LOOK);
    expect(lying(sim)).toHaveLength(CORPSE_POOL);
    expect(all.slice(0, 3).map((g) => corpse(sim, g.id))).toEqual([undefined, undefined, undefined]);
    sim.setCrowd("low");
    run(sim, LOOK);
    expect(lying(sim)).toHaveLength(CORPSE_POOL_LOW);
    expect(lying(sim).map((c) => c.id).sort()).toEqual(all.slice(-CORPSE_POOL_LOW).map((g) => g.id));
  });

  it("one carried is never pushed out, one stowed is out of the world (ADR-0119 E4): the oldest lying is", () => {
    const sim = facingEast();
    const [a] = row(sim, 1, 4500, -1.2);
    a!.position = besideHer(sim, 1.2, 0);
    fell(sim, a!);
    sim.step();
    sim.enqueue({ type: "carry-body" });
    sim.step();
    expect(sim.session.carrying).toBe(a!.id);
    const gs = row(sim, 11, 4510, -8);
    for (const g of gs) fell(sim, g);
    run(sim, LOOK);
    expect(corpse(sim, a!.id)?.downed.carried).toBe(true);
    expect(corpse(sim, gs[0]!.id)).toBeUndefined();
    expect(lying(sim)).toHaveLength(CORPSE_LOCAL);
    // Into a dumpster: out of the world for good, it does not count either.
    const p = sim.player()!.position;
    const center = { x: p.x - 2, y: p.y + 0.7, z: p.z };
    sim.world.add({
      id: 4600,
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
    expect(sim.session.carrying).toBeNull();
    expect(corpse(sim, a!.id)).toBeUndefined();
    fell(sim, gangerAt(sim, 4530, besideHer(sim, -8, 3), 80));
    run(sim, LOOK);
    expect(corpse(sim, gs[1]!.id)).toBeUndefined();
    expect(lying(sim)).toHaveLength(CORPSE_LOCAL);
  });

  it("a chunk put to sleep takes its corpses with it, keyed or not, and they do not come back", () => {
    const sim = alleySim({ seed: 21 });
    sim.step();
    // She 5 m south of him, facing him: 67 m off, his corpse would be cleared away at once.
    const guard = byKey(sim, "guard")!;
    teleportPlayer(sim, { ...guard.position, z: guard.position.z - 5 }, 0);
    fell(sim, guard);
    expect(corpse(sim, guard.id)?.downed.dead).toBe(true);
    const r = sim.world.add(reinforcementEntity(4700, 1, sim.tick, "tessen_guard", besideHer(sim, 2, 2), enemyScalingOf(sim.domain)));
    sim.session.watch.sent = 1;
    fell(sim, r);
    expect(corpse(sim, r.id)?.downed.dead).toBe(true);
    teleportPlayer(sim, AWAY);
    run(sim, 3);
    expect(byKey(sim, "guard")).toBeUndefined();
    // A reinforcement has no chunk of its own (G-179): far from her and out of sight it goes at the next look.
    run(sim, LOOK);
    expect(corpse(sim, r.id)).toBeUndefined();
    expect(sim.streamer.dormantSnapshots().filter((s) => s.downed?.dead)).toEqual([]);
    teleportPlayer(sim, ALLEY_START);
    run(sim, 3);
    expect(byKey(sim, "guard")).toBeUndefined();
    expect(corpses(sim)).toEqual([]);
  });

  it("a fight at heat 3, its reinforcements killed one after another, never leaves more than 10 out of her sight", () => {
    // The deptak by Plac Łokietka, as the reinforcements' own tests (G-179), its gangers gone.
    const start = alleySim({ seed: 21 });
    const fresh = start.snapshot(null, "t", "");
    const heat: HeatState = { level: 3, faction: "tessen", searching: true, lastKnown: ALLEY_START, searchLeft: 30, cooldown: 0 };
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
      most = Math.max(most, lying(sim).length);
    }
    expect(fallen).toBeGreaterThanOrEqual(30);
    // They fall where they come in, out of her sight: never more than a fight's 10 at once.
    expect(most).toBe(CORPSE_LOCAL);
  });
});

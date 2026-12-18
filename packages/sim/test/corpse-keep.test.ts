import { describe, expect, it } from "vitest";
import { CAST_KEYS, CORPSE_LOCAL, CORPSE_POOL_LOW, type Vec3 } from "@seki/core";
import { Simulation, escortEntity, ground, type Entity } from "../src";
import { UNNAMED_CAST, castViewOf, isNamedCast } from "../src/content/cast";
import { ENCOUNTERS } from "../src/content/encounters";
import { WORLD_CHUNKS } from "../src/content/world-map";
import { AWAY, alleySim, byKey, run, teleportPlayer } from "./helpers";
import { besideHer, corpse, corpses, gangerAt } from "./corpse-scenes";
import { street } from "./micro-scenes";

/*
 * The exceptions of the corpse rules (ADR-0119 §7, E5): every character with a name in the content
 * (decision of the user 17.12) has `ActorDef.corpse: "keep"`; its corpse is out of the pool, stays
 * past 45 m and sleeps with its chunk, coming back dead.
 */

/** Steps to one look of the corpse system at least. */
const LOOK = 16;

/** Alchemia's square (ADR-0063): its chunk brings in the market's people, Oyaji among them. */
const AT_ALCHEMIA = ground(438, 70);

const fell = (sim: Simulation, ...gs: Entity[]): void => {
  for (const g of gs) {
    g.health = { ...g.health!, current: 0 };
    g.lastHitBy = sim.player()!.id;
  }
  sim.step();
};

/** Oyaji at his stall, she `d` m south of him facing south, away from him: out of her sight. */
const oyajiBehindHer = (d: number): { sim: Simulation; oyaji: Entity } => {
  const sim = alleySim({ seed: 21 });
  teleportPlayer(sim, AT_ALCHEMIA);
  sim.step();
  const oyaji = byKey(sim, "oyaji")!;
  expect(oyaji.keepCorpse).toBe(true);
  teleportPlayer(sim, { ...oyaji.position, z: oyaji.position.z - d }, Math.PI);
  return { sim, oyaji };
};

describe("the corpses of the story (ADR-0119 E5)", () => {
  it("every named character of the content keeps its corpse, and nobody else", () => {
    const covered = new Set<string>();
    for (const def of WORLD_CHUNKS.flatMap((c) => c.actors)) {
      const key = def.spawn.key;
      expect(def.corpse === "keep", `${key}: corpse "keep" for a named character only`).toBe(isNamedCast(key));
      if (def.corpse === "keep") covered.add(castViewOf(key, key).cast!);
    }
    // The escort's Mika and the street scenes' people are not of the chunks' tables.
    expect(escortEntity(1, "c1-escort", [ground(0, 0)], "x").keepCorpse).toBe(true);
    covered.add("mika");
    for (const e of ENCOUNTERS) if (e.npcKey && isNamedCast(e.npcKey)) covered.add(castViewOf(e.npcKey, e.npcKey).cast!);
    const named = CAST_KEYS.filter((k) => !UNNAMED_CAST.has(k));
    expect(named.filter((k) => !covered.has(k))).toEqual([]);
  });

  it("one 50 m away out of her sight stays, and is no corpse of a fight's 10", () => {
    const { sim, oyaji } = oyajiBehindHer(5);
    fell(sim, oyaji);
    // Ten gangers killed by her 8 m west, out of sight too: with Oyaji one over a fight's limit.
    const gs = Array.from({ length: CORPSE_LOCAL }, (_, i) => gangerAt(sim, 4900 + i, besideHer(sim, -8, i - 5), 80));
    fell(sim, ...gs);
    run(sim, LOOK);
    expect(corpse(sim, oyaji.id)?.downed.dead).toBe(true);
    for (const g of gs) expect(corpse(sim, g.id)?.downed.dead).toBe(true);
    teleportPlayer(sim, { ...oyaji.position, z: oyaji.position.z - 50 }, Math.PI);
    run(sim, LOOK);
    expect(corpse(sim, oyaji.id)?.keepCorpse).toBe(true);
  });

  it("sleeps with its chunk, out of the pool, through a save, and comes back dead", () => {
    const { sim, oyaji } = oyajiBehindHer(5);
    const at: Vec3 = { ...oyaji.position };
    fell(sim, oyaji);
    teleportPlayer(sim, AWAY);
    run(sim, 3);
    expect(byKey(sim, "oyaji")).toBeUndefined();
    run(sim, LOOK);
    const asleep = sim.streamer.dormantSnapshots().find((s) => s.key === "oyaji");
    expect(asleep?.downed?.dead).toBe(true);
    const loaded = Simulation.fromSnapshot(JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))));
    run(loaded, LOOK);
    expect(loaded.streamer.dormantSnapshots().find((s) => s.key === "oyaji")?.downed?.dead).toBe(true);
    teleportPlayer(loaded, AT_ALCHEMIA);
    run(loaded, 3);
    const back = byKey(loaded, "oyaji");
    expect(back?.downed?.dead).toBe(true);
    expect(back?.keepCorpse).toBe(true);
    expect(back?.health).toBeUndefined();
    expect(Math.hypot(back!.position.x - at.x, back!.position.z - at.z)).toBeLessThan(0.5);
  });

  it("asleep, Oyaji and an escort's Mika are out of the pool: a full one forgets neither, its oldest lying goes", () => {
    const { sim, oyaji } = oyajiBehindHer(5);
    // Mika of an escort job, killed by Oyaji's stall: keyed by the job (`contractEscortKey`), of no chunk's table.
    const mika = sim.world.add(escortEntity(4990, "c9-escort", [besideHer(sim, 2, 0)], sim.streamer.chunkIdAt(besideHer(sim, 2, 0))));
    fell(sim, oyaji, mika);
    teleportPlayer(sim, AWAY, Math.PI / 2);
    run(sim, 3);
    const asleep = (): string[] => sim.streamer.dormantSnapshots().flatMap((s) => (s.downed?.dead ? [s.key] : []));
    expect(asleep()).toEqual(["c9-escort", "oyaji"]);
    sim.setCrowd("low");
    // Five fights 20-40 m from her, out of her sight (north, south, west), 5 corpses each: 25, one over the pool of 24.
    const spots = [
      [0, 40],
      [0, -40],
      [-20, 0],
      [-28, 28],
      [-28, -28],
    ] as const;
    const all = spots.flatMap(([x, z], f) => Array.from({ length: 5 }, (_, i) => gangerAt(sim, 4800 + f * 10 + i, besideHer(sim, x + (i % 3), z + Math.floor(i / 3)), 80)));
    for (const g of all) fell(sim, g);
    run(sim, LOOK);
    // The two asleep died first: without the exception they would go before any lying.
    expect(asleep()).toEqual(["c9-escort", "oyaji"]);
    expect(corpses(sim)).toHaveLength(CORPSE_POOL_LOW);
    expect(corpse(sim, all[0]!.id)).toBeUndefined();
  });

  it("a street scene's named character keeps its corpse 50 m away, and loses it with its chunk, unkeyed", () => {
    const sim = street(21);
    // Shiro, the poet under his lamp on Plac Litewski (`s7_poet`, 18:00-23:00).
    const POET = ground(97, -23);
    teleportPlayer(sim, { ...POET, z: POET.z + 10 });
    run(sim, 2);
    const poet = [...sim.world].find((e) => !e.key && e.view?.kind === "npc" && Math.hypot(e.position.x - POET.x, e.position.z - POET.z) < 0.5)!;
    expect(poet.keepCorpse).toBe(true);
    fell(sim, poet);
    // 50 m south of it, facing south: its chunk still in.
    teleportPlayer(sim, ground(POET.x, POET.z - 50), Math.PI);
    run(sim, LOOK);
    expect(sim.streamer.isLoaded(poet.chunk!)).toBe(true);
    expect(corpse(sim, poet.id)?.downed.dead).toBe(true);
    // Far off, its chunk asleep: unkeyed, nothing of it is kept.
    teleportPlayer(sim, ground(717.5, 296));
    run(sim, 3);
    expect(sim.streamer.isLoaded(poet.chunk!)).toBe(false);
    expect(corpse(sim, poet.id)).toBeUndefined();
  });
});

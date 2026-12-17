import { describe, expect, it } from "vitest";
import { CAST_KEYS, CORPSE_LOCAL, type Vec3 } from "@seki/core";
import { Simulation, escortEntity, ground, type Entity } from "../src";
import { UNNAMED_CAST, castViewOf, isNamedCast } from "../src/content/cast";
import { ENCOUNTERS } from "../src/content/encounters";
import { WORLD_CHUNKS } from "../src/content/world-map";
import { AWAY, alleySim, byKey, run, teleportPlayer } from "./helpers";
import { besideHer, corpse, gangerAt } from "./corpse-scenes";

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
});

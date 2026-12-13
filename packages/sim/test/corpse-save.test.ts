import { describe, expect, it } from "vitest";
import type { SaveSnapshot } from "@seki/core";
import { Simulation, stateHash, type Entity } from "../src";
import { reinforcementEntity } from "../src/world/reinforcements";
import { enemyScalingOf } from "../src/world/enemy-grade";
import { ALLEY_START, AWAY, alleySim, byKey, run, teleportPlayer } from "./helpers";
import { besideHer } from "./corpse-scenes";

/*
 * Corpses in the save (ADR-0119 E1, v56): a keyed one lying and a reinforcement's, each with its
 * death; none asleep, as E2 clears a corpse away with its chunk. The loaded game is the saved one.
 * A mugger's (stray) body keeps its death too: `save-load-micro-body.test.ts`.
 */

const roundTrip = (s: SaveSnapshot): SaveSnapshot => JSON.parse(JSON.stringify(s)) as SaveSnapshot;
const save = (sim: Simulation) => roundTrip(sim.snapshot(null, "t", ""));
const hash = (sim: Simulation) => stateHash(sim.snapshot(null, "t", ""));

const killBy = (sim: Simulation, g: Entity, by: number, cause: "shot" | "melee"): void => {
  g.lastHitBy = by;
  g.lastHitCause = cause;
  g.health = { current: 0, max: g.health!.max };
  sim.step();
};

/** The alley's guard shot dead by her; and a reinforcement struck down by someone else beside her. */
const scene = (): Simulation => {
  const sim = alleySim({ seed: 21 });
  sim.step();
  // She 5 m south of him, facing him: 67 m off, his corpse would be cleared away at once (E2).
  const guard = byKey(sim, "guard")!;
  teleportPlayer(sim, { ...guard.position, z: guard.position.z - 5 }, 0);
  killBy(sim, guard, sim.player()!.id, "shot");
  const r = sim.world.add(reinforcementEntity(4600, 1, sim.tick, "hebi_ganger", besideHer(sim, 2, 2), enemyScalingOf(sim.domain)));
  sim.session.watch.sent = 1;
  killBy(sim, r, 9_999_999, "melee");
  return sim;
};

const deathOf = (sim: Simulation, find: (e: Entity) => boolean) => sim.world.with("downed").entities.find(find)?.downed.death;

describe("corpses in the save (ADR-0119 E1)", () => {
  it("a keyed corpse and a reinforcement's lie after a load with their deaths, and the game goes on the same", () => {
    const sim = scene();
    const guard = deathOf(sim, (e) => e.key === "guard");
    const reinforcement = deathOf(sim, (e) => !!e.security);
    expect(guard).toEqual({ cause: "shot", tick: expect.any(Number), byPlayer: true });
    expect(reinforcement).toEqual({ cause: "melee", tick: guard!.tick + 1, byPlayer: false });
    const s = save(sim);
    expect(s.entities.find((e) => e.key === "guard")?.downed?.death).toEqual(guard);
    expect(s.reinforcements?.people.map((p) => p.state.downed?.death)).toEqual([reinforcement]);
    const loaded = Simulation.fromSnapshot(s);
    expect(deathOf(loaded, (e) => e.key === "guard")).toEqual(guard);
    expect(deathOf(loaded, (e) => !!e.security)).toEqual(reinforcement);
    expect(hash(loaded)).toBe(hash(sim));
    run(sim, 30);
    run(loaded, 30);
    expect(hash(loaded)).toBe(hash(sim));
  });

  it("a corpse goes with its chunk (ADR-0119 E2): not saved asleep, and it does not come back, in the loaded game either", () => {
    const sim = scene();
    expect(deathOf(sim, (e) => e.key === "guard")).toMatchObject({ cause: "shot", byPlayer: true });
    teleportPlayer(sim, AWAY);
    run(sim, 3);
    expect(byKey(sim, "guard")).toBeUndefined();
    const s = save(sim);
    expect(s.entities.find((e) => e.key === "guard")).toBeUndefined();
    expect(s.domain.flags).toContain("dead:guard");
    const loaded = Simulation.fromSnapshot(s);
    expect(hash(loaded)).toBe(hash(sim));
    for (const g of [sim, loaded]) {
      teleportPlayer(g, ALLEY_START);
      run(g, 3);
      expect(byKey(g, "guard")).toBeUndefined();
    }
    expect(hash(loaded)).toBe(hash(sim));
  });
});

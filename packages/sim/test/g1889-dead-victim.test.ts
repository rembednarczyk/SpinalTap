import { describe, expect, it } from "vitest";
import { type Contract, type ContractKind, type SaveSnapshot, contractEscortKey, contractTag } from "@seki/core";
import { GENZO_SPOT, HANA_SPOT, Simulation, type Entity, gangerEntity, ground } from "../src";
import { ESCORT_AMBUSH_Z } from "../src/content/tessen-w3";
import { TRACK_GRACE } from "../src/systems/ai/ganger-perception";
import { isEngaged } from "../src/world/street";
import { arm, byKey, byOyaji, collect, input, run, teleportPlayer, untilCrew } from "./helpers";
import { offset, quietStreet, stallholder, ticks } from "./takedown-scenes";

/*
 * G-1889: whoever was sent after someone (a protection's wave after Oyaji, an escort's ambush after
 * Mika) has no fight left once that one is dead: it lets the player go as anyone does, and her shot
 * by it is a crime again. A living victim keeps it fighting as before.
 */

const accept = (sim: Simulation, kind: ContractKind): Contract => {
  sim.enqueue({ type: "accept-contract", kind });
  sim.step();
  return sim.domain.contracts.active!;
};
const crew = (sim: Simulation, c: Contract): Entity[] => [...sim.world].filter((e) => e.tag === contractTag(c.id));
const kill = (e: Entity): void => void (e.health = { current: 0, max: e.health!.max });

/** Hebi friendly to her: the wave goes for Oyaji alone, unalerted. */
const raid = (): { sim: Simulation; c: Contract } => {
  const s = Simulation.create({ seed: 5 }).snapshot(null, "t", "");
  const sim = arm(Simulation.fromSnapshot({ ...s, domain: { ...s.domain, reputation: { ...s.domain.reputation, hebi: 30 } } }));
  teleportPlayer(sim, ground(HANA_SPOT.x - 1.5, HANA_SPOT.z), Math.PI / 2);
  sim.step();
  const c = accept(sim, "protect");
  byOyaji(sim);
  untilCrew(sim, c);
  return { sim, c };
};

/** Mika past the yard: the ambush is out. */
const ambush = (): { sim: Simulation; c: Contract } => {
  const sim = arm(Simulation.create({ seed: 6 }));
  teleportPlayer(sim, ground(GENZO_SPOT.x + 0.4, GENZO_SPOT.z - 2), 0);
  sim.step();
  const c = accept(sim, "escort");
  const mika = byKey(sim, contractEscortKey(c.id))!;
  mika.position = { ...mika.position, z: ESCORT_AMBUSH_Z + 0.5 };
  run(sim, 3);
  return { sim, c };
};

/** The crimes her shot in the air makes, 20 m from `g`, nobody there alerted. */
const crimesOfShotBy = (sim: Simulation, g: Entity): number => {
  teleportPlayer(sim, { x: g.position.x + 20, y: g.position.y, z: g.position.z }, Math.PI / 2, 0.6);
  sim.player()!.combatant!.cooldown = 0;
  sim.session.lastThreat = null;
  for (const e of sim.world.with("ai")) e.ai.alerted = false;
  const shots = collect(sim, "ShotFired");
  const before = sim.session.street.incidents;
  sim.step(input({ fire: true }));
  expect(shots.length).toBeGreaterThan(0);
  return sim.session.street.incidents - before;
};

describe("G-1889: the victim is dead", () => {
  for (const [name, scene, victimOf] of [
    ["the protection's wave after Oyaji", raid, () => "oyaji"],
    ["the escort's ambush after Mika", ambush, (c: Contract) => contractEscortKey(c.id)],
  ] as const) {
    it(`${name}: in a fight while the victim lives, in none once it is dead, and her shot by it a crime again`, () => {
      const { sim, c } = scene();
      const wave = crew(sim, c);
      expect(wave.length).toBeGreaterThan(0);
      run(sim, 5);
      expect(wave.every((g) => g.ai!.victim === victimOf(c) && isEngaged(g))).toBe(true);
      expect(crimesOfShotBy(sim, wave[0]!)).toBe(0);
      kill(byKey(sim, victimOf(c))!);
      run(sim, 2);
      expect(sim.domain.contracts.active).toBeNull();
      for (const g of wave) g.ai!.alerted = false;
      expect(wave.map(isEngaged)).toEqual(wave.map(() => false));
      expect(crimesOfShotBy(sim, wave[0]!)).toBe(1);
      // The lost job's people come back from a save made by their template: after nobody then, too.
      const saved = JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))) as SaveSnapshot;
      const loaded = Simulation.fromSnapshot(saved);
      loaded.step();
      expect(crew(loaded, c).filter((g) => g.ai).map((g) => g.ai!.victim)).toEqual(crew(sim, c).filter((g) => g.ai).map(() => undefined));
    }, 10_000);
  }

  it("alerted, it gives the player up where the trail ends; with the victim alive it does not", () => {
    const outcome = (fate: "dead" | "alive"): boolean => {
      const sim = quietStreet(7);
      const mark = stallholder(sim, 4000, offset(sim, 30, 0));
      const g = sim.world.add(gangerEntity(4100, { key: "sent", position: offset(sim, 0, 6), yaw: 0 }, null, 80, sim.player()!.chunk ?? "", mark.key, "hebi_ganger"));
      if (fate === "dead") kill(mark);
      teleportPlayer(sim, offset(sim, 0, -90), 0);
      run(sim, 2);
      g.ai = { ...g.ai!, alerted: true, lastKnown: { ...g.position }, lost: TRACK_GRACE + 0.5, search: 0 };
      run(sim, ticks(0.5));
      return g.ai!.alerted;
    };
    expect(outcome("dead")).toBe(false);
    expect(outcome("alive")).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { EMPTY_INPUT, type EncounterDef, type InputFrame, type VehicleModel } from "@seki/core";
import { type Entity, type SimContext, Simulation, ground } from "../src";
import { ENCOUNTERS } from "../src/content/encounters";
import { threaten } from "../src/systems/combat-system";
import { passerBy, runEncounters } from "../src/world/street-scenes";
import { PLAYER_CAR_ID_BASE } from "../src/world/vehicle/saved-cars";
import { corpse, gangerAt } from "./corpse-scenes";
import { carAt, collect, run, teleportPlayer } from "./helpers";
import { street } from "./micro-scenes";

/**
 * When a street scene may start (G-2127, ADR-0034): it is logged as played at its start and the first shot ends it for
 * good (G-1979), so it waits for her to be out of a fight and on her feet. It is not lost by the waiting.
 */

const POET = ENCOUNTERS.find((e) => e.id === "s7_poet")!;
const HZ = 60;

const ctxOf = (sim: Simulation): SimContext => (sim as unknown as { context(i: InputFrame): SimContext }).context(EMPTY_INPUT);

/** An evening on Plac Litewski, nobody armed about, the poet's scene not played. */
const evening = () => {
  const sim = street(21);
  for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
  const started = collect<{ encounterId: string; npcId: number | null }>(sim, "EncounterStarted");
  const ended = collect(sim, "EncounterEnded");
  return { sim, started, ended, ids: () => started.map((e) => e.encounterId) };
};

/** `dz` metres north of the poet's point. */
const by = (dz: number) => ground(POET.at.x, POET.at.z + dz);

const alerted = (sim: Simulation, dz: number): Entity => {
  const g = gangerAt(sim, 90_010, by(dz), 1e6);
  g.ai!.alerted = true;
  return g;
};

describe("a street scene waits for the end of a fight (G-2127)", () => {
  it("under fire it neither starts nor is lost; it starts once the fire is over", () => {
    const { sim, started, ended, ids } = evening();
    const gunman = alerted(sim, 9);
    teleportPlayer(sim, by(3));
    run(sim, 4 * HZ);
    expect(sim.session.lastThreat?.sourceId).toBe(gunman.id);
    expect([started, ended]).toEqual([[], []]);
    expect(sim.domain.encounters.used).toEqual([]);
    // He is gone; the last shot is still fresh for 3 s (the street's own measure, `playerEngaged`).
    sim.world.remove(gunman);
    const shot = sim.session.lastThreat!.tick;
    run(sim, shot + 3 * HZ - sim.tick + 1);
    expect(started).toEqual([]);
    run(sim, 1);
    expect(ids()).toEqual(["s7_poet"]);
    expect(sim.session.dialogueActive).toBe(true);
  });

  it("waits with no shot fired while one close by is after her, not for one far off", () => {
    for (const [dz, waits] of [[32, true], [34, false]] as const) {
      const { sim, ids } = evening();
      teleportPlayer(sim, by(3));
      alerted(sim, dz);
      run(sim, 1);
      expect(ids(), `${dz - 3} m off`).toEqual(waits ? [] : ["s7_poet"]);
    }
  });

  it("is there when she comes back after a fight she ran from", () => {
    const { sim, ids } = evening();
    teleportPlayer(sim, by(3));
    threaten(ctxOf(sim), "gunfire", 7);
    run(sim, 1);
    teleportPlayer(sim, by(40));
    run(sim, 4 * HZ);
    expect(ids()).toEqual([]);
    teleportPlayer(sim, by(3));
    run(sim, 1);
    expect(ids()).toEqual(["s7_poet"]);
  });

  it("does not play over the body of its character, killed in the fight", () => {
    const { sim, started } = evening();
    const gunman = alerted(sim, 9);
    teleportPlayer(sim, by(3));
    run(sim, 2);
    const poet = [...sim.world].find((e) => e.id === sim.session.street2.npcs[POET.id])!;
    poet.health = { ...poet.health!, current: 0 };
    poet.lastHitBy = gunman.id;
    run(sim, 1);
    sim.world.remove(gunman);
    run(sim, 4 * HZ);
    expect(corpse(sim, poet.id)?.downed.dead).toBe(true);
    expect(sim.domain.heat.level).toBe(0);
    expect(started).toEqual([]);
    expect(sim.domain.encounters.used).toEqual([]);
  });

  it("one with no character of its own needs nobody there", () => {
    const vending = ENCOUNTERS.find((e) => e.id === "kanal_vending")!;
    expect(vending.npcKey).toBeUndefined();
    const sim = street(12);
    for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
    const started = collect<{ encounterId: string; npcId: number | null }>(sim, "EncounterStarted");
    teleportPlayer(sim, ground(vending.at.x, vending.at.z + 1));
    runEncounters(ctxOf(sim), sim.player()!, vending.district);
    expect(started).toMatchObject([{ encounterId: "kanal_vending", npcId: null }]);
  });

  it("one started and then cut short by a shot is over for good, as before (G-1979)", () => {
    const { sim, ended, ids } = evening();
    teleportPlayer(sim, by(3));
    run(sim, 1);
    threaten(ctxOf(sim), "gunfire", 7);
    run(sim, 4 * HZ);
    expect(ids()).toEqual(["s7_poet"]);
    expect(ended).toEqual([{ encounterId: "s7_poet", outcome: "none" }]);
    expect(sim.session.dialogueActive).toBe(false);
  });
});

describe("a street scene waits for the game's panels (G-2018)", () => {
  it("does not start with one up; it starts on the first step without", () => {
    const { sim, ids } = evening();
    teleportPlayer(sim, by(3));
    sim.session.street2.panelUp = true;
    run(sim, 2 * HZ);
    expect(ids()).toEqual([]);
    expect(sim.domain.encounters.used).toEqual([]);
    sim.session.street2.panelUp = false;
    run(sim, 1);
    expect(ids()).toEqual(["s7_poet"]);
  });
});

describe("a street scene waits for her to stand on her feet (G-2127)", () => {
  it("does not stop her car; she gets out by it and it starts", () => {
    const { sim, ids } = evening();
    const at = by(3);
    teleportPlayer(sim, at);
    const model: VehicleModel = "sedan";
    const car = sim.world.add({ id: PLAYER_CAR_ID_BASE, position: { ...at }, prevPosition: { ...at }, yaw: 0, prevYaw: 0, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model, tint: 0 }, car: carAt(sim, model, at.x, at.z, 0, at.y) });
    sim.session.driving = car.id;
    run(sim, 30);
    expect(sim.session.driving).toBe(car.id);
    expect(ids()).toEqual([]);
    sim.step({ ...EMPTY_INPUT, interact: true });
    for (let i = 0; i < 5 * HZ && sim.session.driving !== null; i++) {
      expect(ids()).toEqual([]);
      sim.step();
    }
    expect(sim.session.driving).toBeNull();
    run(sim, 2);
    expect(ids()).toEqual(["s7_poet"]);
  });

  it("does not catch her in the air: it starts as she lands", () => {
    const { sim, ids } = evening();
    const at = by(3);
    teleportPlayer(sim, { ...at, y: at.y + 2 });
    run(sim, 5);
    expect(sim.player()!.fall).toBeDefined();
    let inAir = 0;
    for (; inAir < 2 * HZ && sim.player()!.fall !== undefined; inAir++) {
      expect(ids()).toEqual([]);
      sim.step();
    }
    expect(inAir).toBeGreaterThan(5);
    run(sim, 1);
    expect(ids()).toEqual(["s7_poet"]);
  });

  it("nor on a ladder, pulling herself up, in the cinema or in a takedown", () => {
    const states: Record<string, (sim: Simulation) => void> = {
      ladder: (sim) => void (sim.player()!.climb = {} as Entity["climb"] & object),
      ledge: (sim) => void (sim.player()!.mantle = {} as Entity["mantle"] & object),
      cinema: (sim) => void (sim.session.street2.seated = {} as SimContext["session"]["street2"]["seated"] & object),
      takedown: (sim) => void (sim.session.takedown = { target: -1 } as SimContext["session"]["takedown"] & object),
      none: () => undefined,
    };
    const { sim } = evening();
    for (const [name, put] of Object.entries(states)) {
      const p = sim.player()!;
      p.position = by(3);
      put(sim);
      const ctx = ctxOf(sim);
      runEncounters(ctx, p, POET.district);
      expect(sim.session.street2.encounter, name).toBe(name === "none" ? "s7_poet" : null);
      delete p.climb;
      delete p.mantle;
      delete sim.session.street2.seated;
      sim.session.takedown = null;
    }
  });

  it("the one who plays it stands there meanwhile", () => {
    const { sim, started } = evening();
    teleportPlayer(sim, by(3));
    threaten(ctxOf(sim), "gunfire", 7);
    run(sim, 2);
    const poet = [...sim.world].find((e) => !e.key && e.view?.kind === "npc" && Math.hypot(e.position.x - POET.at.x, e.position.z - POET.at.z) < 0.5);
    expect(poet).toBeDefined();
    run(sim, 4 * HZ);
    expect(started.map((e) => e.npcId)).toEqual([poet!.id]);
  });
});

/** Whoever stands or lies within a metre of a scene's point, the crowd aside. */
const atPoint = (sim: Simulation, def: EncounterDef): Entity[] =>
  [...sim.world].filter((e) => !e.player && !e.passerby && e.view?.kind === "npc" && Math.hypot(e.position.x - def.at.x, e.position.z - def.at.z) < 1);

/** The poet in his place, she by him and no scene yet: a shot has just been fired. */
const shotByPoet = () => {
  const t = evening();
  teleportPlayer(t.sim, by(3));
  threaten(ctxOf(t.sim), "gunfire", 7);
  run(t.sim, 2);
  const [poet] = atPoint(t.sim, POET);
  expect(poet?.view).toMatchObject({ cast: "shiro" });
  return { ...t, poet: poet! };
};

describe("the one who plays a street scene is there when she comes back (G-2144)", () => {
  // North of him his piece of the map falls asleep before 60 m, and he goes with it.
  it.each([
    [40, true],
    [120, false],
    [250, false],
    [500, false],
  ])("from %i m: once in his place, and the scene plays with him", (d, stays) => {
    const { sim, started, poet } = shotByPoet();
    teleportPlayer(sim, by(d));
    run(sim, 3 * HZ + 5);
    expect([...sim.world].some((e) => e.id === poet.id), "he is still in the world").toBe(stays);
    // Seen from outside the scene's radius, and still one after another round.
    for (const out of [by(d), by(40)]) {
      teleportPlayer(sim, by(14));
      run(sim, 2);
      expect(atPoint(sim, POET)).toHaveLength(1);
      teleportPlayer(sim, out);
      run(sim, 2);
    }
    expect(started).toEqual([]);
    teleportPlayer(sim, by(3));
    run(sim, 1);
    const there = atPoint(sim, POET);
    expect(there).toHaveLength(1);
    expect(started).toMatchObject([{ encounterId: "s7_poet", npcId: there[0]!.id }]);
  });
});

describe("two scenes side by side (G-2144)", () => {
  it("each has its own one there, one and no more, as she stays between them", () => {
    const [debt, idol] = ["targ_debt", "targ_idol"].map((id) => ENCOUNTERS.find((e) => e.id === id)!) as [EncounterDef, EncounterDef];
    const sim = street(19);
    for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
    const started = collect(sim, "EncounterStarted");
    teleportPlayer(sim, ground((debt.at.x + idol.at.x) / 2, (debt.at.z + idol.at.z) / 2));
    for (let i = 0; i < 3; i++) {
      run(sim, 2);
      expect([debt, idol].map((def) => atPoint(sim, def).length)).toEqual([1, 1]);
    }
    expect(started).toEqual([]);
  });
});

describe("one killed before the scene stays dead (G-2145)", () => {
  const reload = (sim: Simulation): Simulation => {
    sim.calmForSave();
    return Simulation.fromSnapshot(JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))));
  };

  it.each([
    ["gone 250 m off and back", 250, false],
    ["saved and loaded on the spot", 0, true],
    ["saved and loaded 250 m off", 250, true],
  ] as const)("%s: nobody plays it, and it is not logged as played", (_, d, load) => {
    const { sim: first, poet, started } = shotByPoet();
    poet.health = { ...poet.health!, current: 0 };
    run(first, 1);
    expect(corpse(first, poet.id)?.downed.dead).toBe(true);
    if (d > 0) teleportPlayer(first, by(d));
    run(first, 3 * HZ + 5);
    const sim = load ? reload(first) : first;
    const again = collect<{ encounterId: string }>(sim, "EncounterStarted");
    for (const dz of [14, 3]) {
      teleportPlayer(sim, by(dz));
      run(sim, 5);
      expect(atPoint(sim, POET).filter((e) => !e.downed?.dead)).toEqual([]);
    }
    expect([started, again]).toEqual([[], []]);
    expect(sim.domain.encounters.used).toEqual([]);
    expect(sim.domain.flags.filter((f) => f.startsWith("paid:"))).toEqual([]);
  });

  it("one with no name in the story too, his body cleared away before her eyes", () => {
    const def = ENCOUNTERS.find((e) => e.id === "s7_salaryman")!;
    const sim = street(2);
    for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
    const started = collect(sim, "EncounterStarted");
    const near = (dz: number) => ground(def.at.x, def.at.z + dz);
    teleportPlayer(sim, near(14));
    run(sim, 1);
    const [man] = atPoint(sim, def);
    man!.health = { ...man!.health!, current: 0 };
    run(sim, 1);
    // As the corpses' pool does (`clearCorpses`): out of the world, its chunk still in.
    sim.world.remove(corpse(sim, man!.id)!);
    teleportPlayer(sim, near(2));
    run(sim, 5);
    expect(atPoint(sim, def)).toEqual([]);
    expect(started).toEqual([]);
  });

  it("only that one's death is kept, under the key of its scene", () => {
    const { sim, poet } = shotByPoet();
    // Another unkeyed one dies first: nobody's scene is lost by it.
    passerBy(ctxOf(sim), by(8), 0, 0);
    run(sim, 1);
    expect(sim.domain.flags.filter((f) => f.startsWith("dead:"))).toEqual([]);
    poet.health = { ...poet.health!, current: 0 };
    run(sim, 1);
    expect(sim.domain.flags.filter((f) => f.startsWith("dead:"))).toEqual(["dead:enc-shiro"]);
  });
});

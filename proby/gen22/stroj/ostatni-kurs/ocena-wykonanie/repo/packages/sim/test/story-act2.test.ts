import { describe, expect, it } from "vitest";
import {
  ACT_TWO_ENDING_FLAG,
  KAGAMI_AMBUSH_FLAG,
  KAGAMI_CLEANER_KEYS,
  KAGAMI_JOB_FLAG,
  QUEST_ECHO,
  QUEST_MIRROR,
  REN_TRAIL_FLAG,
  endingFlag,
  recalledFlag,
} from "@seki/core";
import { ALCHEMIA_LIFT, CLEANER_SPOTS, KUROSAWA_SPOT, REN_SPOT, SIM_HZ, Simulation, stateHash } from "../src";
import { collect, run } from "./helpers";

/** Act II at `stepIndex`, after the "aya" ending, built the way a load would build it. */
const inActTwo = (stepIndex: number, flags: string[] = [], at?: { x: number; y: number; z: number }): Simulation => {
  const snap = Simulation.create({ seed: 5 }).snapshot(null, "test", "");
  const entities = at ? snap.entities.map((e) => (e.key === "player" ? { ...e, position: at } : e)) : snap.entities;
  return Simulation.fromSnapshot({
    ...snap,
    entities,
    domain: {
      ...snap.domain,
      quests: { m0_first_contract: { status: "completed" }, [QUEST_ECHO.id]: { status: "completed" }, [QUEST_MIRROR.id]: { status: "active", stepIndex } },
      story: { choices: { case: "opened", name: "spoken", crash: "wheel" }, ending: "aya", act2Ending: null, act3Ending: null },
      flags: ["act1_ending", endingFlag("aya"), ...flags].sort(),
    },
  });
};

// On Alchemia's roof terrace by Ren, and on the square behind the hall by Kurosawa (ADR-0063).
const ROOF = { ...REN_SPOT, x: REN_SPOT.x + 0.8 };
const DECK = { ...KUROSAWA_SPOT, x: KUROSAWA_SPOT.x + 1.5 };
const has = (sim: Simulation, key: string) => [...sim.world].some((e) => e.key === key);

describe("act II in the simulation (ADR-0023)", () => {
  it("resolves the ending from the archive choice once, moves the factions and grants the kagami memory", () => {
    const sim = inActTwo(3, [recalledFlag("last_call")]);
    const endings = collect(sim, "EndingReached");
    const before = sim.domain.reputation;
    sim.enqueue({ type: "resolve-ending", act: 2 });
    sim.step();
    expect(sim.domain.story.act2Ending).toBeNull();
    sim.enqueue({ type: "story-choice", choice: "archive", option: "kagami" });
    sim.enqueue({ type: "resolve-ending", act: 2 });
    sim.enqueue({ type: "resolve-ending", act: 2 });
    sim.step();
    expect(sim.domain.story.act2Ending).toBe("kagami");
    expect(endings).toEqual([{ act: 2, endingId: "kagami", title: "ending.kagami.title" }]);
    expect(sim.domain.flags).toEqual(expect.arrayContaining([ACT_TWO_ENDING_FLAG, endingFlag("kagami")]));
    expect(sim.domain.reputation.kagami - before.kagami).toBe(20);
    expect(sim.domain.reputation.fixers - before.fixers).toBe(10);
    expect(sim.domain.character.memories).toContain("mirror");
    expect(sim.domain.quests[QUEST_MIRROR.id]).toEqual({ status: "completed" });
  });

  it("does not close act II before act I", () => {
    const sim = Simulation.create({ seed: 5 });
    sim.enqueue({ type: "story-choice", choice: "archive", option: "street" });
    sim.enqueue({ type: "resolve-ending", act: 2 });
    sim.step();
    expect(sim.domain.story.act2Ending).toBeNull();
  });

  it("raises the act-I ending as a flag", () => {
    const sim = Simulation.create({ seed: 5 });
    sim.enqueue({ type: "resolve-ending" });
    sim.step();
    expect(sim.domain.story.ending).toBe("seki");
    expect(sim.domain.flags).toContain(endingFlag("seki"));
  });

  it("brings Ren onto the roof once someone said where he is, and lets Kagami take him", () => {
    const sim = inActTwo(0, [], ROOF);
    run(sim, 1);
    // Alchemia stands on Krakowskie Przedmieście's side of the Old Town (ADR-0063).
    expect(sim.district).toBe("shinsekai-7");
    expect(has(sim, "ren")).toBe(false);
    sim.enqueue({ type: "set-flag", flag: REN_TRAIL_FLAG });
    run(sim, 2);
    expect(has(sim, "ren")).toBe(true);
    const restored = Simulation.fromSnapshot(sim.snapshot(null, "x", ""));
    expect(has(restored, "ren")).toBe(true);
    sim.enqueue({ type: "set-flag", flag: endingFlag("kagami") });
    run(sim, 2);
    expect(has(sim, "ren")).toBe(false);
    expect(sim.snapshot(null, "x", "").entities.some((e) => e.key === "ren")).toBe(false);
  });

  it("swaps Kurosawa for his cleaners when the deal is off, and they fight", () => {
    const sim = inActTwo(3, [REN_TRAIL_FLAG, KAGAMI_JOB_FLAG, recalledFlag("last_call")], DECK);
    run(sim, 1);
    expect(has(sim, "kurosawa")).toBe(true);
    expect(KAGAMI_CLEANER_KEYS.some((k) => has(sim, k))).toBe(false);
    sim.enqueue({ type: "set-flag", flag: KAGAMI_AMBUSH_FLAG });
    run(sim, 2);
    expect(has(sim, "kurosawa")).toBe(false);
    const cleaners = [...sim.world].filter((e) => e.tag === "kagami_cleaner").sort((a, b) => a.id - b.id);
    expect(cleaners.map((e) => e.key)).toEqual([...KAGAMI_CLEANER_KEYS]);
    // Elites (ADR-0059) in the market in Alchemia, of the market's band (10-20): a level above its floor
    // for a level 1 player, 40% tougher.
    const max = Math.round(110 * (1 + 0.04 * 10));
    expect(cleaners.every((e) => e.faction === "kagami" && e.enemy?.type === "kagami_cleaner" && e.enemy.level === 11 && e.health?.max === max)).toBe(true);
    // Neutral Kagami attacks on sight, like Hebi, once its meter fills (ADR-0069, 18.11: a few seconds).
    for (let i = 0; i < 10 * SIM_HZ && !cleaners.some((e) => e.ai?.alerted); i++) sim.step();
    expect(cleaners.some((e) => e.ai?.alerted)).toBe(true);

    // The dead stay dead across a reload, its corpse lying (ADR-0119 E1); the rest come back where they stood.
    const first = cleaners[0]!;
    first.health = { current: 0, max: first.health!.max };
    run(sim, 1);
    expect(sim.domain.flags).toContain(`dead:${KAGAMI_CLEANER_KEYS[0]}`);
    const restored = Simulation.fromSnapshot(sim.snapshot(null, "x", ""));
    expect([...restored.world].filter((e) => e.key === KAGAMI_CLEANER_KEYS[0]).map((e) => [!!e.health, e.downed?.dead])).toEqual([[false, true]]);
    expect(has(restored, KAGAMI_CLEANER_KEYS[1])).toBe(true);
    expect(stateHash(restored.snapshot(null, "x", ""))).toBe(stateHash(sim.snapshot(null, "x", "")));
  });

  it("brings the cleaners in out of the lift's doors and the P-1 stair house's, not round Kurosawa", () => {
    const sim = inActTwo(3, [REN_TRAIL_FLAG, KAGAMI_JOB_FLAG, recalledFlag("last_call")], DECK);
    run(sim, 1);
    sim.enqueue({ type: "set-flag", flag: KAGAMI_AMBUSH_FLAG });
    run(sim, 1);
    const cleaners = [...sim.world].filter((e) => e.tag === "kagami_cleaner").sort((a, b) => a.id - b.id);
    expect(cleaners).toHaveLength(CLEANER_SPOTS.length);
    const lift = ALCHEMIA_LIFT.doors[2]!;
    const near = (p: { x: number; z: number }, q: { x: number; z: number }) => Math.hypot(p.x - q.x, p.z - q.z);
    // Two a step out of the lift's doors on T0, one out of the stair house's door on z 12.4.
    expect(cleaners.filter((e) => near(e.position, lift) < 1.6)).toHaveLength(2);
    expect(cleaners.filter((e) => near(e.position, { x: 426, z: 12.4 }) < 1.2)).toHaveLength(1);
    cleaners.forEach((e, i) => {
      expect(near(e.position, KUROSAWA_SPOT), e.key).toBeGreaterThan(3);
      // Where they were put: no wall pushed them out of a solid.
      expect(near(e.position, CLEANER_SPOTS[i]!), e.key).toBeLessThan(0.3);
    });
  });

  it("a dead cleaner costs standing with Kagami, not with the street", () => {
    const sim = inActTwo(3, [KAGAMI_JOB_FLAG, KAGAMI_AMBUSH_FLAG], DECK);
    run(sim, 1);
    const cleaner = [...sim.world].find((e) => e.key === KAGAMI_CLEANER_KEYS[1])!;
    cleaner.lastHitBy = sim.player()!.id;
    cleaner.health = { current: 0, max: cleaner.health!.max };
    const civilians = sim.domain.reputation.civilians;
    run(sim, 1);
    expect(sim.domain.reputation.kagami).toBe(-6);
    expect(sim.domain.reputation.civilians).toBe(civilians);
  });
});

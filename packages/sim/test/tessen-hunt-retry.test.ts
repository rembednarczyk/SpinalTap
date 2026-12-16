import { describe, expect, it } from "vitest";
import { type DomainState, type SaveSnapshot, TESSEN_HUNT, gameDayOf, isTessenHuntRollFlag, tessenHuntFlag, tessenSquadDue } from "@seki/core";
import { CLINIC_WAKE_SPOT, SIM_HZ, Simulation, TESSEN_HUNT_TRIES, TESSEN_SQUAD_LATE_SECONDS, ground, stateHash, tessenHuntCars, tessenHuntStretch } from "../src";
import { deriveRandom } from "../src/rng/derive-random";
import { run, teleportPlayer } from "./helpers";

/*
 * G-937: a squad on its way that found no entry it may come in at by 20 s past its tick is gone
 * (G-934), and so is the roll it came of: the next try of the district's roll in the stretch puts
 * another on its way, with its own warning and its own draw, once an entry is there. The hunt is never
 * a warning alone (the user's decision of 17.11). Since ADR-0116 stage 6b2 the squad comes by car, to
 * a lane's point near her: in the clinic none is (60 m), out of it on the deptak's east end one is.
 */

type Holder = { holder: { domain: DomainState } };
const setDomain = (sim: Simulation, change: (d: DomainState) => DomainState): void => {
  const holder = (sim as unknown as Holder).holder;
  holder.domain = change(holder.domain);
};
const squad = (sim: Simulation) => [...sim.world].filter((e) => e.security && e.enemy?.type === "tessen_guard" && (e.health?.current ?? 0) > 0);
/** The squad sent: its cars on their way (stage 6b2), or its men in the city. */
const sent = (sim: Simulation): boolean => tessenHuntCars(sim.domain.flags).length > 0 || squad(sim).length > 0;

/** The deptak's east end, a lane by her: a car comes there. In the clinic none does. */
const SPOT = ground(450, -96);
const away = (sim: Simulation): void => teleportPlayer(sim, SPOT, 0);
const inClinic = (sim: Simulation): void => teleportPlayer(sim, CLINIC_WAKE_SPOT, 0);

const hunted = (seed: number): Simulation => {
  const sim = Simulation.create({ seed });
  const day = gameDayOf(sim.domain.clock);
  setDomain(sim, (d) => ({ ...d, flags: [...d.flags, tessenHuntFlag(day + TESSEN_HUNT.days)], reputation: { ...d.reputation, tessen: -60 } }));
  return sim;
};

/** Warned on the deptak, then in the clinic to 25 s past the squad's tick: it is gone. */
const leftOnce = (seed: number) => {
  const sim = hunted(seed);
  away(sim);
  run(sim, 2 * SIM_HZ);
  const first = tessenSquadDue(sim.domain.flags);
  expect(first).not.toBeNull();
  inClinic(sim);
  run(sim, first!.tick + 25 * SIM_HZ - sim.tick);
  expect(tessenSquadDue(sim.domain.flags)).toBeNull();
  expect(sent(sim)).toBe(false);
  return { sim, first: first! };
};

/** Seconds from now to the first one the squad is in (once a second); null if it is not in `limit` s. */
const cameIn = (sim: Simulation, limit: number): number | null => {
  for (let s = 1; s <= limit; s++) {
    run(sim, SIM_HZ);
    if (sent(sim)) return s;
  }
  return null;
};

describe("a roll whose squad found no entry is tried again in its stretch (G-937)", () => {
  it.each([3, 8])("seed %i: in the clinic past the squad's tick, she is warned again once out and the next squad comes, in the same stretch", (seed) => {
    const { sim, first } = leftOnce(seed);
    const stretch = tessenHuntStretch(sim.domain.clock);
    away(sim);
    run(sim, SIM_HZ);
    const second = tessenSquadDue(sim.domain.flags);
    expect(second).not.toBeNull();
    expect(second!.flag).not.toBe(first.flag);
    expect(second!.tick - sim.tick).toBeGreaterThanOrEqual((TESSEN_HUNT.delayMinSeconds - 1) * SIM_HZ);
    const came = cameIn(sim, TESSEN_HUNT.delayMaxSeconds + 2);
    expect(came).not.toBeNull();
    expect(came!).toBeGreaterThanOrEqual(TESSEN_HUNT.delayMinSeconds - 2);
    expect(tessenHuntCars(sim.domain.flags)).toHaveLength(Math.ceil(second!.size / 2));
    expect(tessenHuntStretch(sim.domain.clock)).toBe(stretch);
  });

  it("the next try draws afresh: its flag is the roll's with the try, a draw of its own", () => {
    const { sim } = leftOnce(3);
    away(sim);
    run(sim, SIM_HZ);
    const rolls = sim.domain.flags.filter(isTessenHuntRollFlag);
    expect(rolls).toEqual([expect.stringMatching(/#1$/)]);
    const key = rolls[0]!.slice(0, -2);
    expect(deriveRandom(sim.seed, rolls[0]!).next()).not.toBe(deriveRandom(sim.seed, key).next());
  });

  it("each try left as she goes into the clinic once one is on its way: three warnings in the stretch, then none to its end", () => {
    // Seed 28: the three tries' warnings are of 22, 23 and 22 s, so they all take 130 s.
    const sim = hunted(28);
    const stretch = tessenHuntStretch(sim.domain.clock);
    const warned = new Set<string>();
    for (let s = 0; s < 3 * (TESSEN_HUNT.delayMaxSeconds + TESSEN_SQUAD_LATE_SECONDS + 2); s++) {
      const due = tessenSquadDue(sim.domain.flags);
      if (due) warned.add(due.flag);
      else if (warned.size === TESSEN_HUNT_TRIES) break;
      // Out until one is on its way, then in the clinic to its end.
      if (due) inClinic(sim);
      else away(sim);
      run(sim, SIM_HZ);
    }
    expect(warned.size).toBe(TESSEN_HUNT_TRIES);
    expect(sent(sim)).toBe(false);
    // Out, a squad might come: no try is left in the stretch.
    away(sim);
    run(sim, 3 * SIM_HZ);
    expect(tessenSquadDue(sim.domain.flags)).toBeNull();
    expect(tessenHuntStretch(sim.domain.clock)).toBe(stretch);
  });

  it("a save between the tries, and one on the next try's way, load to the same state", () => {
    const { sim } = leftOnce(3);
    const load = (s: Simulation) => Simulation.fromSnapshot(JSON.parse(JSON.stringify(s.snapshot(null, "t", ""))) as SaveSnapshot);
    const between = load(sim);
    away(sim);
    away(between);
    run(sim, 2 * SIM_HZ);
    run(between, 2 * SIM_HZ);
    expect(tessenSquadDue(sim.domain.flags)).not.toBeNull();
    const onWay = load(sim);
    for (const s of [sim, between, onWay]) run(s, (TESSEN_HUNT.delayMaxSeconds + 2) * SIM_HZ);
    expect(sent(sim)).toBe(true);
    const hash = stateHash(sim.snapshot(null, "t", ""));
    expect(stateHash(between.snapshot(null, "t", ""))).toBe(hash);
    expect(stateHash(onWay.snapshot(null, "t", ""))).toBe(hash);
  });
});

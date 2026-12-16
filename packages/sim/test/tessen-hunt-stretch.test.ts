import { describe, expect, it } from "vitest";
import { type DomainState, type SaveSnapshot, TESSEN_HUNT, gameDayOf, isTessenHuntRollFlag, tessenHuntFlag, tessenSquadDue, tessenSquadFlag } from "@seki/core";
import {
  CLINIC_WAKE_SPOT,
  SIM_HZ,
  Simulation,
  TESSEN_SQUAD_BACK_PREFIX,
  TESSEN_SQUAD_LATE_SECONDS,
  ground,
  stateHash,
  tessenHuntCars,
  tessenHuntStretch,
  tessenSquadBack,
  tessenSquadBackFlag,
} from "../src";
import { run, teleportPlayer } from "./helpers";

/*
 * G-934: the flags of Tessen's hunt outlived the squad they were of. Gone back from where no way led
 * to her (G-922), the squad waited past the stretch of the day it went back in, so no roll came
 * then and, once she stood where a way led, it came in at once, unwarned, hours after the warning.
 * One on its way with no entry where she was (the clinic) waited for one for good. Now the squad
 * gone back, and the entries it found no way from, are the stretch's: past it the next roll warns
 * her as any does (the user's decision of 17.11). One on its way is gone once it is late past its
 * tick as the wait's refusal allows (#682): a squad never comes in long after the warning. Since
 * ADR-0116 stage 6b2 the squad comes by car and no longer goes back from an entry: a squad gone back
 * is a save's from before it, and the entries no way led from are dropped at once.
 */

type Holder = { holder: { domain: DomainState } };
const setDomain = (sim: Simulation, change: (d: DomainState) => DomainState): void => {
  const holder = (sim as unknown as Holder).holder;
  holder.domain = change(holder.domain);
};
const squad = (sim: Simulation) => [...sim.world].filter((e) => e.security && e.enemy?.type === "tessen_guard" && (e.health?.current ?? 0) > 0);
/** The squad sent: its cars on their way (stage 6b2), or its men in the city. */
const sent = (sim: Simulation): boolean => tessenHuntCars(sim.domain.flags).length > 0 || squad(sim).length > 0;
const waylessFlags = (sim: Simulation) => sim.domain.flags.filter((f) => f.startsWith("tessen-hunt-wayless:"));
/** The deptak's east end, a lane by her: the hunt's car comes there. */
const OUT = ground(450, -96);

/** On the hunt's first day, with Tessen at -60, with `flags` of the hunt besides. */
const hunted = (seed: number, ...flags: string[]): Simulation => {
  const sim = Simulation.create({ seed, crowd: "off", traffic: "off" });
  const day = gameDayOf(sim.domain.clock);
  // Tessen at 0: at -60 the patrols on the street see her and Tessen's heat is up (ADR-0116 stage 6), its men the heat's.
  setDomain(sim, (d) => ({ ...d, flags: [...d.flags, tessenHuntFlag(day + TESSEN_HUNT.days), ...flags] }));
  return sim;
};

/** A save from before stage 6b2: the squad gone back in this stretch from where no way led to her, with an entry no way led from; she in the Trybunał's block, where no lane leads to her. */
const goneBack = (seed: number): Simulation => {
  const probe = Simulation.create({ seed, crowd: "off", traffic: "off" });
  const stretch = tessenHuntStretch(probe.domain.clock);
  const sim = hunted(seed, tessenSquadBackFlag(TESSEN_HUNT.squadMin, probe.domain.clock), `tessen-hunt-wayless:3@608,0,-5@${stretch}`);
  teleportPlayer(sim, ground(608, -5), 0);
  run(sim, SIM_HZ);
  expect(tessenSquadBack(sim.domain.flags)).toMatchObject({ stretch: tessenHuntStretch(sim.domain.clock) });
  return sim;
};

const wait = (sim: Simulation, hours: number): void => {
  sim.enqueue({ type: "wait", minutes: hours * 60 });
  run(sim, 1);
};

/** Seconds from now to the first one the squad is in (once a second); null if it is not in `limit` s. */
const cameIn = (sim: Simulation, limit: number): number | null => {
  for (let s = 1; s <= limit; s++) {
    run(sim, SIM_HZ);
    if (sent(sim)) return s;
  }
  return null;
};

describe("the hunt's flags of a squad are its stretch's (G-934)", () => {
  it.each([7, 11])("seed %i: gone back, past its stretch the squad is gone and the next roll warns her before one comes in", (seed) => {
    const sim = goneBack(seed);
    // No squad comes in at an entry any more: a save's entries no way led from are dropped at once.
    expect(waylessFlags(sim)).toEqual([]);
    // In its stretch it waits for her: no roll.
    run(sim, 3 * SIM_HZ);
    expect(tessenSquadBack(sim.domain.flags)).not.toBeNull();
    expect(tessenSquadDue(sim.domain.flags)).toBeNull();
    wait(sim, 10);
    teleportPlayer(sim, OUT, 0);
    run(sim, SIM_HZ);
    expect(sim.domain.flags.filter((f) => f.startsWith(TESSEN_SQUAD_BACK_PREFIX))).toEqual([]);
    expect(waylessFlags(sim)).toEqual([]);
    // The stretch's roll put a squad on its way, the HUD's warning (G-911), 20-40 s ahead.
    const due = tessenSquadDue(sim.domain.flags);
    expect(due).not.toBeNull();
    expect(sim.domain.flags.filter(isTessenHuntRollFlag)).toEqual([expect.stringMatching(`@${tessenHuntStretch(sim.domain.clock)}$`)]);
    const came = cameIn(sim, 60);
    expect(came).not.toBeNull();
    expect(came!).toBeGreaterThanOrEqual(TESSEN_HUNT.delayMinSeconds - 2);
    expect(tessenHuntCars(sim.domain.flags).length).toBe(Math.ceil(due!.size / 2));
  });

  it("in its stretch, once she is where a lane leads, the squad gone back comes by car at once, with no new warning", () => {
    const sim = goneBack(7);
    teleportPlayer(sim, OUT, 0);
    run(sim, SIM_HZ);
    expect(sim.domain.flags.filter((f) => f.startsWith(TESSEN_SQUAD_BACK_PREFIX))).toEqual([]);
    expect(tessenSquadDue(sim.domain.flags)).toBeNull();
    expect(tessenHuntCars(sim.domain.flags)).toHaveLength(1);
    expect(squad(sim)).toEqual([]);
  });

  it("a squad on its way with no entry where she is (the clinic) is gone once late; out of it, the next roll warns her first", () => {
    const sim = hunted(3);
    teleportPlayer(sim, CLINIC_WAKE_SPOT, 0);
    const due = sim.tick + 2 * SIM_HZ;
    setDomain(sim, (d) => ({ ...d, flags: [...d.flags, tessenSquadFlag(TESSEN_HUNT.squadMin, due)] }));
    run(sim, due + TESSEN_SQUAD_LATE_SECONDS * SIM_HZ - sim.tick + SIM_HZ);
    expect(tessenSquadDue(sim.domain.flags)).toBeNull();
    expect(sent(sim)).toBe(false);
    // Past its stretch, still where no entry is: no roll, nothing on its way.
    wait(sim, 10);
    run(sim, 3 * SIM_HZ);
    expect(sim.domain.flags.some((f) => f.startsWith("tessen-hunt-squad:") || f.startsWith(TESSEN_SQUAD_BACK_PREFIX))).toBe(false);
    teleportPlayer(sim, OUT, 0);
    run(sim, SIM_HZ);
    expect(tessenSquadDue(sim.domain.flags)).not.toBeNull();
    expect(cameIn(sim, 60)!).toBeGreaterThanOrEqual(TESSEN_HUNT.delayMinSeconds - 2);
  });

  it("a squad on its way comes in at its tick in the next stretch: it was warned", () => {
    const sim = hunted(3);
    teleportPlayer(sim, OUT, 0);
    const due = sim.tick + 5 * SIM_HZ;
    const flag = tessenSquadFlag(TESSEN_HUNT.squadMin, due);
    setDomain(sim, (d) => ({ ...d, flags: [...d.flags, flag] }));
    wait(sim, 10);
    run(sim, 2 * SIM_HZ);
    expect(sim.domain.flags).toContain(flag);
    expect(sent(sim)).toBe(false);
    expect(cameIn(sim, 10)).not.toBeNull();
    expect(tessenSquadDue(sim.domain.flags)).toBeNull();
  });

  it("a save of v44 with the squad gone back by its size alone is of a stretch past: the next roll warns her", () => {
    const sim = hunted(3, `${TESSEN_SQUAD_BACK_PREFIX}${TESSEN_HUNT.squadMin}`, "tessen-hunt-wayless:0@1,2,3");
    teleportPlayer(sim, OUT, 0);
    run(sim, SIM_HZ);
    expect(tessenSquadBack(sim.domain.flags)).toBeNull();
    expect(waylessFlags(sim)).toEqual([]);
    expect(tessenSquadDue(sim.domain.flags)).not.toBeNull();
    expect(cameIn(sim, 60)!).toBeGreaterThanOrEqual(TESSEN_HUNT.delayMinSeconds - 2);
  });

  it("a save while the squad waits gone back loads to the same state past its stretch", () => {
    const sim = goneBack(7);
    const loaded = Simulation.fromSnapshot(JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))) as SaveSnapshot, undefined, "off", "off");
    for (const s of [sim, loaded]) {
      wait(s, 10);
      teleportPlayer(s, OUT, 0);
      run(s, 3 * SIM_HZ);
    }
    expect(tessenSquadBack(sim.domain.flags)).toBeNull();
    expect(tessenSquadDue(loaded.domain.flags)).toEqual(tessenSquadDue(sim.domain.flags));
    expect(tessenSquadDue(sim.domain.flags)).not.toBeNull();
    expect(stateHash(loaded.snapshot(null, "t", ""))).toBe(stateHash(sim.snapshot(null, "t", "")));
  });
});

describe("a squad's flag that does not read (G-923)", () => {
  it("one of a broken save (no tick) holds no roll back: it goes, and the next roll warns her", () => {
    const sim = hunted(7, "tessen-hunt-squad:2@abc");
    expect(tessenSquadDue(sim.domain.flags)?.tick).toBeNaN();
    teleportPlayer(sim, OUT, 0);
    run(sim, 2 * SIM_HZ);
    expect(sim.domain.flags).not.toContain("tessen-hunt-squad:2@abc");
    // The roll of the stretch comes as without it: a squad on its way, with its tick.
    const due = tessenSquadDue(sim.domain.flags);
    expect(sim.domain.flags.some(isTessenHuntRollFlag)).toBe(true);
    expect(Number.isFinite(due?.tick ?? Number.NaN)).toBe(true);
  });
});

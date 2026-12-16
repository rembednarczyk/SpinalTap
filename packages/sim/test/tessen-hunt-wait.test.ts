import { describe, expect, it } from "vitest";
import { type DomainState, SECONDS_PER_HOUR, TESSEN_HUNT, gameDayOf, isTessenHuntRollFlag, tessenHuntFlag, tessenHuntRollFlag, tessenSquadDue, tessenSquadFlag } from "@seki/core";
import {
  CLINIC_WAKE_SPOT,
  SIM_HZ,
  Simulation,
  TESSEN_SQUAD_BACK_PREFIX,
  TESSEN_SQUAD_LATE_SECONDS,
  ground,
  tessenHuntCars,
  tessenHuntStretch,
  tessenSquadAfterHer,
  tessenSquadBack,
  tessenSquadBackFlag,
} from "../src";
import { run, teleportPlayer } from "./helpers";

/*
 * ADR-0082, after the playtest of 17.11: while a squad of Tessen's hunt is after her, she cannot
 * wait. On its way (G-911) to its tick and 20 s past it (round 3), and in the city on its feet; gone back to wait for her where a way leads
 * (G-922) only in the stretch of the day it went back in (round 2 of 17.11); not once the hunt is
 * over, nor once a squad that lost her went home. Since ADR-0116 stage 6b2 the squad comes by car: on its way in it
 * too, and the squad gone back is only a save's from before it. The `wait` command
 * refuses nothing (ADR-0017): the window asks `tessenSquadAfterHer`, as it asks for a fight.
 */

type Holder = { holder: { domain: DomainState } };
const setDomain = (sim: Simulation, change: (d: DomainState) => DomainState): void => {
  const holder = (sim as unknown as Holder).holder;
  holder.domain = change(holder.domain);
};
const squad = (sim: Simulation) => [...sim.world].filter((e) => e.security && e.enemy?.type === "tessen_guard" && (e.health?.current ?? 0) > 0);
const afterHer = (sim: Simulation) => tessenSquadAfterHer(sim.world, sim.domain, sim.tick);

const STRETCH = TESSEN_HUNT.everyHours * SECONDS_PER_HOUR;
/** The clock moved to `second` s into the next stretch of the day (negative: before its start). */
const toNextStretch = (sim: Simulation, second: number): void =>
  setDomain(sim, (d) => ({ ...d, clock: { ...d.clock, seconds: d.clock.seconds - (d.clock.seconds % STRETCH) + STRETCH + second } }));

/**
 * On the hunt's first day on the deptak's east end, a lane by her, with `flags` of the hunt besides. Tessen at 0: at -60
 * the patrols on the street see her and Tessen's heat is up (ADR-0116 stage 6), its men the heat's.
 */
const hunted = (seed: number, ...flags: string[]): Simulation => {
  const sim = Simulation.create({ seed, crowd: "off", traffic: "off" });
  const day = gameDayOf(sim.domain.clock);
  setDomain(sim, (d) => ({ ...d, flags: [...d.flags, tessenHuntFlag(day + TESSEN_HUNT.days), ...flags] }));
  teleportPlayer(sim, ground(450, -96), 0);
  return sim;
};

/** Once a second, up to `limit` s, until the hunt's cars went back to their beats (their flags down); whether they did. */
const carsGone = (sim: Simulation, limit: number): boolean => {
  for (let s = 0; s < limit && tessenHuntCars(sim.domain.flags).length > 0; s++) run(sim, SIM_HZ);
  return tessenHuntCars(sim.domain.flags).length === 0;
};

/** Once a second, up to `limit` s, until the hunt's car is in `stage`; whether it got there. */
const carIn = (sim: Simulation, stage: string, limit: number): boolean => {
  for (let s = 0; s < limit; s++) {
    if (sim.session.police.units.some((u) => tessenHuntCars(sim.domain.flags).includes(u.id) && u.stage === stage)) return true;
    run(sim, SIM_HZ);
  }
  return false;
};

describe("no waiting with Tessen's squad after her (ADR-0082, 17.11)", () => {
  it("the hunt alone, with no squad out, lets her wait", () => {
    expect(afterHer(hunted(3))).toBe(false);
  });

  it("a squad on its way refuses it, until the hunt is over", () => {
    const sim = hunted(3, tessenSquadFlag(TESSEN_HUNT.squadMin, 30 * SIM_HZ));
    expect(afterHer(sim)).toBe(true);
    run(sim, SIM_HZ);
    expect(tessenSquadDue(sim.domain.flags)).not.toBeNull();
    expect(afterHer(sim)).toBe(true);
    // Three days on: the hunt and its flags are gone.
    setDomain(sim, (d) => ({ ...d, clock: { ...d.clock, seconds: (gameDayOf(d.clock) + TESSEN_HUNT.days) * 86_400 + 3600 } }));
    expect(afterHer(sim)).toBe(false);
    run(sim, 2);
    expect(sim.domain.flags.some((f) => f.startsWith("tessen-hunt"))).toBe(false);
    expect(afterHer(sim)).toBe(false);
  });

  it("a squad on its way with no entry where she is (the clinic) refuses it to its tick and 20 s past it, then it is gone and she waits", () => {
    expect(TESSEN_SQUAD_LATE_SECONDS).toBe(TESSEN_HUNT.delayMinSeconds);
    const sim = hunted(3);
    teleportPlayer(sim, CLINIC_WAKE_SPOT, 0);
    const due = sim.tick + 2 * SIM_HZ;
    const flag = tessenSquadFlag(TESSEN_HUNT.squadMin, due);
    setDomain(sim, (d) => ({ ...d, flags: [...d.flags, flag] }));
    const late = due + TESSEN_SQUAD_LATE_SECONDS * SIM_HZ;
    run(sim, late - 1 - sim.tick);
    // No entry 60 m from the clinic: its flag waits, the squad is not in, she is refused.
    expect(sim.domain.flags).toContain(flag);
    expect(squad(sim)).toEqual([]);
    expect(afterHer(sim)).toBe(true);
    run(sim, 1);
    expect(sim.tick).toBe(late);
    expect(afterHer(sim)).toBe(false);
    // Late as that, it is gone on the hunt's next look (G-934): it never comes in long after her warning.
    run(sim, SIM_HZ);
    expect(sim.domain.flags).not.toContain(flag);
    // Still none in a minute and a half on: she keeps her wait.
    run(sim, 90 * SIM_HZ);
    expect(tessenSquadDue(sim.domain.flags)).toBeNull();
    expect(squad(sim)).toEqual([]);
    expect(afterHer(sim)).toBe(false);
  });

  it("a squad gone back to wait for her where a way leads refuses it in the stretch it went back in, not past it (G-922)", () => {
    // A save from before stage 6b2, the squad gone back in this stretch; she in the Trybunał's block, where no lane leads to her.
    const sim = hunted(7);
    setDomain(sim, (d) => ({ ...d, flags: [...d.flags, tessenSquadBackFlag(TESSEN_HUNT.squadMin, d.clock)] }));
    teleportPlayer(sim, ground(608, -5), 0);
    run(sim, SIM_HZ);
    const back = tessenSquadBack(sim.domain.flags);
    expect(back).toMatchObject({ size: TESSEN_HUNT.squadMin, stretch: tessenHuntStretch(sim.domain.clock) });
    // Gone back, it is no roll's: no roll comes while it waits (G-934).
    expect(sim.domain.flags.some(isTessenHuntRollFlag)).toBe(false);
    expect(squad(sim)).toEqual([]);
    expect(tessenSquadDue(sim.domain.flags)).toBeNull();
    expect(afterHer(sim)).toBe(true);
    // To the stretch's last second it refuses; from the next one's first, she waits.
    toNextStretch(sim, -1);
    expect(afterHer(sim)).toBe(true);
    toNextStretch(sim, 0);
    expect(tessenSquadBack(sim.domain.flags)).not.toBeNull();
    expect(afterHer(sim)).toBe(false);
  });

  it("a save of v44 with the squad gone back by its size alone lets her wait; the next roll's squad comes in, with its warning (G-934)", () => {
    const sim = hunted(3, `${TESSEN_SQUAD_BACK_PREFIX}${TESSEN_HUNT.squadMin}`);
    expect(tessenSquadBack(sim.domain.flags)).toMatchObject({ size: TESSEN_HUNT.squadMin, stretch: null });
    expect(afterHer(sim)).toBe(false);
    run(sim, 2 * SIM_HZ);
    expect(tessenSquadBack(sim.domain.flags)).toBeNull();
    const due = tessenSquadDue(sim.domain.flags);
    expect(due).not.toBeNull();
    expect(squad(sim)).toEqual([]);
    run(sim, due!.tick - sim.tick + SIM_HZ);
    expect(tessenHuntCars(sim.domain.flags)).toHaveLength(Math.ceil(due!.size / 2));
  });

  it("the flag of a squad gone back keeps the stretch of the roll", () => {
    const sim = hunted(3);
    expect(tessenSquadBackFlag(3, sim.domain.clock)).toBe(`${TESSEN_SQUAD_BACK_PREFIX}3@${tessenHuntStretch(sim.domain.clock)}`);
    expect(tessenHuntRollFlag("x", sim.domain.clock)).toBe(`tessen-hunt-roll:x@${tessenHuntStretch(sim.domain.clock)}`);
  });

  it("a squad in its car and out of it refuses it; once it lost her, got back in and its car went back, she waits", () => {
    const sim = hunted(3, tessenSquadFlag(TESSEN_HUNT.squadMin, 0));
    run(sim, SIM_HZ);
    expect(squad(sim)).toEqual([]);
    expect(sim.domain.flags.some((f) => f.startsWith("tessen-hunt-squad:") || f.startsWith(TESSEN_SQUAD_BACK_PREFIX))).toBe(false);
    expect(afterHer(sim)).toBe(true);
    expect(carIn(sim, "engage", 20)).toBe(true);
    expect(squad(sim).length).toBe(TESSEN_HUNT.squadMin);
    expect(afterHer(sim)).toBe(true);
    // She is off 150 m along the deptak, and they gave up her trail: back in the car, it goes.
    teleportPlayer(sim, ground(300, -84), 0);
    for (const g of squad(sim)) g.ai = { ...g.ai!, alerted: false, lastKnown: null, lost: 0 };
    expect(carsGone(sim, 30)).toBe(true);
    expect(squad(sim)).toEqual([]);
    expect(afterHer(sim)).toBe(false);
  });

  it("knocked out, the squad is not after her once its car went back", () => {
    const sim = hunted(3, tessenSquadFlag(TESSEN_HUNT.squadMin, 0));
    expect(carIn(sim, "engage", 20)).toBe(true);
    for (const g of squad(sim)) g.health = { current: 0, max: g.health!.max };
    expect(afterHer(sim)).toBe(true);
    expect(carsGone(sim, 30)).toBe(true);
    expect(afterHer(sim)).toBe(false);
  });
});

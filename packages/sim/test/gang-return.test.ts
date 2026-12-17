import { describe, expect, it } from "vitest";
import { contractTag } from "@seki/core";
import { type Entity, type Simulation, gangerEntity, ground } from "../src";
import { territoryMembers } from "../src/world/gang-return";
import { byKey, run, streetSim, teleportPlayer } from "./helpers";

/*
 * The gangs come back (ADR-0119 §8, stage E6; the user's answer 4 of 6.12): a killed member of a
 * territory loses its `dead:<key>` after a wait of an hour (or past a dawn), or once she is in
 * another district with its chunk asleep, and comes back new with its chunk. A contract's ganger
 * killed there keeps its flag: it never comes back.
 */

const KEY = "hebi-kapucynska-alley-1";
const CONTRACT_KEY = "c9-g0";
/** The alley's group stands round (153.1, -132) on Krakowskie Przedmieście. */
const BY_ALLEY = ground(153, -126);
/** 60 m off it in the same district: its body cleared away (ADR-0119 E2), its chunk still loaded. */
const OFF_ALLEY = ground(153, -66);
/** The bazaar's halls on Podzamcze: another district, the alley's chunk asleep. */
const PODZAMCZE = ground(660, 372);

const go = (sim: Simulation, at: ReturnType<typeof ground>): void => {
  teleportPlayer(sim, at);
  run(sim, 30);
};

const dead = (sim: Simulation, key: string): boolean => sim.domain.flags.includes(`dead:${key}`);

/** Killed by nobody (no grudge, no provocation), with nobody to see it: its body lies under its key. */
const kill = (sim: Simulation, e: Entity): void => {
  e.health = { ...e.health!, current: 0 };
  sim.step();
};

const wait = (sim: Simulation, minutes: number): void => {
  sim.enqueue({ type: "wait", minutes });
  sim.step();
};

/** By the alley with its member and a contract's ganger beside it, both killed. */
const killedByTheAlley = (): Simulation => {
  const sim = streetSim({ seed: 3 });
  go(sim, BY_ALLEY);
  const member = byKey(sim, KEY)!;
  expect(member.ai?.territory).toBe("kapucynska-alley");
  // Nobody else about to find the bodies and fight on: the others of the group come back with the chunk as they were.
  for (const g of [...sim.world.with("ai")]) if (g !== member) sim.world.remove(g);
  member.ai!.alerted = true;
  const at = { ...member.position, x: member.position.x + 2 };
  const hired = sim.world.add(gangerEntity(9000, { key: CONTRACT_KEY, position: at, yaw: 0 }, contractTag("c9"), 80, sim.streamer.chunkIdAt(at)));
  kill(sim, member);
  kill(sim, hired);
  expect([dead(sim, KEY), dead(sim, CONTRACT_KEY)]).toEqual([true, true]);
  return sim;
};

/** Back by the alley: the member there again, new. */
const expectBackNew = (sim: Simulation): void => {
  go(sim, PODZAMCZE);
  go(sim, BY_ALLEY);
  const back = byKey(sim, KEY);
  expect(back?.downed).toBeUndefined();
  expect(back?.health?.current).toBe(back?.health?.max);
  expect(back?.ai?.alerted).toBe(false);
  expect(back?.lastHitBy).toBeUndefined();
  expect(byKey(sim, CONTRACT_KEY)).toBeUndefined();
};

describe("the gangs come back (ADR-0119 E6)", () => {
  it("brings a killed member back after a wait of an hour, not a contract's ganger", () => {
    const sim = killedByTheAlley();
    go(sim, OFF_ALLEY);
    expect(byKey(sim, KEY)).toBeUndefined();
    // Two half-hour waits are no wait of an hour (21:00 to 22:00, no dawn between).
    wait(sim, 30);
    wait(sim, 30);
    expect(dead(sim, KEY)).toBe(true);
    wait(sim, 60);
    expect([dead(sim, KEY), dead(sim, CONTRACT_KEY)]).toEqual([false, true]);
    expectBackNew(sim);
    expect(dead(sim, CONTRACT_KEY)).toBe(true);
  });

  it("brings a killed member back once she is in another district with its chunk asleep", () => {
    const sim = killedByTheAlley();
    go(sim, PODZAMCZE);
    expect(sim.streamer.isLoaded(territoryMembers().get(KEY)!.chunk)).toBe(false);
    expect([dead(sim, KEY), dead(sim, CONTRACT_KEY)]).toEqual([false, true]);
    expectBackNew(sim);
  });

  it("keeps the flag while she stays in the district, without a wait", () => {
    const sim = killedByTheAlley();
    go(sim, OFF_ALLEY);
    run(sim, 60);
    expect(dead(sim, KEY)).toBe(true);
  });

  it("knows the 28 members of the territories, none of them a contract's or a quest's", () => {
    const members = territoryMembers();
    expect(members.size).toBe(28);
    expect([...members.values()].every((m) => m.chunk !== "")).toBe(true);
  });
});

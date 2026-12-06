import { describe, expect, it } from "vitest";
import { type Contract, DIFFICULTY_PRESETS, HACK_GRACE_SECONDS, contractFailedFlag } from "@seki/core";
import { W3_ITEM_SPOTS, W3_TERMINAL_SPOTS, GENZO_SPOT, SIM_HZ, Simulation, w3, ground } from "../src";
import { byKey, input, run, teleportPlayer } from "./helpers";
import { alarmed, expectSameAfterLoad, hash, livingOf, peopleOf, reload, roundTrip, taken } from "./contract-save-helpers";

/** Saving and loading after a contract has ended while its people still stand in the world (G-178). */

/**
 * Made on first use and kept: a long run is split into one case per stretch, each asking for the
 * stretches before it, as one case of the whole run went past the 20 s limit under coverage (G-390,
 * as G-357). The cases note what they check when the stretch is made, so their order does not matter.
 */
const once = <T>(make: () => T): (() => T) => {
  let made: { value: T } | undefined;
  return () => (made ??= { value: make() }).value;
};

describe("save and load after a contract has ended (G-178)", () => {
  it("the guards of an infiltration lost to the alarm are still there after loading, and still fighting", () => {
    const { sim, id } = alarmed(60);
    // Five guards (a job of the docks' level 16 sends its template's most, ADR-0059), the hook's man and the item.
    expect(peopleOf(sim, id)).toHaveLength(7);
    const hpBefore = sim.player()!.health!.current;
    expectSameAfterLoad(sim, id);
    // They kept shooting at her, in the loaded game as in the saved one.
    expect(sim.player()!.health!.current).toBeLessThan(hpBefore);
  });

  it("the guards killed after the alarm stay dead after loading", () => {
    const { sim, id } = alarmed(10);
    for (const e of [...sim.world].filter((x) => x.key?.startsWith(`${id}-g`) && x.health)) e.health = { current: 0, max: e.health!.max };
    sim.step();
    // Their corpses lie on (ADR-0119 E1): none stands, and the load brings back the same.
    expect(livingOf(sim, id).filter((k) => k.includes("-g"))).toEqual([]);
    expectSameAfterLoad(sim, id);
  });

  describe("saved away from the docks, the guards of the alarm wait at the office in both games", () => {
    const far = once(() => {
      const { sim, id } = alarmed(10);
      const guards = peopleOf(sim, id);
      // Far off, and landed: a fall in progress is not saved (ADR-0021).
      teleportPlayer(sim, ground(GENZO_SPOT.x + 2000, GENZO_SPOT.z));
      return { sim, id, guards };
    });
    const pinned = (sim: Simulation, id: string) => peopleOf(sim, id).filter((k) => k.includes("-g"));
    // The 120 steps to landing, the dearest first, while the guards still chase her 2 km off.
    const stretches = [6, 8, 8, 10, 28, 30, 30];
    const away: string[][] = [];
    const awayUpTo = (n: number): string[] => {
      const { sim, id } = far();
      while (away.length < n) {
        run(sim, stretches[away.length]!);
        away.push(pinned(sim, id));
      }
      return away[n - 1]!;
    };
    for (const n of stretches.keys()) {
      const steps = stretches.slice(0, n + 1).reduce((a, b) => a + b, 0);
      it(`far off, every guard is still there after ${steps} steps`, () => {
        const atDocks = far().guards.filter((k) => k.includes("-g"));
        expect(atDocks.length).toBeGreaterThan(0);
        expect(awayUpTo(n + 1)).toEqual(atDocks);
      });
    }
    const saved = once(() => {
      const { sim, id } = far();
      awayUpTo(stretches.length);
      const loaded = reload(sim);
      return { loaded, people: [peopleOf(loaded, id), peopleOf(sim, id)], hashes: [hash(loaded), hash(sim)] };
    });
    it("saved there, the loaded game is the saved one", () => {
      const { people, hashes } = saved();
      expect(people[0]).toEqual(people[1]);
      expect(hashes[0]).toBe(hashes[1]);
    });
    const back = once(() => {
      const { sim, id } = far();
      const { loaded } = saved();
      // Only the people are compared from here: 2 km east of Genzō is off the map, she dies of the
      // fall, and a save of a dead player (the game makes none) loads her alive, so the alerted
      // guards count the time they have lost her on (G-185; alive on the map they do not part).
      for (const s of [sim, loaded]) {
        teleportPlayer(s, w3(2492, 0, 418));
        run(s, 5);
      }
      return [peopleOf(sim, id), peopleOf(loaded, id)];
    });
    it("back at the docks, the guards wait at the office in both games", () => {
      const { guards } = far();
      expect(back()).toEqual([guards, guards]);
    });
  });

  describe("an infiltration done (data taken unseen) keeps its calm guards, cleared and then paid, no more and no fewer", () => {
    const cleared = (): { sim: Simulation; c: Contract } => {
      const { sim, c } = taken(8, 0, w3(2492, 0, 418), "infiltrate");
      const spot = W3_ITEM_SPOTS.tessen_office!;
      teleportPlayer(sim, ground(spot.x + 1.1, spot.z), -Math.PI / 2);
      sim.step(input({ interact: true, crouch: true }));
      expect(sim.domain.contracts.active?.status).toBe("cleared");
      return { sim, c };
    };
    it("cleared", () => {
      const done = cleared();
      expect(peopleOf(done.sim, done.c.id).filter((k) => k.includes("-g")).length).toBe(done.c.targets);
      expectSameAfterLoad(done.sim, done.c.id);
    });
    it("paid", () => {
      const paid = cleared();
      paid.sim.enqueue({ type: "complete-contract" });
      paid.sim.step();
      expect(paid.sim.domain.contracts.active).toBeNull();
      expect(paid.sim.domain.contracts.completed).toBe(1);
      expect(paid.sim.snapshot(null, "t", "").endedContract?.contract.id).toBe(paid.c.id);
      expectSameAfterLoad(paid.sim, paid.c.id);
    });
  });

  for (const [label, completed, difficulty] of [
    ["normal", 0, undefined],
    ["normal", 3, undefined],
    ["hard", 0, DIFFICULTY_PRESETS.hard],
  ] as const) {
    it(`the guards of a paid job are as tough after loading as before, not toughened by its own pay (${label}, ${completed} done)`, () => {
      const { sim, c } = taken(8, completed, w3(2492, 0, 418), "infiltrate", difficulty);
      const spot = W3_ITEM_SPOTS.tessen_office!;
      teleportPlayer(sim, ground(spot.x + 1.1, spot.z), -Math.PI / 2);
      sim.step(input({ interact: true, crouch: true }));
      sim.enqueue({ type: "complete-contract" });
      sim.step();
      expect(sim.domain.contracts.completed).toBe(completed + 1);
      const loaded = reload(sim);
      const health = (x: Simulation) =>
        peopleOf(x, c.id)
          .filter((k) => k.includes("-g"))
          .map((k) => byKey(x, k)?.health);
      expect(health(sim)).toHaveLength(c.targets);
      expect(health(loaded)).toEqual(health(sim));
      expectSameAfterLoad(sim, c.id);
    });
  }

  it("a hack lost by walking off the terminal keeps its wave after loading (another seed, another job)", () => {
    const { sim, c } = taken(9, 0, ground(GENZO_SPOT.x + 0.4, GENZO_SPOT.z - 2), "hack");
    const t = W3_TERMINAL_SPOTS.quay_terminal!;
    teleportPlayer(sim, ground(t.x, t.z - 1.4), 0);
    sim.step(input({ interact: true }));
    teleportPlayer(sim, ground(t.x, t.z - 12), 0);
    run(sim, HACK_GRACE_SECONDS * SIM_HZ + 1);
    expect(sim.domain.flags).toContain(contractFailedFlag(c.id));
    const wave = peopleOf(sim, c.id);
    expect(wave.filter((k) => k.includes("-g")).length).toBe(c.targets);
    const loaded = reload(sim);
    expect(peopleOf(loaded, c.id)).toEqual(wave);
    expect(hash(loaded)).toBe(hash(sim));
    // The wave has shot her dead by now, and a save of a dead player (the game makes none) loads
    // her alive, so the wave goes on firing at her (G-185): the people are what is compared.
    for (let i = 0; i < 10 * 60; i++) {
      sim.step();
      loaded.step();
      expect(peopleOf(loaded, c.id)).toEqual(peopleOf(sim, c.id));
    }
  });

  it("a job lost with nobody alerted, out of time far from its site, brings nobody back on loading", () => {
    const { sim, c } = taken(4242, 5, w3(2492, 0, 418), "infiltrate");
    const snap = roundTrip(sim.snapshot(null, "t", ""));
    const late = { ...snap, domain: { ...snap.domain, contracts: { ...snap.domain.contracts, active: { ...c, deadlineTick: snap.tick + 2 } } } };
    const timed = Simulation.fromSnapshot(late);
    teleportPlayer(timed, ground(GENZO_SPOT.x + 0.4, GENZO_SPOT.z - 2), 0);
    run(timed, 3);
    expect(timed.domain.contracts.active).toBeNull();
    expect(timed.domain.flags).toContain(contractFailedFlag(c.id));
    expectSameAfterLoad(timed, c.id);
  });

  it("with no job ever taken nothing is saved for one", () => {
    const sim = Simulation.create({ seed: 1 });
    run(sim, 5);
    expect(sim.snapshot(null, "t", "").endedContract).toBeUndefined();
  });

  it("saves the ended job only once no other is in the log", () => {
    const { sim, id } = alarmed(0);
    expect(sim.snapshot(null, "t", "").endedContract?.contract.id).toBe(id);
    sim.enqueue({ type: "accept-contract", kind: "infiltrate" });
    sim.step();
    expect(sim.domain.contracts.active?.id).not.toBe(id);
    expect(sim.snapshot(null, "t", "").endedContract).toBeUndefined();
  });
});

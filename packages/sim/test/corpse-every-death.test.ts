import { describe, expect, it } from "vitest";
import { type Contract, type DomainState, QUICKHACKS, type Vec3, stowedSpotFlag } from "@seki/core";
import { EYE_HEIGHT, SIM_HZ, Simulation, W3_CORE_BLIND_SPOT, W3_STATION_SPOTS, type Entity, w3 } from "../src";
import { input, run, teleportPlayer } from "./helpers";
import { besideHer, corpse, expectCorpse, gangerAt, kills, plac, withBaton, withSmg } from "./corpse-scenes";
import { atTheWheel, press, record, roll, untilStrike, walker } from "./strike-helpers";

/*
 * ADR-0119 E1: every death leaves a corpse, whatever dealt it (a shot, a blow, a quickhack, a fall,
 * a charge's blast, a car), with the cause on it; the same body she can carry and hide, and one of
 * a struck passer-by that sleeps with its chunk does not come back.
 */

const FIRE = input({ fire: true, lookPitch: 0 });

/** Steps `frame` while `g` stands, at most `steps` times. */
const until = (sim: Simulation, g: Entity, steps: number, frame = input()): void => {
  for (let i = 0; i < steps && sim.world.has(g); i++) sim.step(frame);
};

describe("every death leaves a corpse with its cause (ADR-0119 E1)", () => {
  it("shot: a ganger she shoots down lies where it fell, of `shot`, its bag beside it", () => {
    const sim = plac(withSmg);
    sim.step();
    const g = gangerAt(sim, 4100, besideHer(sim, 0, 5));
    const killed = kills(sim);
    until(sim, g, 60, FIRE);
    const c = expectCorpse(sim, g, "shot", killed);
    expect(c.downed.death?.byPlayer).toBe(true);
    expect(c.position).toEqual(g.position);
  });

  it("melee: struck down with her baton, of `melee`", () => {
    const sim = plac(withBaton);
    sim.step();
    const g = gangerAt(sim, 4101, besideHer(sim, 0, 1.3));
    const killed = kills(sim);
    until(sim, g, 90, input({ fire: true }));
    expect(expectCorpse(sim, g, "melee", killed).downed.death?.byPlayer).toBe(true);
  });

  it("quickhack: a Short Circuit that kills, of `hack`", () => {
    const sim = plac();
    sim.step();
    const g = gangerAt(sim, 4102, besideHer(sim, 0, 5));
    const me = sim.player()!;
    me.pitch = Math.atan2(me.position.y + EYE_HEIGHT - (g.position.y + 1.25), 5);
    const killed = kills(sim);
    sim.step(input({ scan: true, quickhack: 4, lookPitch: 0 }));
    until(sim, g, Math.ceil(QUICKHACKS.short_circuit.upload * SIM_HZ) + 2, input({ scan: true, lookPitch: 0 }));
    expectCorpse(sim, g, "hack", killed);
  });

  it("fall: dropped from 16 m it dies of the landing, of `fall`, nobody's doing", () => {
    const sim = plac();
    sim.step();
    const at = besideHer(sim, 6, 0);
    const g = gangerAt(sim, 4103, { ...at, y: at.y + 16 }, 80);
    g.prevPosition = { ...g.position };
    const killed = kills(sim);
    until(sim, g, 3 * SIM_HZ);
    const c = expectCorpse(sim, g, "fall", killed);
    expect(c.downed.death?.byPlayer).toBe(false);
    expect(c.position.y).toBeLessThan(at.y + 1);
  });

  it("blast: a ganger by W-3's line when her charge goes off, of `blast`", () => {
    const sim = Simulation.create({ seed: 3 });
    teleportPlayer(sim, W3_CORE_BLIND_SPOT, 0);
    sim.step();
    sim.enqueue({ type: "accept-contract", kind: "sabotage" });
    sim.step();
    const c = sim.domain.contracts.active!;
    expect(c.kind).toBe("sabotage");
    // Her charge on S2, its fuse at the next step (the loud way's own steps are its own tests').
    const holder = (sim as unknown as { holder: { domain: DomainState } }).holder;
    const loud: Contract = { ...c, route: "loud", charges: ["S2"], fuseTick: sim.tick };
    holder.domain = { ...holder.domain, contracts: { ...holder.domain.contracts, active: loud } };
    const s2 = W3_STATION_SPOTS.S2;
    const g = gangerAt(sim, 4104, w3(s2.x, 0, s2.z + 0.4) as Vec3);
    const killed = kills(sim);
    sim.step();
    expect(sim.domain.contracts.active?.detonated).toBe(true);
    // The blast is the sabotage system's, after the death system's: the body lies at the next step.
    sim.step();
    expect(expectCorpse(sim, g, "blast", killed).downed.death?.byPlayer).toBe(true);
  });

  it("struck: a passer-by killed by her car lies where the throw ends, of `struck`, and sleeps with its chunk for good", () => {
    for (const seed of [1, 2, 3]) {
      const { sim, car, ahead } = atTheWheel(seed);
      const at = ahead(14);
      const chunk = sim.streamer.chunkIdAt(at);
      const w = walker(sim, at, { health: undefined, chunk, faction: "civilians", civilian: { home: at }, passerby: { chunk, index: 0, goal: at, yaw: 0, activity: "phone", waypoint: null, repath: 0 } });
      delete w.health;
      const hits = record(sim, "VehicleRanOver");
      const killed = kills(sim);
      roll(car, 100 / 3.6);
      untilStrike(sim, car, hits);
      for (let i = 0; i < 60 * 6 && sim.world.has(w); i++) sim.step(press({ moveZ: -1 }));
      if (killed.length === 0) continue;
      const c = corpse(sim, w.id)!;
      expect(c.downed).toMatchObject({ dead: true, death: { cause: "struck", byPlayer: true, tick: sim.tick - 1 } });
      expect([c.health, c.ai, c.passerby, c.unconscious]).toEqual([undefined, undefined, undefined, true]);
      expect(killed.map((k) => k.entityId)).toEqual([w.id]);
      // Its chunk asleep, she far off and back: it left nothing to wake (unkeyed, ADR-0118 §5).
      sim.session.driving = null;
      const back = { ...sim.player()!.position };
      teleportPlayer(sim, { x: back.x + 1500, y: back.y, z: back.z });
      run(sim, 3);
      expect(sim.streamer.isLoaded(chunk)).toBe(false);
      expect(corpse(sim, w.id)).toBeUndefined();
      teleportPlayer(sim, back);
      run(sim, 3);
      expect(sim.streamer.isLoaded(chunk)).toBe(true);
      expect([...sim.world].some((e) => e.id === w.id)).toBe(false);
      return;
    }
    throw new Error("nobody of three killed at 100 km/h");
  });

  it("the corpse of a shot ganger is a body as one of a takedown: she picks it up, and it goes into a dumpster", () => {
    const sim = plac(withSmg);
    sim.step();
    const g = gangerAt(sim, 4105, besideHer(sim, 0, 5));
    until(sim, g, 60, FIRE);
    const c = corpse(sim, g.id)!;
    teleportPlayer(sim, { ...c.position, z: c.position.z - 1 }, 0);
    sim.step();
    sim.enqueue({ type: "carry-body" });
    sim.step();
    expect(sim.session.carrying).toBe(g.id);
    const p = sim.player()!.position;
    const center = { x: p.x + 2, y: p.y + 0.7, z: p.z };
    sim.world.add({
      id: 4500,
      position: center,
      prevPosition: center,
      yaw: 0,
      prevYaw: 0,
      pitch: 0,
      chunk: sim.player()!.chunk ?? "",
      view: { kind: "block", size: { x: 2.4, y: 1.4, z: 1.4 }, material: "metal" },
      solid: { min: { x: center.x - 1.2, y: p.y, z: center.z - 0.7 }, max: { x: center.x + 1.2, y: p.y + 1.4, z: center.z + 0.7 } },
      hide: "dumpster",
    });
    sim.step();
    const hidden: unknown[] = [];
    sim.bus.on("BodyHidden", (e) => hidden.push(e));
    sim.enqueue({ type: "drop-body" });
    sim.step();
    // Out of the world for good (ADR-0119 E4), the bin taken.
    expect(hidden).toEqual([{ body: g.id, spot: 4500 }]);
    expect(corpse(sim, g.id)).toBeUndefined();
    expect(sim.domain.flags).toContain(stowedSpotFlag({ x: center.x, y: p.y, z: center.z }));
  });
});

import { describe, expect, it } from "vitest";
import { type DomainEvents, WITNESS_CALL_SECONDS } from "@seki/core";
import { WAKE_REACH, WAKE_RISE, WAKE_TIME } from "../src";
import { collect, run } from "./helpers";
import { CROUCH, camera, offset, patrol, quietStreet, stallholder, takeDown, ticks, victim, walkAway } from "./takedown-scenes";

/** Stage 2 of ADR-0065: who finds the body (BodyFound, the security's call, the search) and who wakes it. */

describe("a body found (ADR-0065)", () => {
  it("a guard of the security finds it: BodyFound, the call, the search from where she stood, reinforcements", () => {
    const sim = quietStreet();
    const guard = victim(sim);
    takeDown(sim);
    const stood = { ...sim.player()!.position };
    walkAway(sim);
    run(sim, 5, CROUCH);
    expect(sim.domain.heat.level).toBe(0);
    const found = collect<DomainEvents["BodyFound"]>(sim, "BodyFound");
    const reports = collect<DomainEvents["CrimeReported"]>(sim, "CrimeReported");
    // Twelve metres east of the body, looking at it.
    const finder = patrol(sim, 4100, { ...guard.position, x: guard.position.x + 12 }, -Math.PI / 2);
    sim.step(CROUCH);
    expect(found).toEqual([{ body: guard.id, finder: finder.id }]);
    expect(reports.map((r) => [r.crime, r.channel, r.witnessId])).toEqual([["assault", "patrol", finder.id]]);
    expect(reports[0]!.at.x).toBeCloseTo(stood.x, 6);
    expect(reports[0]!.at.z).toBeCloseTo(stood.z, 6);
    expect(sim.domain.heat.level).toBe(1);
    expect(sim.domain.heat.lastKnown?.z).toBeCloseTo(stood.z, 6);
    // It walks over to the body; the security sends its men out of her sight.
    run(sim, ticks(4), CROUCH);
    expect(Math.hypot(finder.position.x - guard.position.x, finder.position.z - guard.position.z)).toBeLessThanOrEqual(WAKE_REACH);
    run(sim, ticks(WAKE_TIME + 4), CROUCH);
    expect([...sim.world.with("security")].length).toBeGreaterThan(0);
    // The guard is up again, and nobody called twice.
    expect(guard.unconscious).toBeUndefined();
    expect(found).toHaveLength(1);
    expect(reports).toHaveLength(1);
  });

  it("wakes the knocked out after 6 s at its side, alerted and knowing where she stood", () => {
    const sim = quietStreet();
    const guard = victim(sim);
    takeDown(sim);
    const stood = { ...sim.player()!.position };
    walkAway(sim);
    // Right by the body, looking at it.
    const finder = patrol(sim, 4100, { ...guard.position, x: guard.position.x + 1.2 }, -Math.PI / 2);
    sim.step(CROUCH);
    expect(guard.downed?.finder).toBe(finder.id);
    run(sim, ticks(WAKE_TIME) - 2, CROUCH);
    expect(guard.unconscious).toBe(true);
    sim.step(CROUCH);
    expect(guard.unconscious).toBeUndefined();
    expect(guard.downed).toBeUndefined();
    expect(guard.ai!.alerted).toBe(true);
    expect(guard.ai!.lastKnown?.x).toBeCloseTo(stood.x, 6);
    expect(guard.ai!.lastKnown?.z).toBeCloseTo(stood.z, 6);
    expect(finder.ai!.lastKnown?.z).toBeCloseTo(stood.z, 6);
    expect(finder.ai!.alerted).toBe(false);
    // It gets up off its chest first (ADR-0125 etap 3c): where it lay, doing nothing.
    expect(guard.rising).toBe(WAKE_RISE);
    const lay = { ...guard.position };
    run(sim, ticks(WAKE_RISE) - 1, CROUCH);
    expect(guard.rising).toBeGreaterThan(0);
    expect(guard.ai!.search).toBe(0);
    expect(Math.hypot(guard.position.x - lay.x, guard.position.z - lay.z)).toBeLessThan(1e-6);
    // Standing, it looks around the place it remembers: she stood right there.
    run(sim, 2, CROUCH);
    expect(guard.rising).toBeUndefined();
    expect(guard.ai!.search).toBeGreaterThan(0);
  });

  it("a finder from afar walks over first, and wakes it on the same step every run", () => {
    const wokenAt = (seed: number): number => {
      const sim = quietStreet(seed);
      const guard = victim(sim);
      takeDown(sim);
      walkAway(sim);
      patrol(sim, 4100, { ...guard.position, x: guard.position.x + 9 }, -Math.PI / 2);
      for (let i = 1; i <= ticks(30); i++) {
        sim.step(CROUCH);
        if (!guard.unconscious) return i;
      }
      return -1;
    };
    const a = wokenAt(7);
    expect(a).toBeGreaterThan(ticks(WAKE_TIME));
    expect(wokenAt(7)).toBe(a);
    // Another seed (other passers-by on the square) changes nothing: the rules decide.
    expect(wokenAt(1234)).toBe(a);
  });

  it("a camera that sees the body reports it", () => {
    const sim = quietStreet();
    const guard = victim(sim);
    takeDown(sim);
    walkAway(sim);
    const found = collect<DomainEvents["BodyFound"]>(sim, "BodyFound");
    const reports = collect<DomainEvents["CrimeReported"]>(sim, "CrimeReported");
    const cam = camera(sim, 4200, { ...guard.position, z: guard.position.z - 7 }, 0);
    run(sim, 3, CROUCH);
    expect(found).toEqual([{ body: guard.id, finder: cam.id }]);
    expect(reports.map((r) => [r.crime, r.channel, r.witnessId])).toEqual([["assault", "camera", cam.id]]);
    expect(sim.domain.heat.level).toBe(1);
  });

  it("a civilian taken down unseen brings no heat, but its body found makes the street take fright", () => {
    const sim = quietStreet();
    const c = stallholder(sim);
    const spot = { ...c.position };
    const done = collect<DomainEvents["TakedownDone"]>(sim, "TakedownDone");
    const reports = collect(sim, "CrimeReported");
    const found = collect<DomainEvents["BodyFound"]>(sim, "BodyFound");
    const noise = collect<DomainEvents["Disturbance"]>(sim, "Disturbance");
    takeDown(sim);
    expect(done).toEqual([{ target: c.id, lethal: false, witnessed: false }]);
    walkAway(sim);
    // A bystander eight metres north, with a clear view: west of the body the square's benches hide it
    // (G-1162: the passer-by in the grass at (80, -33) that used to see it first sits on a bench now).
    const at = { ...c.position, z: c.position.z + 8 };
    sim.world.add({ id: 4300, position: at, prevPosition: at, yaw: 0, prevYaw: 0, pitch: 0, faction: "civilians", velocity: { x: 0, y: 0, z: 0 }, civilian: { home: at } });
    sim.step(CROUCH);
    expect(found).toHaveLength(1);
    expect(found[0]!.finder).toBe(4300);
    const finder = [...sim.world].find((e) => e.id === found[0]!.finder);
    expect(found[0]!.body).toBe(c.id);
    expect(finder?.civilian).toBeDefined();
    expect(finder?.civilian?.crowd?.state).toBe("fleeing");
    // The street around the body takes fright, as at a death (ADR-0029).
    expect(noise.filter((d) => d.kind === "body").map((d) => d.sourceId)).toEqual([c.id]);
    // A Tessen patrol walks over to it too, but calls nobody: no heat for a civilian.
    const g = patrol(sim, 4100, { ...c.position, x: c.position.x + 10 }, -Math.PI / 2);
    run(sim, ticks(3), CROUCH);
    expect(found.at(-1)).toEqual({ body: c.id, finder: g.id });
    expect(reports).toEqual([]);
    expect(sim.domain.heat.level).toBe(0);
    // Out cold it does not run with the rest.
    expect(c.unconscious).toBe(true);
    expect(c.position.x).toBeCloseTo(spot.x, 6);
    expect(c.position.z).toBeCloseTo(spot.z, 6);
  });

  it("a takedown seen by a civilian whose call never went through: the body found by the security is reported", () => {
    const sim = quietStreet();
    const guard = victim(sim);
    const w = stallholder(sim, 4300, offset(sim, -2, 0));
    const calls = collect(sim, "WitnessCalling");
    const reports = collect<DomainEvents["CrimeReported"]>(sim, "CrimeReported");
    takeDown(sim);
    expect(calls).toHaveLength(1);
    // The witness is gone before the call lands (it walked off, its chunk went to sleep).
    sim.world.remove(w);
    walkAway(sim);
    run(sim, ticks(WITNESS_CALL_SECONDS + 1), CROUCH);
    expect(reports).toEqual([]);
    const finder = patrol(sim, 4100, { ...guard.position, x: guard.position.x + 12 }, -Math.PI / 2);
    sim.step(CROUCH);
    expect(reports.map((r) => [r.crime, r.channel, r.witnessId])).toEqual([["assault", "patrol", finder.id]]);
    expect(sim.domain.heat.level).toBe(1);
  });

  it("the body of a guard taken down mid-fight sends the security looking, with no crime and no heat", () => {
    const sim = quietStreet();
    const guard = victim(sim);
    guard.ai!.alerted = true;
    guard.melee!.stagger = 2;
    guard.melee!.stunned = true;
    takeDown(sim);
    const stood = { ...sim.player()!.position };
    walkAway(sim);
    run(sim, 5, CROUCH);
    const found = collect<DomainEvents["BodyFound"]>(sim, "BodyFound");
    const reports = collect(sim, "CrimeReported");
    // One right by the body, one 30 m north of it with its back to it (it sees nothing).
    const finder = patrol(sim, 4100, { ...guard.position, x: guard.position.x + 6 }, -Math.PI / 2);
    const other = patrol(sim, 4101, { ...guard.position, z: guard.position.z + 30 }, 0);
    sim.step(CROUCH);
    expect(found).toEqual([{ body: guard.id, finder: finder.id }]);
    expect(reports).toEqual([]);
    expect(sim.domain.heat.level).toBe(0);
    expect(other.ai!.lastKnown?.x).toBeCloseTo(stood.x, 6);
    expect(other.ai!.lastKnown?.z).toBeCloseTo(stood.z, 6);
    expect(finder.ai!.lastKnown?.z).toBeCloseTo(guard.position.z, 6);
  });
});

describe("waking on a quiet street (ADR-0065)", () => {
  it("a passer-by that comes by stops and wakes the knocked out after 6 s", () => {
    const sim = quietStreet();
    const guard = victim(sim);
    takeDown(sim);
    walkAway(sim);
    run(sim, 5, CROUCH);
    // The gangs' groups (ADR-0091 stage 4) of the chunks streamed in on the way stand far off, at their cores.
    expect(sim.world.with("ai").entities.filter((g) => g !== guard && !g.ai.territory)).toEqual([]);
    const walker = sim.world.with("passerby").entities.find((e) => !e.vehicle && e.civilian);
    expect(walker).toBeDefined();
    const at = { ...guard.position, x: guard.position.x + 1 };
    walker!.position = at;
    walker!.prevPosition = at;
    sim.step(CROUCH);
    expect(guard.downed?.finder).toBe(walker!.id);
    run(sim, ticks(WAKE_TIME) - 2, CROUCH);
    expect(guard.unconscious).toBe(true);
    // It stands by the body all the while, unafraid of it.
    expect(Math.hypot(walker!.position.x - at.x, walker!.position.z - at.z)).toBeLessThan(0.1);
    sim.step(CROUCH);
    expect(guard.unconscious).toBeUndefined();
    expect(guard.ai!.alerted).toBe(true);
  });

  it("a civilian that finds a fresh body first stays by it unafraid, and wakes it after 6 s (G-141)", () => {
    const sim = quietStreet();
    // Nobody on the square sees it go down: the body is still unnoticed when the helper comes.
    sim.streamer.passerbyIds.clear();
    for (const c of [...sim.world.with("civilian")]) sim.world.remove(c);
    const guard = victim(sim);
    takeDown(sim);
    walkAway(sim);
    expect(guard.downed?.found).toBe(false);
    const found = collect<DomainEvents["BodyFound"]>(sim, "BodyFound");
    const noise = collect<DomainEvents["Disturbance"]>(sim, "Disturbance");
    // A townsman on its daily plan (no passer-by of the square), right by the body.
    const at = { ...guard.position, x: guard.position.x + 1 };
    const helper = sim.world.add({ id: 4300, position: at, prevPosition: at, yaw: 0, prevYaw: 0, pitch: 0, faction: "civilians", velocity: { x: 0, y: 0, z: 0 }, civilian: { home: at } });
    sim.step(CROUCH);
    expect(found).toEqual([{ body: guard.id, finder: helper.id }]);
    run(sim, ticks(WAKE_TIME) - 2, CROUCH);
    // The street's fright at the body leaves the one helping alone.
    expect(noise.filter((d) => d.kind === "body").map((d) => d.sourceId)).toEqual([guard.id]);
    expect(helper.civilian!.crowd?.state ?? "calm").toBe("calm");
    expect(Math.hypot(helper.position.x - at.x, helper.position.z - at.z)).toBeLessThan(0.1);
    expect(guard.unconscious).toBe(true);
    sim.step(CROUCH);
    expect(guard.unconscious).toBeUndefined();
    expect(guard.ai!.alerted).toBe(true);
  });
});

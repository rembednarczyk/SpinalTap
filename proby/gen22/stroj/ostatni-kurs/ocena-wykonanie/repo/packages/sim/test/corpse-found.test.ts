import { describe, expect, it } from "vitest";
import type { DomainEvents } from "@seki/core";
import type { Entity, Simulation } from "../src";
import { collect, run } from "./helpers";
import { CROUCH, offset, patrol, quietStreet, ticks, victim, walkAway } from "./takedown-scenes";

/*
 * Corpses found (ADR-0119 E1, `body-watch`): one she killed is found as a body of a takedown is, a
 * murder reported or the security sent to look; one she did not kill only scares the street. A
 * murder seen as it happened is not reported again when its body is found.
 */

const reportsOf = (sim: Simulation) => collect<DomainEvents["CrimeReported"]>(sim, "CrimeReported");

/** Kills `g` in one step: by her hand (`by` her id) or another's. */
const killBy = (sim: Simulation, g: Entity, by: number): void => {
  g.lastHitBy = by;
  g.lastHitCause = "shot";
  g.health = { current: 0, max: g.health!.max };
  sim.step(CROUCH);
};

/** The corpse under `g`'s id. */
const bodyOf = (sim: Simulation, g: Entity) => sim.world.with("downed").entities.find((e) => e.id === g.id)!;

/**
 * She walks away; a patrol 12 m east of the body looks right at it, and another 40 m off, its back
 * to it, is near enough to be sent; a few seconds for the first to see it.
 */
const findBody = (sim: Simulation, body: Entity): { finder: Entity; other: Entity } => {
  walkAway(sim);
  const finder = patrol(sim, 4101, { ...body.position, x: body.position.x + 12 }, -Math.PI / 2);
  const other = patrol(sim, 4102, { ...body.position, x: body.position.x - 40 }, -Math.PI / 2);
  run(sim, ticks(2), CROUCH);
  return { finder, other };
};

describe("corpses found (ADR-0119 E1)", () => {
  it("killed by her while it was not fighting: the patrol that finds the corpse reports the murder", () => {
    const sim = quietStreet();
    const g = victim(sim);
    // As her shot at one not fighting makes it (`noteViolence`).
    g.wronged = true;
    const reports = reportsOf(sim);
    killBy(sim, g, sim.player()!.id);
    expect(bodyOf(sim, g).downed).toMatchObject({ dead: true, fought: false, reported: false, death: { byPlayer: true } });
    expect(reports).toEqual([]);
    findBody(sim, bodyOf(sim, g));
    expect(reports.map((r) => [r.crime, r.channel])).toEqual([["murder", "patrol"]]);
    expect(sim.domain.heat.level).toBeGreaterThan(0);
  });

  it("killed by her in a fight: the patrol sends the security to look, with no crime and no heat", () => {
    const sim = quietStreet();
    const g = victim(sim);
    g.ai!.alerted = true;
    const reports = reportsOf(sim);
    killBy(sim, g, sim.player()!.id);
    expect(bodyOf(sim, g).downed).toMatchObject({ dead: true, fought: true, death: { byPlayer: true } });
    const { other } = findBody(sim, bodyOf(sim, g));
    expect(bodyOf(sim, g).downed.found).toBe(true);
    expect(reports).toEqual([]);
    expect(sim.domain.heat.level).toBe(0);
    expect(other.ai!.lastKnown).not.toBeNull();
  });

  it("killed by somebody else: found, the street takes fright, nobody reports it, sends anyone or looks for her", () => {
    const sim = quietStreet();
    const g = victim(sim);
    g.wronged = true;
    const reports = reportsOf(sim);
    const found = collect<DomainEvents["BodyFound"]>(sim, "BodyFound");
    const frights = collect<DomainEvents["Disturbance"]>(sim, "Disturbance");
    killBy(sim, g, 9_999_999);
    expect(bodyOf(sim, g).downed).toMatchObject({ dead: true, death: { byPlayer: false } });
    const { finder, other } = findBody(sim, bodyOf(sim, g));
    expect(found.map((f) => [f.body, f.finder])).toContainEqual([g.id, finder.id]);
    expect(bodyOf(sim, g).downed.found).toBe(true);
    // Its death's own fright, then the finding's.
    expect(frights.filter((d) => d.kind === "body" && d.sourceId === g.id)).toHaveLength(2);
    expect(reports).toEqual([]);
    expect(sim.domain.heat.level).toBe(0);
    expect(other.ai!.lastKnown ?? null).toBeNull();
    // At its side the finder looks, and goes looking for nobody: no lead to where she stood.
    run(sim, ticks(6), CROUCH);
    expect(bodyOf(sim, g).downed.lookedBy).toContain(finder.id);
    expect(!finder.ai!.lastKnown || Math.hypot(finder.ai!.lastKnown.x - g.position.x, finder.ai!.lastKnown.z - g.position.z) < 0.01).toBe(true);
  });

  it("a murder seen as it happened: its corpse found later brings no second report", () => {
    const sim = quietStreet();
    const g = victim(sim);
    g.wronged = true;
    const witness = patrol(sim, 4100, offset(sim, 7, 0), -Math.PI / 2);
    const reports = reportsOf(sim);
    killBy(sim, g, sim.player()!.id);
    expect(reports.map((r) => [r.crime, r.channel])).toEqual([["murder", "patrol"]]);
    expect(bodyOf(sim, g).downed.reported).toBe(true);
    sim.world.remove(witness);
    findBody(sim, bodyOf(sim, g));
    expect(bodyOf(sim, g).downed.found).toBe(true);
    expect(reports.map((r) => [r.crime, r.channel])).toEqual([["murder", "patrol"]]);
  });
});

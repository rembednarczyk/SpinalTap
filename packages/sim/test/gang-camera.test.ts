import { describe, expect, it } from "vitest";
import type { DomainEvents } from "@seki/core";
import { type Entity, type Simulation, deviceEntity, gangerEntity } from "../src";
import { collect, run } from "./helpers";
import { CROUCH, camera, offset, quietStreet, takeDown, ticks, victim, walkAway } from "./takedown-scenes";

/*
 * A gang's camera (the user's decision 1A of 16.12, ADR-0116 `securityAt`): Tessen is the
 * security everywhere, so a camera of the Hebi calls no police and brings no heat; it tells its
 * own people, as it always did, where she is.
 */

/** A Hebi ganger `back` metres south of the spot, its back to it: it sees nothing, it only hears. */
const listener = (sim: Simulation, back: number): Entity =>
  sim.world.add(gangerEntity(4300, { key: "hebi-4300", position: offset(sim, 0, -back), yaw: Math.PI }, null, 80, sim.player()!.chunk ?? ""));

const near = (a: { x: number; z: number } | null | undefined, b: { x: number; z: number }): boolean => !!a && Math.hypot(a.x - b.x, a.z - b.z) < 0.5;

describe("a gang's camera calls no police (decision 1A of 16.12)", () => {
  it("in its no-go zone she gets no heat; its people within the alarm's reach come to look", () => {
    for (const faction of ["hebi", "tessen"] as const) {
      const sim = quietStreet();
      const p = sim.player()!;
      const zone = { minX: p.position.x - 3, maxX: p.position.x + 3, minZ: p.position.z - 3, maxZ: p.position.z + 3 };
      const at = offset(sim, 0, -5);
      sim.world.add(deviceEntity(4200, { key: "zone-cam", chunk: p.chunk ?? "", kind: "camera", position: { ...at, y: 2.5 }, yaw: 0, network: faction, faction, restricted: zone }));
      // Ten metres behind the camera (within its alarm's 20 m), 15 m from her.
      const g = listener(sim, 15);
      const reports = collect<DomainEvents["CrimeReported"]>(sim, "CrimeReported");
      run(sim, ticks(2), CROUCH);
      if (faction === "hebi") {
        expect(reports).toEqual([]);
        expect(sim.domain.heat.level).toBe(0);
        // Hers is a Hebi ganger: the Hebi camera's lead.
        expect(near(g.ai!.lastKnown, p.position)).toBe(true);
      } else {
        expect(reports.map((r) => [r.crime, r.channel])).toEqual([["trespass", "camera"]]);
        expect(sim.domain.heat.faction).toBe("tessen");
      }
    }
  });

  it("a takedown in its view is no crime reported: the gang's people nearby get the lead", () => {
    const sim = quietStreet();
    const guard = victim(sim);
    const spot = { ...guard.position };
    // Six metres south of her, looking north at her; the ganger 10 m behind it.
    camera(sim, 4200, offset(sim, 0, -6), 0, "hebi");
    const g = listener(sim, 16);
    const done = collect<DomainEvents["TakedownDone"]>(sim, "TakedownDone");
    const reports = collect(sim, "CrimeReported");
    takeDown(sim);
    run(sim, 2, CROUCH);
    expect(done).toEqual([{ target: guard.id, lethal: false, witnessed: false }]);
    expect(reports).toEqual([]);
    expect(sim.domain.heat.level).toBe(0);
    expect(near(g.ai!.lastKnown, spot)).toBe(true);
  });

  it("a body in its view is not reported", () => {
    const sim = quietStreet();
    const guard = victim(sim);
    takeDown(sim);
    walkAway(sim);
    const reports = collect(sim, "CrimeReported");
    camera(sim, 4200, { ...guard.position, z: guard.position.z - 7 }, 0, "hebi");
    run(sim, 3, CROUCH);
    expect(reports).toEqual([]);
    expect(sim.domain.heat.level).toBe(0);
  });
});

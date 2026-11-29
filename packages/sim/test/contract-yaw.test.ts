import { describe, expect, it } from "vitest";
import { type Vec3, contractTag } from "@seki/core";
import { CONTRACT_SITE_SPAWNS, HANA_SPOT, Simulation, contractSpawnYaw } from "../src";
import { byKey, byOyaji, teleportPlayer, untilCrew } from "./helpers";


describe("contract crews face the way trouble comes from (audit W11)", () => {
  const face = (from: Vec3, to: Vec3) => Math.atan2(to.x - from.x, to.z - from.z);
  const off = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

  it("a raid wave spawns looking at Oyaji, not west at the street axis", () => {
    const sites = new Set<string>();
    for (const seed of [2, 3, 5, 8, 13]) {
      const sim = Simulation.create({ seed });
      teleportPlayer(sim, { ...HANA_SPOT, x: HANA_SPOT.x - 1.5 }, Math.PI / 2);
      sim.step();
      sim.enqueue({ type: "accept-contract", kind: "protect" });
      sim.step();
      const c = sim.domain.contracts.active!;
      sites.add(c.siteId);
      // On its way first: it turns up out of her sight once she is by Oyaji (ADR-0110 §2).
      byOyaji(sim);
      untilCrew(sim, c);
      const oyaji = byKey(sim, "oyaji")!.position;
      const wave = [...sim.world.with("ai")].filter((e) => e.tag === contractTag(c.id));
      expect(wave.length).toBeGreaterThan(0);
      for (const g of wave) {
        expect(off(contractSpawnYaw(c.siteId, g.position), face(g.position, oyaji))).toBeLessThan(0.05);
        // One step of turning towards whatever it does first.
        expect(off(g.yaw, face(g.position, oyaji))).toBeLessThan(0.3);
      }
    }
    expect(sites.size).toBe(2);
  });

  it("every site has a sensible facing: the stash guards look over the market, Kaito's crews onto the street", () => {
    for (const [site, points] of Object.entries(CONTRACT_SITE_SPAWNS) as [keyof typeof CONTRACT_SITE_SPAWNS, readonly Vec3[]][]) {
      for (const p of points) expect(Number.isFinite(contractSpawnYaw(site, p))).toBe(true);
    }
    // West, a little south of it, is over the square from the stash by the ruin behind Alchemia's stalls (ADR-0063).
    for (const p of CONTRACT_SITE_SPAWNS.hebi_stash) expect(Math.sin(contractSpawnYaw("hebi_stash", p))).toBeLessThan(-0.8);
    for (const p of CONTRACT_SITE_SPAWNS.east_lot) expect(off(contractSpawnYaw("east_lot", p), -Math.PI / 2)).toBeLessThan(0.5);
    // A site without a facing point (the docks posts carry their own) faces the middle of its points.
    const [first] = CONTRACT_SITE_SPAWNS.tessen_office;
    expect(Number.isFinite(contractSpawnYaw("tessen_office", first!))).toBe(true);
  });
});

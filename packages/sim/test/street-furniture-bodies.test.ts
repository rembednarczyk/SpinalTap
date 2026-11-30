import { describe, expect, it } from "vitest";
import { FIGURE_POSES, type StreetPropItem, type StreetPropKind, figureFootprint, figureLayout, figureVariant, isSitting } from "@seki/core";
import { Simulation } from "../src";
import { WORLD_STREET_PROPS } from "../src/content/street-props";
import { furnitureProps, furnitureRadius, solidRadius } from "../src/content/lublin/furniture";
import { input, run, teleportPlayer } from "./helpers";

/**
 * Street furniture a body stops at (G-1036, the audit of G-1028): a bus stop's post, an A-frame
 * sign and a planter were drawn with no solid, and the player walked through them. Their solids
 * stop bodies only: the room the map's pieces keep (`furnitureRadius`) is as before, so nothing of
 * the city moves.
 */

const KINDS = ["bus-stop", "a-frame-sign", "planter", "granite-block", "shrubs", "figure"] as const satisfies readonly StreetPropKind[];

/**
 * The map's pieces of a kind (Alchemia's own pieces have their solids in its content, G-1037); of the
 * still figures, those standing (G-1035): a sitter sits on its seat's solid.
 */
const pieces = (kind: StreetPropKind) =>
  Object.values(WORLD_STREET_PROPS)
    .flat()
    .filter((i) => i.prop === kind && (kind !== "figure" || !isSitting(figureLayout(i.variant).pose)));

/** How near the player gets to the piece's centre walking at it from 2.5 m off along `dir`. */
const closest = (sim: Simulation, x: number, y: number, z: number, dir: number): number => {
  // On the piece's own floor (a planter on Alchemia's P1, not the ground under it).
  teleportPlayer(sim, { x: x - Math.sin(dir) * 2.5, y, z: z - Math.cos(dir) * 2.5 }, dir);
  run(sim, 3);
  let best = Infinity;
  for (let k = 0; k < 110; k++) {
    sim.step(input({ moveZ: 1 }));
    const p = sim.player()!.position;
    best = Math.min(best, Math.hypot(p.x - x, p.z - z));
  }
  return best;
};

describe("street furniture a body stops at (G-1036)", () => {
  it("a sitting figure keeps no solid of its own: it sits on its seat's", () => {
    const sitters = Object.values(WORLD_STREET_PROPS)
      .flat()
      .filter((i) => i.prop === "figure" && isSitting(figureLayout(i.variant).pose));
    expect(sitters.length).toBeGreaterThan(0);
    expect(furnitureProps(sitters)).toEqual([]);
  });

  it("a still figure's solid is its feet's circle by core's layout, for every pose", () => {
    for (const pose of FIGURE_POSES) {
      const f = { pose, body: "b" as const, seat: 0, look: 7 };
      const item: StreetPropItem = { prop: "figure", x: 0, y: 0, z: 0, yaw: 0, variant: figureVariant(f) };
      expect(solidRadius(item), pose).toBeCloseTo(isSitting(pose) ? 0 : Math.max(...figureFootprint(f).map((c) => Math.hypot(c.x, c.z) + c.r)), 2);
    }
  });

  it.each(KINDS)("%s has a solid for bodies, and keeps no more room on the map than before", (kind) => {
    const all = pieces(kind);
    expect(all.length).toBeGreaterThan(0);
    for (const item of all.slice(0, 20)) {
      expect(furnitureProps([item]).length, `${kind} at ${item.x},${item.z}`).toBe(1);
      expect(furnitureRadius(item)).toBe(0);
      // The scan's reach of a piece (G-1043): its body-only solid counts, the map's room does not.
      expect(solidRadius(item), `${kind} at ${item.x},${item.z}`).toBeGreaterThan(0.07);
    }
  });

  it.each(KINDS)("stops the player walking into a %s, from four sides", (kind) => {
    const sim = Simulation.create({ seed: 1 });
    const all = pieces(kind);
    for (const item of all.filter((_, k) => k % Math.max(1, Math.floor(all.length / 3)) === 0).slice(0, 3)) {
      for (const dir of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        expect(closest(sim, item.x, item.y, item.z, dir), `${kind} at ${item.x.toFixed(1)},${item.z.toFixed(1)} from ${dir.toFixed(2)}`).toBeGreaterThan(kind === "figure" ? 0.45 : 0.3);
      }
    }
  }, 60_000);
});

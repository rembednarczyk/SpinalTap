import { describe, expect, it } from "vitest";
import { type DomainEvents, FIGURE_POSES, type StreetPropItem, type StreetPropKind, figureFootprint, figureLayout, figureVariant, isSitting } from "@seki/core";
import { Simulation } from "../src";
import { WORLD_STREET_PROPS } from "../src/content/street-props";
import { furnitureProps, furnitureRadius, solidRadius } from "../src/content/lublin/furniture";
import { collect, input, run, teleportPlayer } from "./helpers";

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

  it("a standing figure's solid is as wide as its feet's circle by core's layout and a chest deep, for every pose", () => {
    for (const pose of FIGURE_POSES) {
      const f = { pose, body: "b" as const, seat: 0, look: 7 };
      const item: StreetPropItem = { prop: "figure", x: 0, y: 0, z: 0, yaw: 0, variant: figureVariant(f) };
      const points = furnitureProps([item]).flatMap((p) => p.prisms!.flatMap((q) => q.points));
      if (isSitting(pose)) {
        expect(points, pose).toEqual([]);
        continue;
      }
      const r = Math.max(...figureFootprint(f).map((c) => Math.hypot(c.x, c.z) + c.r));
      expect(Math.max(...points.map((q) => Math.abs(q.x))), pose).toBeCloseTo(r, 3);
      expect(Math.max(...points.map((q) => Math.abs(q.z))), pose).toBeCloseTo(0.13, 3);
    }
  });

  // The verifier of #1247: on a post 0.6 m across a pull-up ended on a figure's head (342 of 720 runs).
  it("gives no pull-up onto a standing figure's head: a run and a jump at it from four sides", () => {
    const sim = Simulation.create({ seed: 1 });
    const all = pieces("figure");
    const hips = all.filter((i) => figureLayout(i.variant).pose === "hips");
    const some = [...hips.slice(0, 3), ...all.filter((i) => figureLayout(i.variant).pose !== "hips").slice(0, 2)];
    const mantles = collect<DomainEvents["Mantled"]>(sim, "Mantled");
    for (const item of some) {
      for (const dir of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        for (const off of [-0.1, 0, 0.1]) {
          const [sx, sz] = [Math.cos(dir) * off, -Math.sin(dir) * off];
          teleportPlayer(sim, { x: item.x + sx - Math.sin(dir) * 3, y: item.y, z: item.z + sz - Math.cos(dir) * 3 }, dir);
          run(sim, 4);
          run(sim, 10, input({ moveZ: 1 }));
          sim.step(input({ moveZ: 1, jump: true }));
          run(sim, 40, input({ moveZ: 1 }));
          run(sim, 30);
          const p = sim.player()!.position;
          expect(p.y - item.y, `on the figure at ${item.x.toFixed(1)},${item.z.toFixed(1)} from ${dir.toFixed(2)}`).toBeLessThan(1);
        }
      }
    }
    // None ends on a figure (a pull-up onto a counter or a wall beside one is the furniture's own).
    const onHead = mantles.filter((m) => some.some((i) => Math.hypot(m.at.x - i.x, m.at.z - i.z) < 0.5 && m.at.y > i.y + 1.5));
    expect(onHead.map((m) => `${m.at.x.toFixed(2)},${m.at.y.toFixed(2)},${m.at.z.toFixed(2)}`)).toEqual([]);
  }, 60_000);

  // G-1060: a shrub's solid is wide enough to hold a foot by its width (G-372), so a pull-up ended on top of one.
  it("gives no foothold on a shrub: a run and a jump at the tallest ones from four sides leaves the feet low", () => {
    const sim = Simulation.create({ seed: 1 });
    const tall = pieces("shrubs")
      .filter((i) => furnitureProps([i])[0]!.prisms!.some((q) => q.top > 1.1))
      .slice(0, 4);
    expect(tall.length).toBe(4);
    for (const item of tall) {
      for (const dir of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        teleportPlayer(sim, { x: item.x - Math.sin(dir) * 3, y: item.y, z: item.z - Math.cos(dir) * 3 }, dir);
        run(sim, 4);
        run(sim, 10, input({ moveZ: 1 }));
        sim.step(input({ moveZ: 1, jump: true }));
        let highest = -Infinity;
        for (let k = 0; k < 70; k++) {
          sim.step(input({ moveZ: k < 40 ? 1 : 0 }));
          const p = sim.player()!;
          if (p.fall === undefined && !p.mantle && Math.hypot(p.position.x - item.x, p.position.z - item.z) < 1) highest = Math.max(highest, p.position.y - item.y);
        }
        expect(highest, `on the shrub at ${item.x.toFixed(1)},${item.z.toFixed(1)} from ${dir.toFixed(2)}`).toBeLessThan(1);
      }
    }
  }, 60_000);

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

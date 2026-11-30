import { describe, expect, it } from "vitest";
import type { StreetPropItem, StreetPropKind } from "@seki/core";
import { Simulation } from "../src";
import { ALCHEMIA_HALL_PROPS, ALCHEMIA_ROOF_PROPS, FRONT_PLAZA_PROPS, FRONT_ROOM_MODELS } from "../src/content/alchemia";
import { input, run, teleportPlayer } from "./helpers";

/**
 * Alchemia's own pieces a body stops at (G-1037, G-1035): its shrubs and planters were drawn with
 * no solid of their own (its `modelBoxes` took the map's solids of a piece and not its body's), and
 * the player walked through them, as through a planter by P0's fountain (416.3; 44.3).
 */

const KINDS: readonly StreetPropKind[] = ["shrubs", "planter"];
const LISTS: readonly (readonly [string, readonly StreetPropItem[]])[] = [
  ["the hall", ALCHEMIA_HALL_PROPS],
  ["the roof", ALCHEMIA_ROOF_PROPS],
  ["the front's rooms", FRONT_ROOM_MODELS],
  ["the plaza", FRONT_PLAZA_PROPS],
];

/** How near the player gets to the piece's centre walking at it from 2.5 m off along `dir`, on its floor. */
const closest = (sim: Simulation, p: StreetPropItem, dir: number): number => {
  teleportPlayer(sim, { x: p.x - Math.sin(dir) * 2.5, y: p.y, z: p.z - Math.cos(dir) * 2.5 }, dir);
  run(sim, 3);
  let best = Infinity;
  for (let k = 0; k < 110; k++) {
    sim.step(input({ moveZ: 1 }));
    const q = sim.player()!.position;
    if (Math.abs(q.y - p.y) < 0.6) best = Math.min(best, Math.hypot(q.x - p.x, q.z - p.z));
  }
  return best;
};

describe("Alchemia's shrubs and planters a body stops at (G-1037)", () => {
  it.each(LISTS)("stops the player walking into a shrub or a planter of %s, from four sides", (_, list) => {
    const sim = Simulation.create({ seed: 1 });
    const all = list.filter((p) => KINDS.includes(p.prop));
    expect(all.length).toBeGreaterThan(0);
    for (const p of all.filter((_, k) => k % Math.max(1, Math.floor(all.length / 3)) === 0).slice(0, 3)) {
      for (const dir of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        expect(closest(sim, p, dir), `${p.prop} at ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)} from ${dir.toFixed(2)}`).toBeGreaterThan(0.3);
      }
    }
  }, 60_000);
});

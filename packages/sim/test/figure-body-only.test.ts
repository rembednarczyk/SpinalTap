import { describe, expect, it } from "vitest";
import { type DomainEvents, type StreetPropItem, type Vec3, figureLayout, figureVariant, isSitting } from "@seki/core";
import { type ChunkDef, Simulation, gangerEntity, NPC_EYE_HEIGHT } from "../src";
import { furnitureProps } from "../src/content/lublin/furniture";
import { WORLD_STREET_PROPS } from "../src/content/street-props";
import { chestOf, clearShot, clearSight, eyeOf, hitscan, lineOfSight, rayGeometry } from "../src/world/hitscan";
import { collect, input, metKaito, run, teleportPlayer } from "./helpers";

/**
 * A standing still figure of the map (G-1035, the user's choice of 3.12) stops a body only: the
 * player and the enemies walking, not a shot nor the eye. Pattern: collision channels (Unreal's
 * Block/Ignore by channel: Pawn, Visibility, Camera, projectiles). On a floor of its own: flat
 * ground, one figure at the origin its shoulders across the line z, nothing else.
 */
const FIGURE: StreetPropItem = { prop: "figure", x: 0, y: 0, z: 0, yaw: 0, variant: figureVariant({ pose: "stand", body: "b", seat: 0, look: 7 }) };
const FLOOR: ChunkDef[] = [{ id: "figure-floor", district: "shinsekai-7", bounds: { minX: -60, maxX: 60, minZ: -60, maxZ: 60 }, props: furnitureProps([FIGURE]), actors: [] }];

/** Where she stands behind the figure, and where a ganger stands before it, on one line through it. */
const BEHIND: Vec3 = { x: 0, y: 0, z: 0.6 };
const BEFORE: Vec3 = { x: 0, y: 0, z: -7 };

const floorSim = (seed = 5): Simulation => {
  // Past met_fixer: the ganger is her enemy, not one sparing an unarmed new game (G-1120).
  const sim = metKaito(Simulation.create({ seed, chunks: FLOOR }));
  teleportPlayer(sim, BEHIND, Math.PI);
  run(sim, 2);
  return sim;
};

const ganger = (sim: Simulation, alerted: boolean) => {
  const g = gangerEntity(9001, { key: "g1035", position: BEFORE, yaw: 0 }, null, 200, "figure-floor");
  g.ai!.alerted = alerted;
  sim.world.add(g);
  return g;
};

describe("a standing figure stops a body only (G-1035)", () => {
  it("lets a shot and the eye through to her behind it, but no walk", () => {
    const sim = floorSim();
    const p = sim.player()!;
    const from = { ...BEFORE, y: NPC_EYE_HEIGHT };
    const to = chestOf(p);
    const len = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
    const dir = { x: (to.x - from.x) / len, y: (to.y - from.y) / len, z: (to.z - from.z) / len };
    expect(hitscan(sim.world, from, dir, len + 5, -1).entity?.id).toBe(p.id);
    expect(clearSight(sim.world, from, to)).toBe(true);
    // A walk's clearance (the knee's line of the AI's steering) still meets it.
    expect(lineOfSight(sim.world, { x: 0, y: 0.5, z: -2 }, { x: 0, y: 0.5, z: 2 })).toBe(false);
  });

  it("every standing figure of the map, each pose and turn: a shot, the eye and the camera pass its middle, a walk does not", () => {
    const standing = Object.values(WORLD_STREET_PROPS)
      .flat()
      .filter((i) => i.prop === "figure" && !isSitting(figureLayout(i.variant).pose));
    expect(standing.length).toBeGreaterThan(100);
    // Each as it stands on the map, laid 4 m apart along x on a floor of its own.
    const laid = standing.map((i, k) => ({ ...i, x: k * 4, y: 0, z: 0 }));
    const chunk: ChunkDef = { id: "figure-row", district: "shinsekai-7", bounds: { minX: -10, maxX: laid.length * 4 + 10, minZ: -20, maxZ: 20 }, props: furnitureProps(laid), actors: [] };
    const sim = Simulation.create({ seed: 1, chunks: [chunk] });
    teleportPlayer(sim, { x: -5, y: 0, z: -10 });
    run(sim, 2);
    for (const i of laid) {
      const at = (y: number, z: number) => ({ x: i.x, y, z });
      const where = `${figureLayout(i.variant).pose} turned ${i.yaw.toFixed(2)} at ${i.x}`;
      expect(lineOfSight(sim.world, at(0.5, -1.5), at(0.5, 1.5)), where).toBe(false);
      expect(clearShot(sim.world, at(1.3, -1.5), at(1.3, 1.5)), where).toBe(true);
      expect(clearSight(sim.world, at(1.3, -1.5), at(1.3, 1.5)), where).toBe(true);
      expect(rayGeometry(sim.world, at(1.3, -1.5), { x: 0, y: 0, z: 1 }, 3, "shot"), where).toBeNull();
      expect(rayGeometry(sim.world, at(1.3, -1.5), { x: 0, y: 0, z: 1 }, 3, "camera"), where).toBeNull();
    }
  });

  it("a ganger before it notices her behind it", () => {
    for (const seed of [5, 6, 7]) {
      const sim = floorSim(seed);
      const g = ganger(sim, false);
      expect(clearSight(sim.world, eyeOf(g), chestOf(sim.player()!))).toBe(true);
      let noticed = false;
      for (let i = 0; i < 60 * 6 && !noticed; i++) {
        sim.step();
        noticed = g.ai!.alerted || (g.ai!.suspicion ?? 0) > 0;
      }
      expect(noticed, `seed ${seed}`).toBe(true);
    }
  });

  it("an alerted ganger's shots from before it hit her, the first ones from where it stands", () => {
    for (const seed of [5, 6, 7]) {
      const sim = floorSim(seed);
      const p = sim.player()!;
      const g = ganger(sim, true);
      const shots = collect<DomainEvents["ShotFired"]>(sim, "ShotFired");
      const hp = p.health!.current;
      let firstAt: Vec3 | null = null;
      for (let i = 0; i < 60 * 6 && p.health!.current === hp; i++) {
        sim.step(input());
        if (!firstAt && shots.length > 0) firstAt = { ...g.position };
      }
      expect(p.health!.current, `seed ${seed}: ${shots.length} shots`).toBeLessThan(hp);
      // It fired over the figure's line, not from a place round it.
      expect(firstAt, `seed ${seed}`).not.toBeNull();
      expect(Math.abs(firstAt!.x), `seed ${seed}`).toBeLessThan(0.2);
    }
  });
});

import type { EntityId, RenderPort, ViewDescriptor } from "@seki/core";
import { ScenerySync, WORLD_SCENERY_CATALOG, chunkedSceneryCatalog, worldSceneryOf } from "@seki/sim";
import { describe, expect, it, vi } from "vitest";
import { chunkEmitters } from "../src/audio/room-emitter-ring";
import { LanePlanner } from "../src/renderer/drones/lane-planner";
import { barrierBlock } from "../src/renderer/mapcity/barrier-models";
import { type FixedFurniture, chunkedFurniture } from "../src/renderer/mapcity/fixed-furniture";
import { PROP_BLOCK } from "../src/renderer/mapcity/prop-shapes";
import { HeldScenery, sceneryIndex } from "../src/renderer/scenery-held";

/**
 * The engine's readers of the scenery per chunk (ADR-0115 C1): at the start the drones' and the patrols' lanes, the
 * barriers' furniture blocks and the rooms' sounds read the chunks in the rings round her, not the whole
 * `WORLD_SCENERY` nor the ids of the whole city (`worldSceneryId`, which reads the whole list).
 */

const START = { x: 319.6, y: 0, z: -64.9 };

/** A port that holds the chunks as the map city does and puts each barrier in a block as its furniture does (`StreetProps.spawn`). */
const portOf = (held: HeldScenery, furniture: FixedFurniture, count: { barriers: number }): RenderPort =>
  ({
    spawn: (id: EntityId, view: ViewDescriptor, t: { readonly position: { readonly x: number; readonly z: number } }) => {
      held.spawn(id);
      if (view.kind !== "street-props") return;
      for (const p of view.items) {
        if (p.prop !== "barrier") continue;
        count.barriers++;
        barrierBlock(p.x + t.position.x, p.z + t.position.z, PROP_BLOCK, (k) => furniture.furnished(k, id, view.items)!);
      }
    },
    despawn: (id: EntityId) => held.despawn(id),
  }) as Partial<RenderPort> as RenderPort;

describe("the engine's scenery per chunk (ADR-0115 C1)", () => {
  it("reads neither the whole scenery nor its ids at the start, in a module graph of its own", async () => {
    vi.resetModules();
    try {
      const sim = await import("@seki/sim");
      const held = new (await import("../src/renderer/scenery-held")).HeldScenery();
      const { WORLD_FURNITURE } = await import("../src/renderer/mapcity/fixed-furniture");
      const count = { barriers: 0 };
      new sim.ScenerySync(portOf(held, WORLD_FURNITURE, count), sim.WORLD_SCENERY_CATALOG).sync(START, []);
      const planner = new (await import("../src/renderer/drones/lane-planner")).LanePlanner({ held });
      planner.run(Infinity);
      const emitters = (await import("../src/audio/room-emitter-ring")).chunkEmitters()(START);
      expect(count.barriers).toBeGreaterThan(1000);
      expect(planner.plan!.droneLanes.length).toBeGreaterThan(20);
      expect(emitters.length).toBeGreaterThan(20);
      // `worldSceneryId` reads the whole list too: neither was made.
      expect(sim.lazyFilled(sim.WORLD_SCENERY)).toBe(false);
    } finally {
      vi.resetModules();
    }
  });

  it("reads at the start only the chunks the scenery's sync reads: those in her rings", () => {
    const read: string[] = [];
    const chunks = () => WORLD_SCENERY_CATALOG.chunks();
    const catalog = chunkedSceneryCatalog(chunks, (c) => (read.push(c), worldSceneryOf(c)));
    const index = sceneryIndex(catalog);
    const held = new HeldScenery(index);
    const count = { barriers: 0 };
    new ScenerySync(portOf(held, chunkedFurniture(index), count), catalog).sync(START, []);
    const synced = [...read];
    const planner = new LanePlanner({ held });
    planner.run(Infinity);
    chunkEmitters(catalog)(START);
    expect(count.barriers).toBeGreaterThan(1000);
    // All but the Nabrzeże's four chunks, 1.8 km off.
    expect(synced.filter((c) => c.startsWith("nabrzeze"))).toEqual([]);
    expect(read).toEqual(synced);
  });
});

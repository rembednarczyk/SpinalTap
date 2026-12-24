import { describe, expect, it } from "vitest";
import { type Entity, type Simulation, hackTargetKind, scanFocus } from "../src";
import { CIVILIAN_SPAWN } from "../src/content/district-m0";
import { FAITHFUL_SPOTS } from "../src/content/faithful-hologram";
import type { SimContext } from "../src/world/context";
import { chestOf, eyeOf } from "../src/world/hitscan";
import { input, run, streetSim, teleportPlayer } from "./helpers";
import { walker } from "./strike-helpers";

/*
 * Ume and Nao have no implants, so no quickhack goes into them (the user's decision of 23.12,
 * G-2026). They are spared by having no health, as everyone the story places unhurt: a new body
 * that gave them some would make them targets, and this test says so.
 */

const contextOf = (sim: Simulation): SimContext => (sim as unknown as { context(frame: unknown): SimContext }).context(input({ scan: true }));

/** She 3 m from `e`, on the side it can be seen from, looking at its chest. */
const lookAt = (sim: Simulation, e: Entity): void => {
  teleportPlayer(sim, { x: e.position.x + Math.sin(e.yaw) * 3, y: e.position.y, z: e.position.z + Math.cos(e.yaw) * 3 });
  const her = sim.player()!;
  const [from, to] = [eyeOf(her), chestOf(e)];
  her.yaw = Math.atan2(to.x - from.x, to.z - from.z);
  her.pitch = Math.atan2(to.y - from.y, Math.hypot(to.x - from.x, to.z - from.z));
};

describe("people without implants are no quickhack's target (G-2026)", () => {
  it.each([["ume", CIVILIAN_SPAWN.position], ["nao", FAITHFUL_SPOTS.naoNight]] as const)("%s of the real cast is not scanned; anyone with health in the same place is", (key, spot) => {
    const sim = streetSim({ seed: 7 });
    // Near, so that the chunk is in the world.
    teleportPlayer(sim, { x: spot.x + 5, y: spot.y, z: spot.z });
    run(sim, 2);
    const e = [...sim.world].find((other) => other.key === key)!;
    expect(e.view).toMatchObject({ kind: "npc", cast: key });
    expect(hackTargetKind(e)).toBeNull();
    lookAt(sim, e);
    const ctx = contextOf(sim);
    expect(scanFocus(ctx, sim.player()!)?.key).not.toBe(key);

    const at = { ...e.position };
    sim.world.remove(e);
    const other = walker(sim, at, { key: "with-implants", civilian: { home: at } });
    expect(hackTargetKind(other)).toBe("person");
    expect(scanFocus(ctx, sim.player()!)?.key).toBe("with-implants");
  });
});

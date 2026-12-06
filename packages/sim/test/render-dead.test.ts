import { describe, expect, it } from "vitest";
import type { EntityId, RenderPort, Transform } from "@seki/core";
import { RenderSync } from "../src";
import { CROUCH, quietStreet, takeDown, victim } from "./takedown-scenes";

/*
 * ADR-0119 E0: a body the simulation keeps after its death goes to the picture `dead` (with
 * `unconscious`) under the same id, never despawned, so the renderer holds its death pose; the
 * knocked out lie `unconscious` only. Shot while knocked out (one of today's corpses, `corpseOf`).
 */

const port = () => {
  const transforms = new Map<EntityId, Transform>();
  const gone: EntityId[] = [];
  const p = {
    spawn: (id: EntityId, _v: unknown, t: Transform) => transforms.set(id, t),
    updateTransform: (id: EntityId, t: Transform) => transforms.set(id, t),
    despawn: (id: EntityId) => gone.push(id),
    clear: () => {},
    setCameraMode: () => {},
    attachCamera: () => {},
    playEffect: () => {},
    setAppearance: () => {},
  } as unknown as RenderPort;
  return { p, transforms, gone };
};

describe("ADR-0119 E0: the dead body for the picture", () => {
  it("knocked out: unconscious, not dead; shot dead lying there: dead too, the same view kept", () => {
    const sim = quietStreet();
    const guard = victim(sim);
    const { p, transforms, gone } = port();
    const sync = new RenderSync(p);
    sync.sync(sim.world, 1);
    expect(transforms.get(guard.id)?.dead).toBeUndefined();
    takeDown(sim);
    sync.sync(sim.world, 1);
    expect(transforms.get(guard.id)?.unconscious).toBe(true);
    expect(transforms.get(guard.id)?.dead).toBeUndefined();
    guard.health = { ...guard.health!, current: 0 };
    guard.lastHitBy = sim.player()!.id;
    sim.step(CROUCH);
    const corpse = [...sim.world].find((e) => e.id === guard.id);
    expect(corpse?.downed?.dead).toBe(true);
    sync.sync(sim.world, 1);
    expect(transforms.get(guard.id)?.dead).toBe(true);
    expect(transforms.get(guard.id)?.unconscious).toBe(true);
    expect(gone).not.toContain(guard.id);
  });
});

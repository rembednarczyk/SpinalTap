import { describe, expect, it } from "vitest";
import type { EntityId, RenderPort, Transform, ViewDescriptor } from "@seki/core";
import { SCENERY_ID_BASE, ScenerySync, sceneryCatalog } from "../src/presentation";
import type { SceneryItem } from "../src/content/lublin/city";
import { parkedTakenFlag } from "../src/content/parked-taken";

/*
 * A parked car's damage on its way to the picture (ADR-0130 stage 7): the session keeps it by the car's place
 * (`street.parkedDamage`, §4) and the scenery sends it in the car's transform, at its spawn and again when it
 * changes while the car is shown, for its smoke (the renderer's, as a driving car's); a whole car's transform
 * is sent once, at its spawn, as before, and a car out of the rings or taken gets nothing.
 */

/** A port that keeps the transforms it was given: each spawn's and each update's. */
class Recorder implements RenderPort {
  readonly spawned = new Map<EntityId, Transform>();
  readonly updates: { id: number; t: Transform }[] = [];
  spawn(id: EntityId, _view: ViewDescriptor, t: Transform) {
    this.spawned.set(id - SCENERY_ID_BASE, t);
  }
  despawn(id: EntityId) {
    this.spawned.delete(id - SCENERY_ID_BASE);
  }
  updateTransform(id: EntityId, t: Transform) {
    this.updates.push({ id: id - SCENERY_ID_BASE, t });
  }
  clear() {}
  setCameraMode() {}
  attachCamera() {}
  playEffect() {}
  setAppearance() {}
  /** The updates since the last look: the view's index and the damage sent. */
  take(): { id: number; damage: number | undefined }[] {
    return this.updates.splice(0).map((u) => ({ id: u.id, damage: u.t.damage }));
  }
}

const box = (minX: number, maxX: number) => ({ minX, maxX, minZ: 0, maxZ: 100 });
/** Chunk A at the origin, B 3000 m off (past both rings). */
const CHUNKS = [
  { id: "A", bounds: box(0, 100) },
  { id: "B", bounds: box(3100, 3200) },
];
const HIT = "50.0,50.0";
const WHOLE = "60.0,50.0";
const car = (chunk: string, parked: string, x: number): SceneryItem => ({ chunk, view: { kind: "vehicle", model: "sedan", tint: 1, parked: true }, at: { x, y: 0, z: 50 }, yaw: 1.5, parked });
/** View 0 the car hit, 1 a whole one beside it, 2 a car of B. */
const ITEMS: readonly SceneryItem[] = [car("A", HIT, 50), car("A", WHOLE, 60), car("B", "3150.0,50.0", 3150)];
const A = { x: 50, z: 50 };
const B = { x: 3150, z: 50 };

const setup = () => {
  const port = new Recorder();
  const sync = new ScenerySync(port, sceneryCatalog(ITEMS, () => CHUNKS), 99);
  const damage = new Map<string, number>();
  return { port, sync, damage };
};

describe("a parked car's damage to the picture (ADR-0130 stage 7)", () => {
  it("sends a crash's damage in the car's transform where it stands, once a change, not the whole car's", () => {
    const { port, sync, damage } = setup();
    sync.sync(A, [], damage);
    expect([...port.spawned.keys()].sort()).toEqual([0, 1]);
    expect(port.spawned.get(0)!.damage).toBeUndefined();
    sync.sync(A, [], damage);
    expect(port.take()).toEqual([]);
    // The crash: the session's count of the car's place.
    damage.set(HIT, 0.3);
    sync.sync(A, [], damage);
    const [sent] = port.updates;
    expect(port.take()).toEqual([{ id: 0, damage: 0.3 }]);
    // Where it was spawned, as it was spawned: the renderer only reads its damage.
    expect({ ...sent!.t, damage: undefined }).toEqual({ ...port.spawned.get(0)!, damage: undefined });
    // The same damage is not sent again; a second crash's is.
    sync.sync(A, [], damage);
    expect(port.take()).toEqual([]);
    damage.set(HIT, 1);
    sync.sync(A, [], damage);
    expect(port.take()).toEqual([{ id: 0, damage: 1 }]);
  });

  it("spawns a damaged car with its damage when its chunk comes back in, and sends nothing for one out of the rings", () => {
    const { port, sync, damage } = setup();
    sync.sync(A, [], damage);
    sync.sync(B, [], damage);
    expect(port.spawned.has(0)).toBe(false);
    damage.set(HIT, 0.8);
    sync.sync(B, [], damage);
    expect(port.take()).toEqual([]);
    sync.sync(A, [], damage);
    expect(port.spawned.get(0)!.damage).toBe(0.8);
    expect(port.spawned.get(1)!.damage).toBeUndefined();
    expect(port.take()).toEqual([]);
  });

  it("sends nothing for a car she took, and forgets the counts at a load (a reset with the new session's)", () => {
    const { port, sync, damage } = setup();
    sync.sync(A, [], damage);
    damage.set(HIT, 0.6);
    sync.sync(A, [parkedTakenFlag(HIT)], damage);
    expect(port.spawned.has(0)).toBe(false);
    expect(port.take()).toEqual([]);
    sync.reset();
    sync.sync(A, [], new Map());
    expect(port.spawned.get(0)!.damage).toBeUndefined();
    expect(port.take()).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import { type AudioPort, type DespawnReason, EMPTY_INPUT, type EntityId, type RenderPort, type ViewDescriptor, metroRideSeconds } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { createUiStore } from "@seki/ui";
import { SCENERY_ENTERS_PER_SYNC, SCENERY_ID_BASE, SIM_HZ, ScenerySync, WORLD_SCENERY_CATALOG, ground, metroStation } from "@seki/sim";
import { GameSession } from "../src/game-session";

/** A renderer that keeps the scenery's views it holds and the calls for them, in order. */
class SceneryRender implements RenderPort {
  readonly views = new Map<EntityId, ViewDescriptor>();
  calls: { readonly id: EntityId; readonly out?: DespawnReason }[] = [];
  spawn(id: EntityId, view: ViewDescriptor) {
    if (id < SCENERY_ID_BASE) return;
    this.views.set(id, view);
    this.calls.push({ id });
  }
  despawn(id: EntityId, out: DespawnReason) {
    if (id < SCENERY_ID_BASE) return;
    this.views.delete(id);
    this.calls.push({ id, out });
  }
  updateTransform() {}
  clear() {
    this.views.clear();
  }
  setCameraMode() {}
  attachCamera() {}
  playEffect() {}
  setAppearance() {}
}

const audio: AudioPort = { play() {}, stopAll() {} };

/** The chunk × ring slot of every view of the scenery, by id. */
const SLOT_OF = new Map(
  WORLD_SCENERY_CATALOG.chunks().flatMap((c) =>
    (["far", "near"] as const).flatMap((t) => WORLD_SCENERY_CATALOG.itemsOf(c.id, t).map((_, i) => [WORLD_SCENERY_CATALOG.viewId(c.id, t, i), `${c.id}|${t}`] as const)),
  ),
);

/** The views a renderer starting at (x, z) holds: every slot of the rings round her at once. */
const freshAt = (x: number, z: number, flags: readonly string[]): EntityId[] => {
  const port = new SceneryRender();
  new ScenerySync(port, WORLD_SCENERY_CATALOG).sync({ x, z }, flags);
  return [...port.views.keys()].sort((a, b) => a - b);
};

const held = (r: SceneryRender) => [...r.views.keys()].sort((a, b) => a - b);

const newSession = (render: SceneryRender) => {
  const session = new GameSession({ render, audio, persistence: new SavePersistence(new MemorySaveStore()), ui: createUiStore(), story: STORY_SOURCE, seed: () => 77, now: () => new Date(2026, 9, 27, 21, 0) });
  session.newGame();
  session.render(0);
  return session;
};

describe("the scenery streamed round the player in a session (ADR-0115)", () => {
  it("starts with the rings round her, then streams Nabrzeże in two slots a frame and Krakowskie out at once", () => {
    const render = new SceneryRender();
    const session = newSession(render);
    const start = session.sim.player()!.position;
    expect(held(render)).toEqual(freshAt(start.x, start.z, session.sim.domain.flags));
    // Nabrzeże is 1.8 km off Krakowskie: none of it at the start.
    expect([...render.views.keys()].some((id) => SLOT_OF.get(id)!.startsWith("nabrzeze"))).toBe(false);

    // Over to the east end of Nabrzeże's quay: Podzamcze 1570 m off, past the far ring's unload radius (1564 m).
    const quay = ground(2690, 100);
    const p = session.sim.player()!;
    p.position = quay;
    p.prevPosition = quay;
    session.step(EMPTY_INPUT);
    render.calls = [];
    const entered: string[][] = [];
    for (let frame = 0; frame < 20; frame++) {
      session.render(0);
      const calls = render.calls.splice(0);
      // Every view out before any in, as `"unloaded"`.
      const firstIn = calls.findIndex((c) => c.out === undefined);
      expect(calls.slice(firstIn < 0 ? calls.length : firstIn).every((c) => c.out === undefined)).toBe(true);
      expect(calls.filter((c) => c.out !== undefined).every((c) => c.out === "unloaded")).toBe(true);
      entered.push([...new Set(calls.filter((c) => c.out === undefined).map((c) => SLOT_OF.get(c.id)!))]);
    }
    // At most two slots a frame, the nearest first: the quay's own chunk first, its buildings before its furniture.
    expect(entered.every((s) => s.length <= SCENERY_ENTERS_PER_SYNC)).toBe(true);
    expect(entered[0]).toEqual(["nabrzeze-1-0|far", "nabrzeze-1-0|near"]);
    expect(entered.flat()).toHaveLength(8);
    // Then she holds what a renderer starting there would.
    expect(held(render)).toEqual(freshAt(quay.x, quay.z, session.sim.domain.flags));
  });

  it("brings the destination's rings in while the metro ride lasts, so the arrival spawns and drops nothing (#1349)", () => {
    const render = new SceneryRender();
    const session = newSession(render);
    // At Plac Litewski's ticket machine, a ride to Nabrzeże (1.8 km east, out of the rings).
    const kiosk = metroStation("shinsekai").entrances[0];
    const p = session.sim.player()!;
    p.position = kiosk.ticket;
    p.prevPosition = kiosk.ticket;
    p.yaw = kiosk.ticketYaw;
    for (let i = 0; i < 2; i++) session.step(EMPTY_INPUT);
    session.render(0);
    session.sim.enqueue({ type: "travel-metro", to: "doki" });
    render.calls = [];
    const perFrame: number[] = [];
    let arrival = -1;
    for (let frame = 0; frame < (metroRideSeconds("shinsekai", "doki") + 1) * SIM_HZ && (arrival < 0 || frame < arrival + 10); frame++) {
      session.step(EMPTY_INPUT);
      session.render(0);
      perFrame.push(render.calls.splice(0).length);
      if (arrival < 0 && session.sim.domain.metro.ride === null) arrival = frame;
    }
    expect(arrival).toBeGreaterThan(60);
    // The ride's first frames take the rings over (8 slots, two a frame) while the car is on screen.
    expect(perFrame.slice(0, 4).every((n) => n > 0)).toBe(true);
    // Off the train on the platform: the rings are those of a start there, and nothing more comes or goes.
    const off = metroStation("doki").arrival;
    expect(held(render)).toEqual(freshAt(off.x, off.z, session.sim.domain.flags));
    expect(perFrame.slice(arrival)).toEqual(Array.from({ length: perFrame.length - arrival }, () => 0));
  });
});

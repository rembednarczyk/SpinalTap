import type { EntityId, RenderPort, Transform, ViewDescriptor } from "@seki/core";
import { World } from "miniplex";
import { describe, expect, it } from "vitest";
import { RenderSync, Simulation } from "../src";
import type { Entity } from "../src/world/components";

/**
 * Characters that come into the streets are built one a picture, the nearest first (G-2249): a chunk on Krakowskie brought up
 * to fifteen, and all of them in one frame were the longest of a walk.
 */

interface Built {
  readonly id: EntityId;
  readonly picture: number;
  readonly away: number;
}

const human = (view: ViewDescriptor | undefined): boolean => view?.kind === "npc" || view?.kind === "enemy";

/** Pictures drawn through `RenderSync`, and the characters each built. */
const pictures = () => {
  const built: Built[] = [];
  const drawn = new Map<EntityId, ViewDescriptor>();
  let picture = 0;
  let at = { x: 0, z: 0 };
  const port = {
    spawn: (id: EntityId, view: ViewDescriptor, t: Transform) => {
      if (human(view)) built.push({ id, picture, away: Math.hypot(t.position.x - at.x, t.position.z - at.z) });
      drawn.set(id, view);
    },
    despawn: (id: EntityId) => void drawn.delete(id),
    clear: () => drawn.clear(),
  };
  const sync = new RenderSync(new Proxy(port, { get: (o, k) => (o as Record<PropertyKey, unknown>)[k] ?? (() => undefined) }) as unknown as RenderPort);
  /** One picture: who it built, in order. */
  const draw = (world: World<Entity>): EntityId[] => {
    picture++;
    const player = world.with("player").first?.position;
    if (player) at = { x: player.x, z: player.z };
    const before = built.length;
    sync.sync(world, 1);
    return built.slice(before).map(({ id }) => id);
  };
  return { sync, draw, built, drawn, now: () => picture };
};

const PLAYER = 1 as EntityId;
const place = (x: number, z = 0) => ({ position: { x, y: 0, z }, prevPosition: { x, y: 0, z }, yaw: 0, prevYaw: 0, pitch: 0 });
const NPC: ViewDescriptor = { kind: "npc", preset: "civilian" };

/** A street with the player at its start, whose first picture is drawn. */
const street = () => {
  const world = new World<Entity>();
  const player = world.add({ id: PLAYER, ...place(0), player: true, view: { kind: "heroine" } } as unknown as Entity);
  const p = pictures();
  const add = (id: number, x: number, more: object = {}): Entity => world.add({ id: id as EntityId, ...place(x), view: NPC, ...more } as unknown as Entity);
  return { world, player, add, ...p, draw: () => p.draw(world) };
};

describe("characters that come into the streets (G-2249)", () => {
  it("are built one a picture, the nearest first, each in a few pictures", () => {
    const { add, draw } = street();
    expect(draw()).toEqual([]);
    for (const [id, x] of [[10, 80], [11, 55], [12, -70], [13, 55]] as const) add(id, x);
    expect([draw(), draw(), draw(), draw(), draw()]).toEqual([[11], [13], [12], [10], []]);
  });

  it("all stand there in the first picture of a game, and in the first after a load", () => {
    const { add, draw, sync } = street();
    for (const id of [10, 11, 12]) add(id, 50 + id);
    expect(draw()).toHaveLength(3);
    sync.reset();
    expect(draw()).toHaveLength(3);
  });

  it("wait only past 40 m, and no more once they are nearer", () => {
    const { add, draw } = street();
    draw();
    add(10, 39.9);
    add(11, 39.8);
    const walking = add(12, 60);
    add(13, 40.1);
    // Two near ones are this picture's work already.
    expect(draw().sort()).toEqual([10, 11]);
    walking.position = { x: 30, y: 0, z: 0 };
    expect(draw()).toEqual([12]);
    expect(draw()).toEqual([13]);
  });

  it("near is near the player, wherever she is", () => {
    const { add, draw, player } = street();
    player.position = player.prevPosition = { x: 300, y: 0, z: -90 };
    draw();
    add(10, 270, place(270, -90));
    add(11, 300, place(300, -60));
    add(12, 0);
    add(13, 300, place(300, -40));
    expect(draw().sort()).toEqual([10, 11]);
    expect([draw(), draw()]).toEqual([[13], [12]]);
  });

  it.each([
    ["roused", { ai: { alerted: true } }],
    ["in a fight", { combatant: { engaged: true, holstered: false } }],
  ])("an enemy %s is there at once, however far", (_, more) => {
    const { add, draw } = street();
    draw();
    add(10, 50);
    add(11, 90, { view: { kind: "enemy", preset: "ganger" }, ...more });
    expect(draw()).toEqual([11]);
    expect(draw()).toEqual([10]);
  });

  it("an enemy that knows nothing yet waits as the others", () => {
    const { add, draw } = street();
    draw();
    add(10, 50);
    add(11, 90, { view: { kind: "enemy", preset: "ganger" }, ai: { alerted: false }, combatant: { engaged: false, holstered: true } });
    expect(draw()).toEqual([10]);
    expect(draw()).toEqual([11]);
  });

  it.each([
    [29.5, "z", 1],
    [30.5, "z", 3],
    [29.5, "x", 1],
    [30.5, "x", 3],
  ] as const)("after the player went %d m along %s between two pictures, %i of 3 are built in it", (gone, axis, count) => {
    const { add, draw, player } = street();
    draw();
    for (const id of [10, 11, 12]) add(id, 200 + id);
    player.position = player.prevPosition = { x: 0, y: 0, z: 0, [axis]: -gone };
    expect(draw()).toHaveLength(count);
  });

  it("are all there when the player is back in the streets off a ride", () => {
    const { world, player, add, draw } = street();
    draw();
    world.remove(player);
    draw();
    world.add(player);
    for (const id of [10, 11, 12]) add(id, 50 + id);
    expect(draw()).toHaveLength(3);
  });

  it("one that left before its turn is never built, and holds up nobody", () => {
    const { world, add, draw } = street();
    draw();
    add(10, 50);
    const gone = add(11, 55);
    add(12, 60);
    expect(draw()).toEqual([10]);
    world.remove(gone);
    expect(draw()).toEqual([12]);
    expect(draw()).toEqual([]);
  });

  it("a seller drawn as one of the crowd from afar, and all else that is no character, are there at once", () => {
    const { add, draw, drawn } = street();
    draw();
    for (const id of [10, 11, 12]) add(id, 60, { standIn: { view: { kind: "crowd", look: 1 } } });
    for (const id of [20, 21, 22]) add(id, 60, { view: { kind: "crowd", look: 1 } });
    draw();
    expect(drawn.size).toBe(7);
  });
});

describe("a drive down Krakowskie (G-2249)", () => {
  it("builds one character a picture, each within 10 of its coming, still past 40 m, and leaves nobody out", () => {
    const sim = Simulation.create({ seed: 3 });
    const { draw, built, drawn, now } = pictures();
    const player = sim.player()!;
    const at = (x: number, z: number) => (player.position = player.prevPosition = { x, y: sim.streamer.ground.heightAt(x, z), z });
    const people = () => [...sim.world.with("view")].filter((e) => human(e.view) && !e.standIn).map((e) => e.id);
    at(270, -81);
    sim.step();
    draw(sim.world);
    // Those round the start, as many as there are.
    expect(built.map(({ id }) => id).sort()).toEqual(people().sort());
    const came = new Map<EntityId, number>();
    const first = built.length;
    // 14 m/s at 60 pictures a second, from the street's west end to the Rynek.
    for (let x = 270; x < 530; x += 14 / 60) {
      at(x, -88);
      sim.step();
      for (const id of people()) if (!came.has(id)) came.set(id, now() + 1);
      draw(sim.world);
    }
    const later = built.slice(first);
    expect(later.length).toBeGreaterThanOrEqual(5);
    expect(new Set(later.map(({ picture }) => picture)).size, "one a picture").toBe(later.length);
    expect(Math.max(...later.map(({ id, picture }) => picture - came.get(id)!)), "pictures waited").toBeLessThan(10);
    expect(Math.min(...later.map(({ away }) => away)), "metres off").toBeGreaterThan(40);
    expect(people().filter((id) => !drawn.has(id))).toEqual([]);
  });
});

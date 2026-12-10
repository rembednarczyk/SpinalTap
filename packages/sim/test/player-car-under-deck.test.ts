import { type DriveInput, EMPTY_INPUT, type InputFrame, terrainHeightAt } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, Simulation } from "../src";
import { BRIDGE_DECKS } from "../src/content/lublin/decks";
import { deckAt } from "../src/world/deck";
import { driveHeightAt, lowestDriveHeightAt } from "../src/world/drive-surface";
import { GroundField } from "../src/world/ground";
import { BREAK_IN_PROMPT } from "../src/world/vehicle/break-in";
import { attitude } from "../src/world/vehicle/frame";
import type { CarState } from "../src/world/vehicle/state";
import { placeEntity } from "../src/world/vehicle/world-car";
import { carAt, sedanBeside, teleportPlayer } from "./helpers";
import { gridOf } from "./terrain-world";

/**
 * The player's car on the ways under a bridge and on the bridge (G-1022). Its wheels asked for the
 * ground with no reach, so a deck over it was its floor wherever it was: under the viaduct of
 * Zamkowa it fell through the road (G-1016's net put it back at the deck's edge, again and again).
 * A deck over the wheels by more than a step is overhead, as for feet (G-062); on a deck's end,
 * level with the road, and along the deck, it is still the floor (G-339).
 */
type Car = Entity & { car: CarState };
type P = { readonly x: number; readonly z: number };
const press = (over: Partial<InputFrame>): InputFrame => ({ ...EMPTY_INPUT, ...over });
const pedal = (throttle: number, steer: number): InputFrame => press({ drive: { throttle, brake: 0, steer, handbrake: false } satisfies DriveInput });
/** Moved more than this in one step, the car was put back where it last stood (`catchFallen`), m. */
const PUT_BACK = 0.5;
/** Its speed held about this (m/s). */
const CRUISE = 8;

/** A game with the player at the wheel of a car (broken into by the street tests' square). */
const atTheWheel = (): { sim: Simulation; car: Car } => {
  const sim = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  teleportPlayer(sim, sedanBeside().stand, 0);
  for (let i = 0; i < 120 && sim.session.focusPrompt !== BREAK_IN_PROMPT; i++) sim.step();
  sim.step(press({ interact: true }));
  for (let i = 0; i < 900 && (sim.session.driving === null || sim.session.carAct); i++) sim.step();
  const car = [...sim.world].find((e): e is Car => e.id === sim.session.driving && e.car !== undefined);
  if (!car) throw new Error("not at the wheel");
  return { sim, car };
};

/** The map's terrain (the road under a bridge) at (x, z), without any deck. */
const terrainAt = (sim: Simulation, x: number, z: number): number => {
  const grid = sim.streamer.ground.gridAt(x, z);
  return grid ? terrainHeightAt(grid, x, z) : 0;
};

/**
 * Her car put at `a` on the terrain, heading to `b`, driven at `CRUISE` and steered along the line;
 * `floorAt` the floor it should drive on where it is (or null: not checked there). Returns how far
 * along it got, the worst miss of its floor (m) and how often it was put back.
 */
const drive = (a: P, b: P, floorAt: (sim: Simulation, x: number, z: number) => number | null) => {
  const { sim, car } = atTheWheel();
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  const u = { x: (b.x - a.x) / len, z: (b.z - a.z) / len };
  const yaw = Math.atan2(u.x, u.z);
  const floor = terrainAt(sim, a.x, a.z);
  teleportPlayer(sim, { x: a.x, y: floor, z: a.z }, yaw);
  car.car = carAt(sim, "sedan", a.x, a.z, yaw, floor);
  placeEntity(car, car.car);
  let along = 0;
  let miss = 0;
  let putBack = 0;
  for (let i = 0; i < 60 * 20 && along < len; i++) {
    const c = car.car;
    const lat = (c.pos.x - a.x) * u.z - (c.pos.z - a.z) * u.x;
    const off = attitude(c.q).yaw - yaw;
    const turn = Math.atan2(Math.sin(off), Math.cos(off));
    const was = { ...c.pos };
    sim.step(pedal(Math.hypot(c.vel.x, c.vel.z) < CRUISE ? 0.6 : 0, Math.max(-1, Math.min(1, 2 * turn + 0.3 * lat))));
    const p = car.car.pos;
    if (Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z) > PUT_BACK) putBack++;
    along = (p.x - a.x) * u.x + (p.z - a.z) * u.z;
    const want = floorAt(sim, p.x, p.z);
    if (want !== null) miss = Math.max(miss, Math.abs(car.position.y - want));
  }
  return { along, len, miss, putBack };
};

/** Podwale w66318260 under the viaduct of Zamkowa (G-1022's report). */
const PODWALE: readonly [P, P] = [
  { x: 758.7, z: 155 },
  { x: 728.3, z: 183.8 },
];
/**
 * The Bystrzyca's embankment path (G-1022's report: (2453; 352) to (2438; 248)) under each bridge
 * of Mełgiewska, from 10 m before its deck to past it: the lower deck over the path at z 317.5 to
 * 300.5, the upper at z 264 to 246. Two short runs, each under its own bridge, keep a case of this
 * file within its time (ADR-0083), not the stretch of open path between them.
 */
const onBulwar = (z: number): P => ({ x: 2453 + ((2438 - 2453) * (352 - z)) / (352 - 248), z });
const BULWAR_LOWER: readonly [P, P] = [onBulwar(327.5), onBulwar(290.5)];
const BULWAR_UPPER: readonly [P, P] = [onBulwar(274), onBulwar(242)];

/** A bridge's deck over (x, z) (its own outline), with its axis. */
const deckOver = (x: number, z: number) => {
  const deck = [...BRIDGE_DECKS.values()].flat().find((d) => deckAt([d], x, z) !== null);
  if (!deck) throw new Error(`no deck at (${x}; ${z})`);
  return deck;
};

describe("the player's car under a bridge and on it (G-1022)", () => {
  it.each([
    ["Podwale under the viaduct of Zamkowa", PODWALE],
    ["the embankment path under the lower bridge of Mełgiewska", BULWAR_LOWER],
    ["the embankment path under the upper bridge of Mełgiewska", BULWAR_UPPER],
  ])("drives %s on the road, under the deck, through to the other side", (_, [a, b]) => {
    const run = drive(a, b, terrainAt);
    expect(run.putBack, "put back by the net under the map").toBe(0);
    expect(run.miss, "its floor off the road under the deck").toBeLessThan(0.3);
    expect(run.along).toBeGreaterThanOrEqual(run.len);
  });

  it.each([
    ["Zamkowa onto its viaduct", 745, 170],
    ["Mełgiewska onto its lower bridge", 2445.9, 302.2],
    ["Mełgiewska onto its upper bridge", 2428.3, 264.3],
  ])("drives up %s from the road at the deck's end and along the deck (G-339)", (_, x, z) => {
    const deck = deckOver(x, z);
    const len = Math.hypot(deck.b.x - deck.a.x, deck.b.z - deck.a.z);
    const u = { x: (deck.b.x - deck.a.x) / len, z: (deck.b.z - deck.a.z) / len };
    // From the road 8 m before the deck's end, level with the deck there, to 4 m short of its other end.
    const from = { x: deck.a.x - u.x * 8, z: deck.a.z - u.z * 8 };
    const to = { x: deck.b.x - u.x * 4, z: deck.b.z - u.z * 4 };
    const run = drive(from, to, (sim, px, pz) => {
      const y = deckAt([deck], px, pz);
      return y !== null && y - terrainAt(sim, px, pz) > 2 ? y : null;
    });
    expect(run.putBack).toBe(0);
    expect(run.miss, "its floor off the deck over the valley").toBeLessThan(0.3);
    expect(run.along).toBeGreaterThanOrEqual(run.len);
  });

  it("reaches no deeper than the street: a vault under it is a room for feet, no floor for a car (ADR-0071)", () => {
    const slope = (x: number, z: number) => 0.05 * x + 0.02 * z;
    const chunk = { bounds: { minX: 0, maxX: 40, minZ: 0, maxZ: 40 }, terrain: gridOf(0, 0, 5, 9, 9, slope) };
    const under = new GroundField([chunk], [], [{ bounds: { minX: 10, maxX: 30, minZ: 10, maxZ: 20 }, floor: -9 }]);
    const whole = new GroundField([chunk]);
    expect(under.heightAt(20, 15, -7.5)).toBe(-9);
    expect(driveHeightAt(under, 20, 15, -8)).toBe(driveHeightAt(whole, 20, 15, -8));
    expect(lowestDriveHeightAt(under, 20, 15)).toBe(lowestDriveHeightAt(whole, 20, 15));
  });
});

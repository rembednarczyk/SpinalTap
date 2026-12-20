// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import type { Transform, TurnSignal } from "@seki/core";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CityKit } from "../src/renderer/city-kit";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { parseCityProps } from "../src/renderer/city-props";
import { BLINK_HZ, TurnSignals, blinkLit, indicatorSpots, spotInWorld } from "../src/renderer/turn-signal-lamps";
import { INDICATOR_AMBER, indicatorBuffers, writeIndicators } from "../src/renderer/vehicle-indicators";
import { streetVehicles } from "../src/renderer/vehicle-views";

/**
 * The street cars' indicators (ADR-0134 stage 3): the simulation's signal flashed at 1.5 Hz from the moment it came on,
 * an amber lamp at the front and at the back of the signalled side, dark in the reference frame.
 */

const at = (x: number, z: number, signal: TurnSignal = 0, yaw = 0): Transform => ({ position: { x, y: 0, z }, yaw, pitch: 0, speed: 0, ...(signal ? { signal } : {}) });
const LAMPS = [
  { x: -0.62, y: 0.65, z: 2.2 },
  { x: 0.62, y: 0.65, z: 2.2 },
];
const car = (id: number, t: Transform) => ({ id, transform: t, lamps: LAMPS, width: 1.82 });

describe("the flasher's phase (ADR-0134 stage 3)", () => {
  it("lit for the first half of each 1/1.5 s period from the moment it came on, dark the second", () => {
    const period = 1 / 1.5;
    expect(BLINK_HZ).toBe(1.5);
    expect(blinkLit(0)).toBe(true);
    expect(blinkLit(period * 0.49)).toBe(true);
    expect(blinkLit(period * 0.51)).toBe(false);
    expect(blinkLit(period * 0.99)).toBe(false);
    expect(blinkLit(period * 1.01)).toBe(true);
    expect(blinkLit(period * 10.25)).toBe(true);
    expect(blinkLit(period * 10.75)).toBe(false);
    expect(blinkLit(-0.01)).toBe(false);
  });

  it("each car's flasher starts with its signal: one switched on later flashes out of step with the first", () => {
    const f = new TurnSignals();
    const step = (cars: ReturnType<typeof car>[], dt: number | null) => f.step(cars, dt).length;
    expect(step([car(1, at(0, 0, 1))], 0)).toBe(1);
    // A third of a period on (0.22 s): still lit; two thirds: dark.
    expect(step([car(1, at(0, 0, 1))], 0.22)).toBe(1);
    expect(step([car(1, at(0, 0, 1))], 0.22)).toBe(0);
    // A second car signals now: lit at once while the first is dark.
    expect(f.step([car(1, at(0, 0, 1)), car(2, at(5, 0, -1))], 0.01).map((l) => l.transform.position.x)).toEqual([5]);
    // The first turns its signal the other way: its flasher starts again, lit.
    expect(f.step([car(1, at(0, 0, -1)), car(2, at(5, 0, -1))], 0.01).length).toBe(2);
    // Out, and gone: forgotten.
    expect(step([car(1, at(0, 0)), car(2, at(5, 0, -1))], 0.01)).toBe(1);
    expect(f.signalling).toBe(1);
    expect(step([], 0.01)).toBe(0);
    expect(f.signalling).toBe(0);
  });

  it("the reference frame shows them dark, however long its frames took", () => {
    const f = new TurnSignals();
    expect(f.step([car(1, at(0, 0, 1))], null)).toEqual([]);
    expect(f.step([car(1, at(0, 0, 1))], null)).toEqual([]);
  });
});

describe("where the indicators are (ADR-0134 stage 3)", () => {
  it("the right ones at the front just outside the right headlight and at the back's right corner, the left mirrored", () => {
    const [front, rear] = indicatorSpots(LAMPS, 1.82, 1);
    expect(front.x).toBeGreaterThan(0.62);
    expect(front.x).toBeLessThan(0.91);
    expect(front.z).toBeGreaterThan(2.2);
    expect(rear.x).toBeGreaterThan(0.6);
    expect(rear.z).toBeLessThan(-2.2);
    const [lf, lr] = indicatorSpots(LAMPS, 1.82, -1);
    expect([lf.x, lf.z, lr.x, lr.z]).toEqual([-front.x, front.z, -rear.x, rear.z]);
  });

  it("to the centimetre: 0.16 m outside the headlight, 0.04 m in from the side at least, 0.12 m in and 0.05 m up at the back, 0.03 m proud", () => {
    // A sedan 1.82 m wide, its headlights 0.62 m off its middle: the front lamp 0.78 m out, short of the side's 0.87 m.
    const [front, rear] = indicatorSpots(LAMPS, 1.82, 1);
    const cm = (p: { x: number; y: number; z: number }) => [p.x, p.y, p.z].map((v) => Math.round(v * 1000) / 1000);
    expect(cm(front)).toEqual([0.78, 0.65, 2.23]);
    expect(cm(rear)).toEqual([0.79, 0.7, -2.23]);
    // Headlights 0.8 m out on the same body: 0.96 m would be outside it, so 0.04 m in from its side.
    const [wide] = indicatorSpots([{ x: 0.8, y: 0.65, z: 2.2 }], 1.82, 1);
    expect(cm(wide)[0]).toBe(0.87);
  });

  it("in the world: a car heading east (yaw π/2) has its right side to the south (−z)", () => {
    const [front] = indicatorSpots(LAMPS, 1.82, 1);
    const w = spotInWorld(at(10, 20, 1, Math.PI / 2), front);
    expect(w.x).toBeGreaterThan(12);
    expect(w.z).toBeLessThan(20);
  });

  it("writes the nearest cars' lamps up to its room and folds those of last frame", () => {
    const out = indicatorBuffers(2);
    const lit = [10, 30, 20].map((z) => ({ transform: at(0, z, 1), spots: indicatorSpots(LAMPS, 1.82, 1) }));
    expect(writeIndicators(lit, { x: 0, z: 0 }, out, 0)).toBe(2);
    // The cars at 10 and 20 m, their front lamps forward of them.
    expect(out.positions[2]).toBeCloseTo(10 + 2.23, 6);
    expect(out.positions[2 * 12 + 2]).toBeCloseTo(20 + 2.23, 6);
    // Amber at 1.6 times its colour, the glow's strength (each of the four corners of a lamp).
    expect([...out.colors.slice(0, 4)].map((v) => Math.round(v * 1000) / 1000)).toEqual([1.6, 0.8, 0.096, 1]);
    expect(INDICATOR_AMBER).toEqual([1, 0.5, 0.06]);
    expect(writeIndicators(lit.slice(0, 1), { x: 0, z: 0 }, out, 2)).toBe(1);
    expect([...out.positions.slice(24)].every((v) => v === 0)).toBe(true);
    expect([...out.colors.slice(32)].every((v) => v === 0)).toBe(true);
  });
});

const bytesOf = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};

describe("the street's indicators drawn (ADR-0134 stage 3)", () => {
  it("flashes the signalling driving cars by day, none of a car without a signal, dark in the reference frame", () => {
    const scene = new Scene(new NullEngine());
    const city = new CityKit(scene, new ToonMaterials(scene), null, parseCityKit(bytesOf("city-kit.glb")), { labels: false });
    city.setProps(parseCityProps(bytesOf("vehicle-props.glb")));
    const views = streetVehicles({ scene, kit: () => city, glow: null, eye: () => ({ x: 0, z: 0 }), quality: "high" }, { cameraTargetTransform: null });
    views.spawn(1, { kind: "vehicle", model: "sedan", tint: 1 }, at(0, 8, 1));
    views.spawn(2, { kind: "vehicle", model: "trolleybus", tint: 2 }, at(4, 20, -1));
    views.spawn(3, { kind: "vehicle", model: "sedan", tint: 3 }, at(-4, 12));
    views.setDaylight(1);
    views.update(1 / 60, true);
    expect(views.indicators.drawn).toBe(0);
    views.update(1 / 60);
    expect(views.indicators.drawn).toBe(2);
    // Half a period on: dark; a whole one: lit again.
    views.update(1 / 3);
    expect(views.indicators.drawn).toBe(0);
    views.update(1 / 3);
    expect(views.indicators.drawn).toBe(2);
    views.move(1, at(0, 9));
    views.update(0);
    expect(views.indicators.drawn).toBe(1);
  });

  it("draws the nearest 32 cars' indicators however many signal", () => {
    const scene = new Scene(new NullEngine());
    const city = new CityKit(scene, new ToonMaterials(scene), null, parseCityKit(bytesOf("city-kit.glb")), { labels: false });
    city.setProps(parseCityProps(bytesOf("vehicle-props.glb")));
    const views = streetVehicles({ scene, kit: () => city, glow: null, eye: () => ({ x: 0, z: 0 }), quality: "high" }, { cameraTargetTransform: null });
    for (let i = 0; i < 40; i++) views.spawn(i + 1, { kind: "vehicle", model: "sedan", tint: i }, at(-9 + (i % 4) * 6, 5 + Math.floor(i / 4) * 6, 1));
    views.update(1 / 60);
    expect(views.indicators.signals.signalling).toBe(40);
    expect(views.indicators.drawn).toBe(32);
  });
});

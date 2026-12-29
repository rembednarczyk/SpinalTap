// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { Transform, VehicleModel } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Mesh, Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CityKit } from "../src/renderer/city-kit";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { mergeCityProps, parseCityProps } from "../src/renderer/city-props";
import { Fleet, VEHICLE_LOD } from "../src/renderer/vehicle-fleet";
import { SPARE } from "../src/renderer/vehicle-fleet-buffers";
import { mirrorCard } from "./fixtures/card-mirror";

/**
 * A parked car that comes or goes is written alone (G-2148): the city's 680 were laid out again for each, 0.3 to 1 s of one
 * frame. What the card draws of a fleet cars came to and went from is what it draws of the same cars laid out at once.
 */

const file = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const data = parseCityKit(file("city-kit.glb"));
const props = mergeCityProps(parseCityProps(file("city-props.glb")), parseCityProps(file("vehicle-props.glb")));
const at = (x: number, z: number): Transform => ({ position: { x, y: 0, z }, yaw: x, pitch: 0, speed: 0 });
/** Of two sizes; the far version of the second has its rear lamps on the glass that dims. */
const MODELS: readonly VehicleModel[] = ["sedan", "datsun"];
interface Car {
  readonly id: number;
  readonly model: VehicleModel;
  readonly x: number;
  readonly tint: number;
}
const carOf = (id: number, model = MODELS[id % MODELS.length]!): Car => ({ id, model, x: 60 + (id % 40) * 7, tint: id });

const fleetOf = (cars: readonly Car[]) => {
  const engine = new NullEngine();
  const card = mirrorCard(engine);
  const scene = new Scene(engine);
  const kit = new CityKit(scene, new ToonMaterials(scene), null, data, { labels: false });
  kit.setProps(props);
  const fleet = new Fleet({ scene, kit: () => kit, glow: null, eye: () => ({ x: 0, z: 0 }), quality: "high", closeUps: null }, "parked", "high");
  const spawn = (c: Car) => fleet.spawn(c.id, { kind: "vehicle", model: c.model, tint: c.tint, parked: true }, at(c.x, c.id % 97));
  /** Every third car brakes, so the lamps' colours of a car that went would show in the one in its place. */
  const frame = () => fleet.update(kit, { x: 0, z: 0 }, 1 / 60, (id) => ({ tail: id % 3 === 0 ? 0.25 : 1, backwards: false }));
  const mesh = () => scene.getMeshByName("parked") as Mesh;
  for (const c of cars) spawn(c);
  frame();
  /** The triangles the card draws, each with its corners' place, normal, UV and colour, in no order. */
  const drawn = (): string[] => {
    const kinds = [["position", 3], ["normal", 3], ["uv", 2], ["color", 4]] as const;
    const held = kinds.map(([kind, size]) => [card.of(mesh(), kind), size] as const);
    const corner = (v: number) => held.map(([a, size]) => a.subarray(v * size, (v + 1) * size).join()).join();
    const list = mesh().isEnabled() ? card.trianglesOf(mesh()) : [];
    return Array.from({ length: list.length / 3 }, (_, t) => [0, 1, 2].map((c) => corner(list[t * 3 + c]!)).join("|")).sort();
  };
  return { fleet, spawn, frame, mesh, card, drawn };
};
const row = (n: number, model?: VehicleModel) => Array.from({ length: n }, (_, i) => carOf(i + 1, model));
const vertices = (cars: readonly Car[]): number => fleetOf(cars).mesh().getTotalVertices();

describe("a car that comes to a fleet or goes from it (G-2148)", () => {
  it("sends its own geometry and no other's, into the buffers that are there", () => {
    const { fleet, spawn, frame, mesh, card } = fleetOf(row(20));
    const buffers = ["position", "normal", "uv", "color"].map((k) => mesh().getVertexBuffer(k));
    const one = vertices([carOf(21)]);
    card.floats = 0;
    spawn(carOf(21));
    frame();
    // A position, a normal, a UV and a colour a vertex, the shown version's place once.
    expect(card.floats).toBeGreaterThan(0);
    expect(card.floats).toBeLessThanOrEqual(one * (3 + 3 + 2 + 4));
    card.floats = 0;
    fleet.despawn(7);
    frame();
    expect(card.floats).toBe(0);
    expect(["position", "normal", "uv", "color"].every((k, i) => mesh().getVertexBuffer(k) === buffers[i]), "the buffers that were there").toBe(true);
    expect(fleet.stats.parked).toBe(20);
  });

  it("leaves the picture of the same cars laid out at once, whoever came, went and came back in whose place", () => {
    const seed = row(24);
    const { fleet, spawn, frame, mesh, drawn } = fleetOf(seed);
    const buffer = mesh().getVertexBuffer("position");
    const here = new Map(seed.map((c) => [c.id, c]));
    for (let i = 0; i < 60; i++) {
      const gone = [...here.keys()][(i * 7) % here.size]!;
      fleet.despawn(gone);
      here.delete(gone);
      if (i % 4 === 0) frame();
      // One of the same model comes elsewhere, its tint and lamps its own.
      const c = carOf(gone + 30);
      here.set(c.id, c);
      spawn(c);
      if (i % 3 === 0) frame();
    }
    frame();
    expect(mesh().getVertexBuffer("position") === buffer, "the buffers that were there").toBe(true);
    expect(drawn()).toEqual(fleetOf([...here.values()]).drawn());
  });

  it("gone before it was ever drawn, leaves nothing, and spawned again under its id stands once", () => {
    const { fleet, spawn, frame, drawn } = fleetOf(row(3));
    const before = drawn();
    spawn(carOf(9));
    fleet.despawn(9);
    spawn(carOf(2));
    frame();
    expect(drawn()).toEqual(before);
  });

  it("gone before it was ever drawn, takes no place from those that come", () => {
    const { fleet, spawn, frame, mesh } = fleetOf(row(SPARE.from));
    const buffer = mesh().getVertexBuffer("position");
    for (let i = 0; i < 3 * SPARE.cars; i++) {
      spawn(carOf(100));
      fleet.despawn(100);
    }
    spawn(carOf(100));
    frame();
    expect(mesh().getVertexBuffer("position") === buffer, "the buffers that were there").toBe(true);
  });

  it("the last to go leaves no picture, and the next to come has one", () => {
    const { fleet, spawn, frame, drawn } = fleetOf([carOf(1)]);
    const one = drawn();
    fleet.despawn(1);
    frame();
    expect(drawn()).toEqual([]);
    spawn(carOf(1));
    frame();
    expect(drawn()).toEqual(one);
  });

  it("a smaller fleet laid out after a load has no places of the one before", () => {
    const { fleet, spawn, frame, drawn } = fleetOf(row(SPARE.from + 4));
    fleet.clear();
    for (const c of row(3)) spawn(c);
    frame();
    spawn(carOf(4));
    frame();
    expect(drawn()).toEqual(fleetOf(row(4)).drawn());
  });

  it("those that came with one too many go to the card once, with all the others", () => {
    const { spawn, frame, mesh, card } = fleetOf(row(SPARE.from));
    const buffer = mesh().getVertexBuffer("position");
    const all = row(SPARE.from + 3 * SPARE.cars);
    for (const c of all.slice(SPARE.from)) spawn(c);
    card.floats = 0;
    frame();
    expect(mesh().getVertexBuffer("position") === buffer, "laid out anew").toBe(false);
    expect(card.floats).toBe(fleetOf(all).card.floats);
  });

  it("a fleet the bounds no longer reach past: those of the cars left", () => {
    const { fleet, frame, mesh } = fleetOf([carOf(1), carOf(10)]);
    const reach = () => mesh().subMeshes[0]!.getBoundingInfo().boundingBox.maximumWorld.x;
    expect(reach()).toBeGreaterThan(carOf(10).x);
    fleet.despawn(10);
    frame();
    expect(reach()).toBeLessThan(carOf(10).x);
    expect(carOf(10).x).toBeLessThan(VEHICLE_LOD.high.draw);
  });

  it.each([
    [15, 0],
    [16, 8],
  ])("a fleet of %i has room to spare for %i of its largest", (n, cars) => {
    expect(SPARE).toEqual({ from: 16, cars: 8 });
    // Every one of one tint, so of one look and one size.
    const same = (i: number): Car => ({ ...carOf(100, "datsun"), id: 100 * (i + 1) });
    const { spawn, frame, mesh, drawn } = fleetOf(Array.from({ length: n }, (_, i) => same(i)));
    const buffer = mesh().getVertexBuffer("position");
    let came = 0;
    while (mesh().getVertexBuffer("position") === buffer && came < 40) {
      came++;
      spawn(same(n + came - 1));
      frame();
    }
    // The one that found no place had them all laid out again.
    expect(came - 1).toBe(cars);
    expect(drawn()).toEqual(fleetOf(Array.from({ length: n + came }, (_, i) => same(i))).drawn());
  });
});

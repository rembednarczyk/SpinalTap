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

const fleetOf = (cars: readonly Car[], eye = { x: 0, z: 0 }, looks = props) => {
  const engine = new NullEngine();
  const card = mirrorCard(engine);
  const scene = new Scene(engine);
  const kit = new CityKit(scene, new ToonMaterials(scene), null, data, { labels: false });
  kit.setProps(looks);
  const fleet = new Fleet({ scene, kit: () => kit, glow: null, eye: () => eye, quality: "high", closeUps: null }, "parked", "high");
  const spawn = (c: Car) => fleet.spawn(c.id, { kind: "vehicle", model: c.model, tint: c.tint, parked: true }, at(c.x, c.id % 97));
  /** Every third car brakes, so the lamps' colours of a car that went would show in the one in its place. */
  const frame = () => fleet.update(kit, eye, 1 / 60, (id) => ({ tail: id % 3 === 0 ? 0.25 : 1, backwards: false }));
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
  return { fleet, spawn, frame, mesh, card, drawn, eye, kit };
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
    const { fleet, spawn, frame, mesh } = fleetOf(row(16));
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
    const { fleet, spawn, frame, drawn } = fleetOf(row(20));
    fleet.clear();
    for (const c of row(3)) spawn(c);
    frame();
    spawn(carOf(4));
    frame();
    expect(drawn()).toEqual(fleetOf(row(4)).drawn());
  });

  it("those that came with one too many go to the card once, with all the others", () => {
    const { spawn, frame, mesh, card } = fleetOf(row(3));
    const buffer = mesh().getVertexBuffer("position");
    const all = row(3 + 2 * SPARE.cars);
    for (const c of all.slice(3)) spawn(c);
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
    [1, 8],
    [16, 8],
    [17, 9],
    [24, 12],
  ])("a fleet of %i has room to spare for %i of its largest", (n, cars) => {
    expect(SPARE).toEqual({ cars: 8, share: 0.5 });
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

  it.each(["first", "last"] as const)("one large car, laid out %s among small ones, has room to spare for as large ones (G-2249)", (place) => {
    const like = (model: VehicleModel, i: number): Car => ({ ...carOf(100, model), id: 100 * (i + 1) });
    const [large, small] = [...MODELS].sort((a, b) => vertices([like(b, 0)]) - vertices([like(a, 0)])) as [VehicleModel, VehicleModel];
    expect(vertices([like(large, 0)]), "of two sizes").toBeGreaterThan(vertices([like(small, 0)]));
    const n = 2 * SPARE.cars;
    const { spawn, frame, mesh } = fleetOf(Array.from({ length: n }, (_, i) => like(i === (place === "first" ? 0 : n - 1) ? large : small, i)));
    const buffer = mesh().getVertexBuffer("position");
    const came = (i: number): boolean => {
      spawn(like(large, n + i));
      frame();
      return mesh().getVertexBuffer("position") === buffer;
    };
    for (let i = 0; i < SPARE.cars; i++) expect(came(i), `a place for large car ${i + 1} that comes`).toBe(true);
    expect(came(SPARE.cars), "and none more").toBe(false);
  });
});

/** The city's 654 parked cars held 210 MB of buffers, 58 to 77 of them near enough to be drawn (G-2042). */
describe("a fleet far longer than she sees (G-2042)", () => {
  const { draw } = VEHICLE_LOD.high;
  /** A street of cars, one each 12 m. */
  const street = (n: number): Car[] => Array.from({ length: n }, (_, i) => ({ id: i + 1, model: MODELS[i % 2]!, x: i * 12, tint: i % 3 }));

  it("holds the geometry of the cars near enough to be drawn and of no other", () => {
    const far = street(200);
    const near = far.filter((c) => Math.hypot(c.x, c.id % 97) <= draw);
    expect(near.length).toBeLessThan(25);
    expect(vertices(far)).toBe(vertices(near));
    // The last centimetre: a car at the draw distance has a place, one past it has none.
    const one = (x: number) => fleetOf([{ ...carOf(97), x }]).mesh();
    expect(one(draw)?.getTotalVertices()).toBeGreaterThan(0);
    expect(one(draw + 0.01)).toBeNull();
  });

  it("walked along, takes its cars in turn into the buffers that are there, and shows what one laid out there shows", () => {
    const cars = street(200);
    const { frame, mesh, card, drawn, eye, fleet } = fleetOf(cars, { x: 600, z: 0 });
    const buffer = mesh().getVertexBuffer("position");
    const whole = mesh().getTotalVertices() * 12;
    let most = 0;
    for (; eye.x < 1800; eye.x += 6) {
      card.floats = 0;
      frame();
      most = Math.max(most, card.floats);
    }
    expect(mesh().getVertexBuffer("position") === buffer, "the buffers that were there").toBe(true);
    // A few cars a frame, not all.
    expect(most).toBeLessThan(whole / 8);
    frame();
    const there = fleetOf(cars, { ...eye });
    expect(fleet.stats).toEqual(there.fleet.stats);
    expect(drawn()).toEqual(there.drawn());
    // And back at once, as a load in another district or a metro ride takes her.
    eye.x = 600;
    frame();
    expect(drawn()).toEqual(fleetOf(cars, { x: 600, z: 0 }).drawn());
  });

  it("a car on the edge of what is drawn keeps its place: a step back and forth folds and lays its far version, and no more", () => {
    const { frame, card, eye, fleet } = fleetOf([{ ...carOf(97), x: draw }, { ...carOf(100), x: 0 }]);
    const seen: number[] = [];
    const sent = new Set<number>();
    for (const x of [-1, 0, -1, 0]) {
      eye.x = x;
      card.floats = 0;
      frame();
      seen.push(fleet.stats.far);
      sent.add(card.floats);
    }
    expect(seen).toEqual([0, 1, 0, 1]);
    expect(sent.size, "the same each time").toBe(1);
  });

  it("takes the looks that come while a car she left behind still holds its place, and shows it in them when she is back", () => {
    const { frame, eye, kit, drawn, spawn } = fleetOf(row(3), { x: 0, z: 0 }, parseCityProps(file("city-props.glb")));
    const plain = drawn();
    eye.x = -900;
    frame();
    kit.setProps(props);
    spawn({ ...carOf(9), x: -880 });
    frame();
    eye.x = 0;
    frame();
    expect(drawn()).not.toEqual(plain);
    expect(drawn()).toEqual(fleetOf(row(3)).drawn());
  });

  it("comes into sight where none was: a street she drives up to", () => {
    const { frame, mesh, eye, drawn } = fleetOf(street(5), { x: -900, z: 0 });
    expect(mesh()).toBeNull();
    eye.x = 0;
    frame();
    expect(drawn()).toEqual(fleetOf(street(5)).drawn());
  });
});

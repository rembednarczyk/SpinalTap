// @ts-expect-error The engine is typed for the browser; the test reads the file off disk.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { mergeCityProps, parseCityProps, transformProp } from "../src/renderer/city-props";
import { MeshSink } from "../src/renderer/mesh-sink";
import { RACK_SLOTS } from "../src/renderer/mapcity/prop-e2";
import { TILT_LIMIT, bikeTilt } from "../src/renderer/mapcity/rack-tilt";
import { bakeRack, rackXforms } from "../src/renderer/mapcity/street-models";

const file = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const props = mergeCityProps(parseCityProps(file("city-props.glb")), parseCityProps(file("street-props.glb")));

/** A slope of 20 % down the rack's yaw and 8 % across it, like the Fara's rack by Grodzka (G-1019). */
const yaw = 0.4;
const ground = (x: number, z: number): number => 3 + 0.2 * (x * Math.sin(yaw) + z * Math.cos(yaw)) + 0.08 * (x * Math.cos(yaw) - z * Math.sin(yaw));
const rack = { prop: "bike-rack" as const, x: 10, y: ground(10, -4), z: -4, yaw, shape: 3, scale: 1 };

type V = { x: number; y: number; z: number };
const points = (positions: ArrayLike<number>): V[] => Array.from({ length: positions.length / 3 }, (_, i) => ({ x: positions[i * 3]!, y: positions[i * 3 + 1]!, z: positions[i * 3 + 2]! }));
/** A world point in the rack's frame (`placePoint` inverted). */
const local = (v: V): V => {
  const dx = v.x - rack.x;
  const dz = v.z - rack.z;
  return { x: dx * Math.cos(yaw) - dz * Math.sin(yaw), y: v.y, z: dx * Math.sin(yaw) + dz * Math.cos(yaw) };
};
/** How far over the ground the lowest point of each end of a bike stands (its tyres). */
const tyres = (vs: readonly V[]): number[] =>
  [vs.filter((v) => local(v).z > 0), vs.filter((v) => local(v).z < 0)].map((end) => {
    const low = end.reduce((a, v) => (v.y < a.y ? v : a));
    return low.y - ground(low.x, low.z);
  });

describe("bikes parked at a rack on a slope (G-1019)", () => {
  it("pitches the models of the props files to the ground under both tyres", () => {
    const over = rackXforms(props, rack, ground).flatMap((b) => tyres(points(transformProp(b.model, b.xf).positions)));
    expect(over).toHaveLength(4);
    for (const d of over) expect(Math.abs(d)).toBeLessThanOrEqual(0.03);
  });

  it("pitches the procedural bikes of the phones the same way", () => {
    const sink = new MeshSink();
    bakeRack(sink, null, rack, ground);
    const vs = points(sink.positions);
    // A bike's tyres: its slot's line beyond the hoops' legs (|z| 0.3 m).
    const over = RACK_SLOTS.flatMap((slot) => tyres(vs.filter((v) => Math.abs(local(v).x - slot) < 0.04 && Math.abs(local(v).z) > 0.4)));
    expect(over).toHaveLength(4);
    for (const d of over) expect(Math.abs(d)).toBeLessThanOrEqual(0.05);
  });

  it("keeps a bike level on flat ground and caps the pitch on a step", () => {
    expect(bikeTilt(rack, 0, () => 3)).toEqual({ pitch: 0, lift: 0 });
    const step = (x: number, z: number) => (x * Math.sin(yaw) + z * Math.cos(yaw) > 10 * Math.sin(yaw) - 4 * Math.cos(yaw) ? 1 : 0);
    expect(bikeTilt(rack, 0, step).pitch).toBeCloseTo(TILT_LIMIT, 6);
  });
});

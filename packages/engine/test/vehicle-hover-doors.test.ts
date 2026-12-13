// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import type { Transform } from "@seki/core";
import { describe, expect, it } from "vitest";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { parseCityProps } from "../src/renderer/city-props";
import { placeTemplate } from "../src/renderer/vehicle-closeups";
import { closeUpTemplate } from "../src/renderer/vehicle-models";
import { VEHICLE_VARIANTS } from "../src/renderer/vehicle-variants";

/*
 * Tessen's patrol car opens both doors (ADR-0116 stage 5b2): its crew gets in and out on both sides,
 * the driver by the left door, the other by the right. The bake cuts the right door out as the
 * driver's along the same outline mirrored (`tools/city_vehicle_hover.py`, `_passenger_door`) and
 * leaves it the close-up's last range, unlined; the engine makes it solid (`solidDoor`) and swings it
 * up by `Transform.doorRight` as the driver's by `door`.
 */

const bytesOf = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const kit = parseCityKit(bytesOf("city-kit.glb"));
const hi = parseCityProps(bytesOf("vehicles/veh-tessen-hi.glb"));
const t = closeUpTemplate(kit, hi, "veh-tessen-hi", "tessen-hover", 0, VEHICLE_VARIANTS["tessen-hover"][0]!.livery)!;

/** The open edges of the triangles of vertex range [first, first + count): a solid door has none. */
const openEdges = (first: number, count: number): number => {
  const key = (v: number): string => [0, 1, 2].map((i) => Math.round(t.positions[v * 3 + i]! * 1e4)).join(",");
  const uses = new Map<string, number>();
  for (let i = 0; i < t.indices.length; i += 3) {
    const tri = [t.indices[i]!, t.indices[i + 1]!, t.indices[i + 2]!];
    if (!tri.every((v) => v >= first && v < first + count)) continue;
    for (let e = 0; e < 3; e++) {
      const k = [key(tri[e]!), key(tri[(e + 1) % 3]!)].sort().join("|");
      uses.set(k, (uses.get(k) ?? 0) + 1);
    }
  }
  return [...uses.values()].filter((n) => n === 1).length;
};

/** The highest point of vertex range [first, first + count) of the close-up placed at the origin with its doors as given. */
const top = (first: number, count: number, door?: number, doorRight?: number): number => {
  const positions = new Float32Array(t.vertexCount * 3);
  const normals = new Float32Array(t.vertexCount * 3);
  const tr: Transform = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0, ...(door ? { door } : {}), ...(doorRight ? { doorRight } : {}) };
  placeTemplate(t, positions, normals, 0, tr);
  let y = -Infinity;
  for (let v = first; v < first + count; v++) y = Math.max(y, positions[v * 3 + 1]!);
  return y;
};

describe("Tessen's patrol car's two doors (ADR-0116 stage 5b2)", () => {
  it("has the right door as the driver's mirrored: the other side, the same hinge, solid from inside", () => {
    const [left, right] = [t.door!, t.doorRight!];
    expect(right.side).toBe(-left.side);
    expect(Math.abs(right.hinge.y - left.hinge.y)).toBeLessThan(0.02);
    expect(Math.abs(right.hinge.z - left.hinge.z)).toBeLessThan(0.02);
    expect(right.count).toBeGreaterThan(400);
    // Last in the close-up, made solid there: no open edge.
    expect(right.first).toBeGreaterThan(left.first);
    expect(right.first + right.count).toBe(t.vertexCount);
    expect(openEdges(right.first, right.count)).toBe(0);
  });

  it("swings each door up by its own transform, the other left shut", () => {
    const [left, right] = [t.door!, t.doorRight!];
    const shut = { left: top(left.first, left.count), right: top(right.first, right.count) };
    expect(top(right.first, right.count, undefined, 1)).toBeGreaterThan(shut.right + 0.4);
    expect(top(left.first, left.count, undefined, 1)).toBe(shut.left);
    expect(top(left.first, left.count, 1)).toBeGreaterThan(shut.left + 0.4);
    expect(top(right.first, right.count, 1)).toBe(shut.right);
  });
});

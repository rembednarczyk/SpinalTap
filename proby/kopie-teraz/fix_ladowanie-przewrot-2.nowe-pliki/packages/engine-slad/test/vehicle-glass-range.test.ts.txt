// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import type { VehicleModel } from "@seki/core";
import { describe, expect, it } from "vitest";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { parseCityProps } from "../src/renderer/city-props";
import { type VehicleTemplate, closeUpTemplate } from "../src/renderer/vehicle-models";
import { VEHICLE_VARIANTS } from "../src/renderer/vehicle-variants";

/**
 * ADR-0131 stage 3a: each close-up's panes together in its file (`extras.glass`, one range of its indices) with their
 * tint per vertex (`_TINT`: 0.25 ahead of the B-pillar, 0.65 behind it; `tools/city_vehicle_glass.py`), carried to its
 * template on every body that wears it (`VehicleTemplate.glass`), for the glass of stage 3b. Before it the panes were
 * runs scattered through the index buffer (the Kozioł GT's 382 triangles in 33 runs), on the 930, the 240K and the Merc
 * not marked at all, and no file had a tint.
 */

const bytesOf = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const kit = parseCityKit(bytesOf("city-kit.glb"));

/** Each close-up's panes ahead of its B-pillar and behind it (triangles), and those of its doors. */
const LOOKS: Readonly<Record<string, { readonly front: number; readonly rear: number; readonly door: number }>> = {
  "veh-koziol": { front: 380, rear: 2, door: 89 },
  "veh-porsche": { front: 158, rear: 170, door: 23 },
  "veh-datsun": { front: 208, rear: 139, door: 41 },
  "veh-tessen": { front: 188, rear: 71, door: 12 },
  "veh-cyber": { front: 122, rear: 20, door: 0 },
  "veh-trolleybus": { front: 24, rear: 104, door: 0 },
};
/** Every body that wears a look (the hovers' too, not among the street's `VEHICLE_MODELS`). */
const BODIES = Object.keys(VEHICLE_VARIANTS) as VehicleModel[];
const CASES = Object.keys(LOOKS).flatMap((look) => BODIES.filter((m) => VEHICLE_VARIANTS[m].some((v) => v.key === look)).map((model) => ({ look, model })));

const template = (look: string, model: VehicleModel): VehicleTemplate => closeUpTemplate(kit, parseCityProps(bytesOf(`vehicles/${look}-hi.glb`)), `${look}-hi`, model, 0)!;

/** The template's panes: each triangle's vertices, its middle's z, and its tint (one per triangle: none is split). */
const panesOf = (t: VehicleTemplate) => {
  const [first, count] = t.glass!.range;
  return Array.from({ length: count / 3 }, (_, k) => {
    const v = [0, 1, 2].map((c) => t.indices[first + k * 3 + c]!);
    const tints = new Set(v.map((i) => t.glass!.tint[i]!));
    expect(tints.size).toBe(1);
    return { v, z: v.reduce((s, i) => s + t.positions[i * 3 + 2]!, 0) / 3, tint: [...tints][0]! };
  });
};

describe("the close-ups' glass in their files (ADR-0131 stage 3a)", () => {
  it("wears every close-up with its glass on some body: the six looks", () => {
    expect([...new Set(CASES.map((c) => c.look))]).toEqual(Object.keys(LOOKS));
    expect(CASES.length).toBeGreaterThanOrEqual(10);
  });

  it.each(CASES)("keeps the $look's panes together on the $model's body, the model's own indices, tinted and nothing else", ({ look, model }) => {
    const hi = parseCityProps(bytesOf(`vehicles/${look}-hi.glb`)).models.get(`${look}-hi`)!;
    const t = template(look, model);
    const [first, count] = t.glass!.range;
    // The file's range, the model's indices as they are (it is first in the template), within them.
    expect(t.glass!.range).toEqual(hi.glass);
    expect(first % 3).toBe(0);
    expect(first + count).toBeLessThanOrEqual(hi.indices.length);
    expect(Array.from(t.indices.subarray(first, first + count))).toEqual(Array.from(hi.indices.subarray(first, first + count)));
    // A tint on each of the template's vertices: the panes' alone, the parts added after the model's (the trolleybus's
    // gear, a door's inside) none.
    expect(t.glass!.tint.length).toBe(t.vertexCount);
    const panes = panesOf(t);
    const tinted = new Set(panes.flatMap((p) => p.v));
    expect(t.glass!.tint.reduce((n, x, i) => n + (x > 0 ? 1 : 0) - (tinted.has(i) ? 1 : 0), 0)).toBe(0);
    expect([...new Set(panes.map((p) => p.tint))].sort()).toEqual([Math.fround(0.25), Math.fround(0.65)]);
  });

  it.each(CASES)("splits the $look's panes at its B-pillar on the $model's body: 0.25 ahead, 0.65 behind", ({ look, model }) => {
    const panes = panesOf(template(look, model));
    const front = panes.filter((p) => p.tint === Math.fround(0.25));
    const rear = panes.filter((p) => p.tint === Math.fround(0.65));
    expect([front.length, rear.length]).toEqual([LOOKS[look]!.front, LOOKS[look]!.rear]);
    // Turned round to face +z: every front pane's middle ahead of every rear pane's.
    expect(Math.min(...front.map((p) => p.z))).toBeGreaterThan(Math.max(...rear.map((p) => p.z)));
  });

  it.each(CASES.filter((c) => LOOKS[c.look]!.door > 0))("opens the $look's door with its window on the $model's body", ({ look, model }) => {
    const t = template(look, model);
    const doors = [t.door, t.doorRight].filter((d) => d !== undefined).map((d) => [d.first, d.first + d.count] as const);
    const inDoor = (i: number) => doors.some(([a, b]) => i >= a && i < b);
    const panes = panesOf(t);
    // The doors' windows in the glass's range, whole (no pane torn between a door and the body), all the front's.
    const touching = panes.filter((p) => p.v.some(inDoor));
    expect(touching.every((p) => p.v.every(inDoor))).toBe(true);
    expect(touching.length).toBe(LOOKS[look]!.door);
    expect(touching.every((p) => p.tint === Math.fround(0.25))).toBe(true);
  });

  it("leaves the Merc's nose on the body (G-1833): its 4 triangles on the skin's glass, 2.25 m ahead, are no pane", () => {
    const hi = parseCityProps(bytesOf("vehicles/veh-tessen-hi.glb")).models.get("veh-tessen-hi")!;
    const [first, count] = hi.glass!;
    const mid = (k: number, axis: number) => [0, 1, 2].reduce((s, c) => s + hi.positions[hi.indices[k * 3 + c]! * 3 + axis]!, 0) / 3;
    const triangles = Array.from({ length: hi.indices.length / 3 }, (_, k) => k);
    const inGlass = (k: number) => k * 3 >= first && k * 3 < first + count;
    // The nose's 4 (1.18 m up on its middle, 2.25 m from the car's), now the body's; every pane 0.7 m behind them or more.
    const nose = triangles.filter((k) => Math.abs(mid(k, 0)) < 0.02 && Math.abs(mid(k, 1) - 1.183) < 0.005 && Math.abs(Math.abs(mid(k, 2)) - 2.255) < 0.015);
    expect(nose.length).toBe(4);
    expect(nose.some(inGlass)).toBe(false);
    expect(Math.max(...triangles.filter(inGlass).map((k) => Math.abs(mid(k, 2))))).toBeLessThan(1.6);
  });
});

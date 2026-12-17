// @ts-expect-error The engine is typed for the browser; the test reads the props off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene, VertexBuffer } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CityKit } from "../src/renderer/city-kit";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { mergeCityProps, parseCityProps } from "../src/renderer/city-props";
import { DRONE_KINDS } from "../src/renderer/drones/drone-flight";
import { type DroneLane, type DroneWorld, STEP } from "../src/renderer/drones/drone-lanes";
import { withLenses } from "../src/renderer/drones/drone-lenses";
import { type DroneTemplate, propsDrone } from "../src/renderer/drones/drone-models";
import { ROTOR_SPEED, spinBuffers, spinRotors } from "../src/renderer/drones/drone-rotors";
import { DroneViews } from "../src/renderer/drones/drone-views";
import { patrolTemplates } from "../src/renderer/drones/patrol-models";

/*
 * The drones' fans spin (the user's decision of 17.12): drone-props.glb keeps each fan's blades and hub as a rotor of
 * its own (tools/city_drone_rotors.py) and the views turn them about the fan's axis each frame, drawing only.
 */

const file = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const data = parseCityKit(file("city-kit.glb"));
const props = mergeCityProps(parseCityProps(file("city-props.glb")), parseCityProps(file("drone-props.glb")));

type V = [number, number, number];
const at = (a: Float32Array, v: number): V => [a[v * 3]!, a[v * 3 + 1]!, a[v * 3 + 2]!];
const sub = (a: V, b: readonly number[]): V => [a[0] - b[0]!, a[1] - b[1]!, a[2] - b[2]!];
const dot = (a: readonly number[], b: readonly number[]): number => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
const len = (a: V): number => Math.hypot(...a);
/** A point's height along the axis and its distance from it, about `o`. */
const polar = (p: V, o: readonly number[], k: readonly number[]): [number, number] => {
  const d = sub(p, o);
  const h = dot(d, k);
  return [h, len(sub(d, [k[0]! * h, k[1]! * h, k[2]! * h]))];
};

describe("the drones' rotors (decision of 17.12)", () => {
  it("each kind's model has its two fans' rotors: opposite spins, axes up, their vertices round the hub, last in the model", () => {
    for (const kind of DRONE_KINDS) {
      const t = propsDrone(data, props, kind)!;
      const rotors = t.rotors ?? [];
      expect(rotors, kind).toHaveLength(2);
      expect(rotors.map((r) => r.spin).sort(), kind).toEqual([-1, 1]);
      expect(Math.sign(rotors[0]!.at[0]), kind).toBe(-Math.sign(rotors[1]!.at[0]));
      expect(rotors[1]!.to, kind).toBe(t.vertexCount);
      expect(rotors[0]!.to, kind).toBe(rotors[1]!.from);
      for (const r of rotors) {
        expect(Math.abs(Math.hypot(...r.axis) - 1), kind).toBeLessThan(1e-3);
        expect(r.axis[1], kind).toBeGreaterThan(0.5);
        // The hub out at the fan, a blade's tip within the duct's 0.85 m (the fans span the drone's width).
        expect(Math.abs(r.at[0]), kind).toBeGreaterThan(0.7);
        let reach = 0;
        for (let v = r.from; v < r.to; v++) reach = Math.max(reach, polar(at(t.positions, v), r.at, r.axis)[1]);
        expect(reach, kind).toBeGreaterThan(0.25);
        expect(reach, kind).toBeLessThan(0.45);
      }
      // The lenses keep them: they add vertices after the model's, they move none.
      expect(withLenses(data, t).rotors, kind).toEqual(rotors);
    }
    const patrol = propsDrone(data, props, "patrol")!.rotors!;
    const low = patrolTemplates(data, props).near.rotors!;
    expect(low.map((r) => [r.from, r.to, r.spin])).toEqual(patrol.map((r) => [r.from, r.to, r.spin]));
    expect(low[0]!.at[0] / patrol[0]!.at[0]).toBeLessThan(1);
  });

  it("turns only the rotors, about their axes, back where they were after a full turn", () => {
    const t: DroneTemplate = propsDrone(data, props, "delivery")!;
    const out = spinBuffers(t)!;
    spinRotors(t, 0.05, 0.3, out);
    const rotor = new Set(t.rotors!.flatMap((r) => Array.from({ length: r.to - r.from }, (_, k) => r.from + k)));
    let moved = 0;
    for (let v = 0; v < t.vertexCount; v++) {
      if (!rotor.has(v)) {
        expect(at(out.positions, v)).toEqual(at(t.positions, v));
        expect(at(out.normals, v)).toEqual(at(t.normals, v));
      }
    }
    for (const r of t.rotors!) {
      for (let v = r.from; v < r.to; v++) {
        const [h0, d0] = polar(at(t.positions, v), r.at, r.axis);
        const [h1, d1] = polar(at(out.positions, v), r.at, r.axis);
        expect(Math.abs(h1 - h0)).toBeLessThan(1e-5);
        expect(Math.abs(d1 - d0)).toBeLessThan(1e-5);
        expect(Math.abs(len(at(out.normals, v)) - len(at(t.normals, v)))).toBeLessThan(1e-5);
        moved = Math.max(moved, len(sub(at(out.positions, v), at(t.positions, v))));
      }
    }
    expect(moved).toBeGreaterThan(0.1);
    // A full turn, the beat's shift taken back: as the model has them.
    spinRotors(t, (2 * Math.PI) / ROTOR_SPEED - 0.3 * (2 * Math.PI) / ROTOR_SPEED, 0.3, out);
    for (const r of t.rotors!) for (let v = r.from; v < r.to; v++) expect(len(sub(at(out.positions, v), at(t.positions, v)))).toBeLessThan(1e-4);
  });

  it("spins them in the views as the drone flies, the airframe still about itself, and holds them in the reference still", () => {
    const scene = new Scene(new NullEngine());
    const kit = new CityKit(scene, new ToonMaterials(scene), null, data, { labels: false });
    // A straight lane: on its leg a drone's heading holds, so its airframe's shape in the world does.
    const lane: DroneLane = { points: Array.from({ length: 51 }, (_, i) => ({ x: i * STEP, z: 0 })), levels: Array.from({ length: 51 }, () => 30), length: 200, seed: 7 };
    const world: DroneWorld = { axes: [], roads: [], buildings: [], groundAt: () => 0 };
    const views = new DroneViews({ scene, kit: () => kit, props: () => props, world: () => world, eye: () => ({ x: 100, y: 2, z: 30 }), quality: "high", plan: () => [lane] });
    views.update(0.016, false);
    const slots = (views as unknown as { slots: { near: boolean; shown: boolean; offset: number; template: DroneTemplate }[] }).slots;
    const mesh = () => scene.meshes.find((m) => m.name === "drones")!.getVerticesData(VertexBuffer.PositionKind)!;
    const slot = slots.find((s) => s.near && s.shown && s.template.rotors)!;
    expect(slot).toBeDefined();
    const r = slot.template.rotors![0]!;
    // The blade's vertex furthest out: a turn moves it most.
    let tip = r.from;
    for (let v = r.from; v < r.to; v++) if (polar(at(slot.template.positions, v), r.at, r.axis)[1] > polar(at(slot.template.positions, tip), r.at, r.axis)[1]) tip = v;
    const hull = [0, 1].map((k) => slot.offset + k);
    // A blade's vertex and two of the airframe's, seen from the first airframe vertex.
    const shape = () => {
      const p = Float32Array.from(mesh());
      return { hull: sub(at(p, hull[1]!), at(p, hull[0]!)), blade: sub(at(p, slot.offset + tip), at(p, hull[0]!)) };
    };
    const a = shape();
    views.update(0.5, true);
    expect(shape()).toEqual(a);
    views.update(0.05, false);
    const b = shape();
    for (let k = 0; k < 3; k++) expect(Math.abs(b.hull[k]! - a.hull[k]!)).toBeLessThan(1e-4);
    expect(len(sub(b.blade, a.blade))).toBeGreaterThan(0.2);
  });
});

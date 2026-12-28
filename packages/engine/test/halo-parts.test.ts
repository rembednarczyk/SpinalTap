import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { StreetPropItem } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import type { MeshSink } from "../src/renderer/mesh-sink";
import { HaloParts, haloMesh } from "../src/renderer/mapcity/halo-parts";
import { type PoolGround, type SheetOf, POOL_LIFT } from "../src/renderer/mapcity/lamp-pool";
import { planHalo } from "../src/renderer/mapcity/prop-batch";
import { StreetProps } from "../src/renderer/mapcity/street-props";

/**
 * The halos' one mesh is put together again whenever a block of furniture comes or goes (G-2101): only the lamps that came
 * are planned, and what is drawn is what all of them planned anew would be.
 */

const SIZE = 4;
const at = { x: 0, y: 5, z: 0 };
const plan = (sink: MeshSink, sheetOf: SheetOf) => planHalo(sink, at, "#ff8000", 2, { size: SIZE, sheet: sheetOf(at.x, at.z, SIZE, 0) });
const KINDS = ["position", "color", "uv", "uv2"] as const;

describe("a lamp's halos, made once", () => {
  it("are planned again only when more of the ground under them has come, or for another model", () => {
    const lamp = {};
    // The ground is held up to here, a gentle rise.
    let east = 1;
    const parts = new HaloParts((x) => (x > east ? null : 0.1 * x));
    let plans = 0;
    const make = (model = "lamp") => parts.of(lamp, model, (sink, sheetOf) => (plans++, plan(sink, sheetOf)));
    const top = () => Math.max(...make().positions.filter((_, i) => i % 3 === 1 && i >= 12));
    const first = make();
    expect([make() === first, plans]).toEqual([true, 1]);
    // Some of what was missing, then the rest of it.
    east = 2;
    expect(top()).toBeCloseTo(0.2 + POOL_LIFT, 6);
    expect(plans).toBe(2);
    east = 100;
    expect(top()).toBeCloseTo(0.1 * SIZE + POOL_LIFT, 6);
    expect(plans).toBe(3);
    const whole = make();
    expect([make() === whole, plans]).toEqual([true, 3]);
    const pole = make("pole");
    expect([pole === whole, make("pole") === pole, plans]).toEqual([false, true, 4]);
  });

  it("are one mesh in their order, each part's triangles on its own corners", () => {
    const scene = new Scene(new NullEngine());
    const [a, b] = [0, 1].map((n) => new HaloParts((x) => n * Math.sin(x)).of({}, null, plan));
    const mesh = haloMesh(scene, "h", [a!, b!, a!])!;
    KINDS.forEach((kind, k) => {
      const of = (p: typeof a) => [p!.positions, p!.colors, p!.uvs, p!.uvs2][k]!;
      expect([...mesh.getVerticesData(kind)!]).toEqual([...of(a), ...of(b), ...of(a)]);
    });
    const [va, vb] = [a!.positions.length / 3, b!.positions.length / 3];
    expect(vb).toBeGreaterThan(va);
    expect([...mesh.getIndices()!]).toEqual([...a!.indices, ...[...b!.indices].map((i) => va + i), ...[...a!.indices].map((i) => va + vb + i)]);
    expect(haloMesh(scene, "none", [])).toBeNull();
  });
});

describe("the city's halos as blocks of furniture come and go", () => {
  const lamps = (x: number): StreetPropItem[] => [0, 20, 40].map((z) => ({ prop: "lamp-park", x, y: 0, z, yaw: 0, variant: 0 }));
  // East of the city, clear of the scenes' lights.
  const hills: PoolGround = (x, z) => Math.sin(x / 3) + Math.cos(z / 4);
  const cityOf = (ground: PoolGround) => {
    const scene = new Scene(new NullEngine());
    const props = new StreetProps({ scene, materials: new ToonMaterials(scene), quality: "high", now: () => 0, ground });
    const halo = () => {
      const mesh = props.meshes.find((m) => m.name === "props-halo")!;
      return [...KINDS.map((kind) => [...mesh.getVerticesData(kind)!]), [...mesh.getIndices()!]];
    };
    return { props, halo };
  };

  it("reads the ground under the lamps that came and under no other, and draws them all as if made at once", () => {
    let reads = 0;
    const { props, halo } = cityOf((x, z, foot) => (reads++, hills(x, z, foot)));
    const readBy = (change: () => void): number => {
      reads = 0;
      change();
      props.flush();
      return reads;
    };
    const one = readBy(() => props.spawn(1, lamps(5000), { x: 0, y: 0, z: 0 }));
    expect(one).toBeGreaterThan(0);
    // In a block of their own, in the block of the first, and gone from it.
    expect(readBy(() => props.spawn(2, lamps(5600), { x: 0, y: 0, z: 0 }))).toBe(one);
    expect(readBy(() => props.spawn(3, lamps(5030), { x: 0, y: 0, z: 0 }))).toBe(one);
    expect(readBy(() => props.despawn(1))).toBe(0);
    const fresh = cityOf(hills);
    for (const [id, x] of [[2, 5600], [3, 5030]] as const) fresh.props.spawn(id, lamps(x), { x: 0, y: 0, z: 0 });
    fresh.props.flush();
    expect(halo()).toEqual(fresh.halo());
  });
});

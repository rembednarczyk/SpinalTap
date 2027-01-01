// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GeometrySink, parseCityKit } from "../src/renderer/city-kit-data";
import { kitUvs, mergeCityProps, parseCityProps } from "../src/renderer/city-props";
import { closeUpTemplate, vehicleTemplates } from "../src/renderer/vehicle-models";
import { VEHICLE_VARIANTS } from "../src/renderer/vehicle-variants";
import { DOOR_OUT, doorPart, poseDoor } from "../src/renderer/vehicle-door";
import { DOOR_THICK, solidDoor } from "../src/renderer/vehicle-door-shell";

/*
 * The driver's door opening upward (scissor doors, user's request of 21.11): the bake keeps it a range
 * of vertices; the engine swings its rear up about a hinge at the top of its front edge.
 */
const vertex = (p: Float32Array, v: number) => ({ x: p[v * 3]!, y: p[v * 3 + 1]!, z: p[v * 3 + 2]! });

/** A body point, then a door panel on the left (x -0.9) from z -0.4 to 0.5, sill 0.2 to roof 1.0. */
const template = () => {
  const positions = Float32Array.from([0, 1, 0, -0.9, 0.2, 0.5, -0.9, 1, 0.5, -0.9, 1, -0.4, -0.9, 0.2, -0.4]);
  const normals = Float32Array.from([0, 1, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0]);
  return { positions, normals, door: doorPart(positions, [1, 4]) };
};

describe("a close-up's driver's door (scissor door, 21.11)", () => {
  it("hinges at the top of its front edge, on its own side", () => {
    const t = template();
    expect(t.door.side).toBe(-1);
    expect(t.door.hinge.z).toBeCloseTo(0.47, 6);
    expect(t.door.hinge.y).toBeCloseTo(0.2 + 0.7 * 0.8, 6);
  });

  it("swings its rear up and a little out, keeps the hinge, leaves the body, and is drawn as it is shut", () => {
    const t = template();
    const out = { positions: new Float32Array(0), normals: new Float32Array(0) };
    expect(poseDoor(t, t.door, 0, out)).toBe(t);
    expect(poseDoor(t, t.door, undefined, out)).toBe(t);
    const open = poseDoor(t, t.door, 1, out).positions;
    // The rear's bottom corner (vertex 4) rises well over the roof's height and comes forward.
    expect(vertex(open, 4).y).toBeGreaterThan(1.2);
    expect(vertex(open, 4).z).toBeGreaterThan(-0.4);
    // The front's top stays near the hinge; out by DOOR_OUT on its side.
    expect(vertex(open, 2).x).toBeCloseTo(-0.9 - DOOR_OUT, 6);
    expect(vertex(open, 0)).toEqual({ x: 0, y: 1, z: 0 });
    // Half open lies between.
    const half = poseDoor(t, t.door, 0.5, { positions: new Float32Array(0), normals: new Float32Array(0) }).positions;
    expect(vertex(half, 4).y).toBeGreaterThan(0.2);
    expect(vertex(half, 4).y).toBeLessThan(vertex(open, 4).y);
  });

  it("has the sports car's close-up in the file with its door on the driver's side between the wheels", () => {
    const file = (name: string): ArrayBuffer => {
      const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
      return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
    };
    const kit = parseCityKit(file("city-kit.glb"));
    const props = mergeCityProps(parseCityProps(file("city-props.glb")), mergeCityProps(parseCityProps(file("vehicle-props.glb")), parseCityProps(file("vehicles/veh-koziol-hi.glb"))));
    const high = vehicleTemplates(kit, "hatchback", 0, { props: { data: props, uvs: kitUvs(props, kit) }, variant: { key: "veh-koziol", weight: 1 } })?.high;
    const door = high?.door;
    expect(door).toBeDefined();
    // The driver's side is the front left wheel's (the simulation's wheel 0).
    const frontLeft = high!.wheels!.find((w) => w.index === 0)!;
    expect(Math.sign(frontLeft.axle.x)).toBe(door!.side);
    expect(door!.count).toBeGreaterThan(100);
    // Its hinge behind the front axle, over the sill.
    expect(door!.hinge.z).toBeLessThan(frontLeft.axle.z);
    expect(door!.hinge.y).toBeGreaterThan(0.5);
    // Last in the mesh, after the wheels.
    expect(door!.first).toBeGreaterThan(Math.max(...high!.wheels!.map((w) => w.first)));
  });
});

/** The open edges (one triangle's only, by place) of the triangles of vertex range [first, first + count): a solid door has none. */
const openEdges = (t: { positions: Float32Array; indices: Uint32Array | readonly number[] }, first: number, count: number): number => {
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

/**
 * A close-up's door made solid by the engine: Tessen's patrol car's other door (ADR-0116 stage 5b2), the model's last
 * range, unlined. The sports car's door was the sample until its close-up got its built cabin and its door its card
 * (ADR-0131 stage 1, `door.lined`: the engine leaves it as it is).
 */
const closeUp = () => {
  const file = (name: string): ArrayBuffer => {
    const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
  };
  const kit = parseCityKit(file("city-kit.glb"));
  const hi = parseCityProps(file("vehicles/veh-tessen-hi.glb"));
  const t = closeUpTemplate(kit, hi, "veh-tessen-hi", "tessen-hover", 0, VEHICLE_VARIANTS["tessen-hover"][0]!.livery)!;
  return { ...t, door: t.doorRight! };
};

describe("the door solid from inside (3.12: open, it showed only a thin line)", () => {
  it("adds an inside moved in by the thickness, turned, and a rim that closes it", () => {
    const sink = new GeometrySink();
    // A body triangle, then the door panel on the left: two triangles facing out (-x).
    sink.positions.push(0, 1, 0, 0, 1, 1, 1, 1, 0, -0.9, 0.2, 0.5, -0.9, 1, 0.5, -0.9, 1, -0.4, -0.9, 0.2, -0.4);
    sink.normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0);
    sink.uvs.push(...new Array(14).fill(0));
    sink.colors.push(...new Array(28).fill(1));
    sink.indices.push(0, 1, 2, 3, 4, 5, 3, 5, 6);
    expect(openEdges({ positions: Float32Array.from(sink.positions), indices: sink.indices }, 3, 4)).toBe(4);
    const [first, count] = solidDoor(sink, [3, 4]);
    expect(first).toBe(3);
    expect(count).toBe(sink.vertexCount - 3);
    const positions = Float32Array.from(sink.positions);
    expect(openEdges({ positions, indices: sink.indices }, first, count)).toBe(0);
    // The inside's copy of the first door vertex: in by the thickness, its normal into the car.
    expect(vertex(positions, 7)).toEqual({ x: expect.closeTo(-0.9 + DOOR_THICK, 6), y: expect.closeTo(0.2, 6), z: expect.closeTo(0.5, 6) });
    expect(sink.normals[7 * 3]).toBe(1);
    // The body is left alone.
    expect(sink.indices.slice(0, 3)).toEqual([0, 1, 2]);
  });

  it("leaves a range that is not the sink's last as it is", () => {
    const sink = new GeometrySink();
    sink.positions.push(0, 0, 0, 1, 0, 0, 0, 1, 0, 5, 5, 5);
    sink.normals.push(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1);
    sink.indices.push(0, 1, 2);
    expect(solidDoor(sink, [0, 3])).toEqual([0, 3]);
    expect(sink.vertexCount).toBe(4);
  });

  it("closes an unlined close-up door (Tessen's other door): no open edge, so it has an inside when it is up", () => {
    const high = closeUp();
    const door = high.door!;
    expect(door.first + door.count).toBe(high.vertexCount);
    expect(openEdges(high, door.first, door.count)).toBe(0);
  });

  it("keeps the solid door within the skin's door when shut: no higher, longer or lower, and each face turned the way of its normal (3.12)", () => {
    const high = closeUp();
    const door = high.door!;
    const P = high.positions;
    // The bake's skin is the range's start, then its inside: a copy with the normals turned.
    const N = high.normals;
    const turned = (v: number, w: number): boolean => [0, 1, 2].every((i) => Math.abs(N[w * 3 + i]! + N[v * 3 + i]!) < 1e-5);
    const n = Array.from({ length: door.count / 2 }, (_, k) => k + 1).find((k) => Array.from({ length: k }, (_, v) => v).every((v) => turned(door.first + v, door.first + k + v)))!;
    expect(n).toBeGreaterThan(100);
    const end = door.first + n;
    const span = (from: number, to: number, i: number): [number, number] => {
      let [lo, hi] = [Infinity, -Infinity];
      for (let v = from; v < to; v++) [lo, hi] = [Math.min(lo, P[v * 3 + i]!), Math.max(hi, P[v * 3 + i]!)];
      return [lo, hi];
    };
    for (const i of [1, 2]) {
      const [lo, hi] = span(door.first, end, i);
      const [aLo, aHi] = span(end, door.first + door.count, i);
      expect(aLo, `axis ${i}`).toBeGreaterThanOrEqual(lo - 1e-6);
      expect(aHi, `axis ${i}`).toBeLessThanOrEqual(hi + 1e-6);
    }
    // The hinge where the skin's door alone would have it.
    // The inside is the skin moved straight in across the car by the thickness.
    const into = -door.side * DOOR_THICK;
    for (let v = door.first; v < end; v++) expect(P[(v + n) * 3]! - P[v * 3]!).toBeCloseTo(into, 5);
    const skin = doorPart(P, [door.first, n]);
    expect(door.hinge.y).toBeCloseTo(skin.hinge.y, 6);
    expect(door.hinge.z).toBeCloseTo(skin.hinge.z, 6);
    // Faces wound the way the body's are to their normals (verifier, 3.12: Babylon culls the others):
    // the body's geometric normals (b - a) × (c - a) point against its vertices' (clockwise fronts).
    const wound = (from: number, to: number): { along: number; against: number } => {
      const out = { along: 0, against: 0 };
      const p = (v: number) => [high.positions[v * 3]!, high.positions[v * 3 + 1]!, high.positions[v * 3 + 2]!];
      for (let i = 0; i < high.indices.length; i += 3) {
        const [a, b, c] = [high.indices[i]!, high.indices[i + 1]!, high.indices[i + 2]!];
        if (a < from || a >= to) continue;
        const [pa, pb, pc] = [p(a), p(b), p(c)];
        const [u, w] = [pb.map((x, k) => x - pa[k]!), pc.map((x, k) => x - pa[k]!)];
        const g = [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!];
        const nn = [0, 1, 2].map((k) => high.normals[a * 3 + k]! + high.normals[b * 3 + k]! + high.normals[c * 3 + k]!);
        const d = g[0]! * nn[0]! + g[1]! * nn[1]! + g[2]! * nn[2]!;
        if (Math.abs(d) < 1e-9) continue;
        if (d > 0) out.along++;
        else out.against++;
      }
      return out;
    };
    const body = wound(0, door.first);
    expect(body.against).toBeGreaterThan(100 * body.along);
    const [skinFaces, inside, rim] = [wound(door.first, end), wound(end, end + n), wound(end + n, door.first + door.count)];
    expect(inside.along).toBeLessThanOrEqual(skinFaces.along);
    expect(rim.against).toBeGreaterThan(300);
    expect(rim.along).toBe(0);
  });
});

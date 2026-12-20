import { describe, expect, it } from "vitest";
import { type FacadeFrame, type MapBuilding, trimBands } from "../src/renderer/mapcity/facade-frame";
import { band } from "../src/renderer/mapcity/facade-parts";
import { type P2, cleanRing, offsetRing } from "../src/renderer/mapcity/polygon";
import { PLATE_CLEAR, REACH, type WallPlate, bandGaps, neonPlatesNear, neonWallPlate } from "../src/renderer/mapcity/wall-plates";
import { MeshSink } from "../src/renderer/mesh-sink";

/**
 * The trim bands break round the game's neons (G-1668): a plate hung nearer its wall than a band
 * sticks out leaves a stretch of the band undrawn round it, `PLATE_CLEAR` past its ends, and only
 * a plate level with the band and between its face and the wall does.
 */

// A house whose street wall runs along z = 0 from x 0 to 10, facing -z; a string course 0.12 m deep from 3.2 to 3.42 m.
const RING: P2[] = cleanRing([
  { x: 0, z: 0 },
  { x: 10, z: 0 },
  { x: 10, z: 10 },
  { x: 0, z: 10 },
]);
const OUT = 0.12;
const OUTER = offsetRing(RING, OUT)!;
const BOTTOM = 3.2;
const TOP = 3.42;
const street = OUTER.findIndex((p, i) => p.z < 0 && OUTER[(i + 1) % OUTER.length]!.z < 0);
/** A plate along the street wall `off` it, from x0 to x1, between bottom and top. */
const plate = (x0: number, x1: number, off: number, bottom = 2.45, top = 3.35): WallPlate => ({ a: { x: x0, z: -off }, b: { x: x1, z: -off }, bottom, top });
const gaps = (p: WallPlate) => bandGaps(RING, OUTER, OUT, BOTTOM, TOP, [p]);
/** Metres along the street edge of the band from its outer corner at x = -OUT. */
const along = (x: number) => x - OUTER[street]!.x;

describe("the trim bands round the game's neons (G-1668)", () => {
  it("reads a neon's plate where `buildNeon` draws it: through its centre, across the way it faces", () => {
    const klinika = neonWallPlate({ kind: "neon", size: { x: 3.4, y: 0.9, z: 0.15 }, color: "#39ffd0", label: "KLINIKA", facing: "z-" }, { x: 319.4, y: 2.9, z: -72.56 });
    expect([klinika.a.x, klinika.b.x, klinika.a.z, klinika.bottom, klinika.top].map((v) => +v.toFixed(3))).toEqual([317.7, 321.1, -72.56, 2.45, 3.35]);
    const blade = neonWallPlate({ kind: "neon", size: { x: 0.15, y: 2, z: 0.55 }, color: "#ff2e88" }, { x: 5, y: 4, z: 1 });
    expect([blade.a.x, blade.b.x, blade.a.z, blade.b.z]).toEqual([5, 5, 0.725, 1.275]);
  });

  it("reads the neons by an outline: one in the cornice 0.41 m off its wall, none REACH off its bounds", () => {
    const neonAt = (z: number) => ({ center: { x: 5, y: 11, z }, view: { kind: "neon" as const, size: { x: 2, y: 0.5, z: 0.1 }, color: "#fff", facing: "z-" as const } });
    const lamp = { center: { x: 5, y: 3, z: -0.1 }, view: { kind: "lamp" as const, color: "#fff" } };
    expect(neonPlatesNear(RING, [neonAt(-0.41), lamp]).map((p) => p.a.z)).toEqual([-0.41]);
    expect(neonPlatesNear(RING, [neonAt(-REACH + 0.01), neonAt(-REACH - 0.01), neonAt(10 + REACH - 0.01), neonAt(10 + REACH + 0.01)]).map((p) => +p.a.z.toFixed(2))).toEqual([-REACH + 0.01, 10 + REACH - 0.01].map((z) => +z.toFixed(2)));
  });

  it("leaves out the stretch behind a plate 6 cm off the wall, PLATE_CLEAR past both its ends (KLINIKA under the string course)", () => {
    const [g, ...rest] = gaps(plate(2, 5.4, 0.06));
    expect(rest).toEqual([]);
    expect(g!.edge).toBe(street);
    expect(g!.from).toBeCloseTo(along(2) - PLATE_CLEAR, 9);
    expect(g!.to).toBeCloseTo(along(5.4) + PLATE_CLEAR, 9);
  });

  it("leaves out a stretch only for a plate between the band's face and the wall", () => {
    expect(gaps(plate(2, 5.4, OUT - 0.005))).toHaveLength(1);
    expect(gaps(plate(2, 5.4, OUT + 0.005))).toEqual([]);
    expect(gaps(plate(2, 5.4, 0.005))).toHaveLength(1);
    expect(gaps(plate(2, 5.4, -0.005))).toEqual([]);
  });

  it("leaves out a stretch only for a plate level with the band", () => {
    expect(gaps(plate(2, 5.4, 0.06, 1, BOTTOM + 0.005))).toHaveLength(1);
    expect(gaps(plate(2, 5.4, 0.06, 1, BOTTOM - 0.005))).toEqual([]);
    expect(gaps(plate(2, 5.4, 0.06, TOP - 0.005, 5))).toHaveLength(1);
    expect(gaps(plate(2, 5.4, 0.06, TOP + 0.005, 5))).toEqual([]);
  });

  it("leaves out only the stretch of a slanting plate inside the band (KARAOKE on a skew wall)", () => {
    // From the wall at x = 4 out to 0.24 m off it at x = 6: in the band up to x = 5.
    const [g] = gaps({ a: { x: 4, z: 0 }, b: { x: 6, z: -0.24 }, bottom: 3, top: 4 });
    expect(g!.from).toBeCloseTo(along(4) - PLATE_CLEAR, 9);
    expect(g!.to).toBeCloseTo(along(5) + PLATE_CLEAR, 9);
  });

  it("merges the stretches of overlapping plates and keeps them within the edge", () => {
    const g = bandGaps(RING, OUTER, OUT, BOTTOM, TOP, [plate(2, 3, 0.06), plate(3.02, 4, 0.06), plate(-1, 0.5, 0.06)]).filter((x) => x.edge === street);
    expect(g.map((x) => [x.edge, +x.from.toFixed(3), +x.to.toFixed(3)])).toEqual([
      [street, 0, +(along(0.5) + PLATE_CLEAR).toFixed(3)],
      [street, +(along(2) - PLATE_CLEAR).toFixed(3), +(along(4) + PLATE_CLEAR).toFixed(3)],
    ]);
  });

  /** The points of a sink's triangles, every 2 cm along their two sides. */
  const points = (sink: MeshSink): [number, number, number][] => {
    const out: [number, number, number][] = [];
    const v = (i: number) => [sink.positions[i * 3]!, sink.positions[i * 3 + 1]!, sink.positions[i * 3 + 2]!] as const;
    for (let t = 0; t + 2 < sink.indices.length; t += 3) {
      const [a, b, c] = [v(sink.indices[t]!), v(sink.indices[t + 1]!), v(sink.indices[t + 2]!)];
      const n = Math.max(1, Math.ceil(Math.max(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2])) / 0.02));
      for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) out.push([0, 1, 2].map((k) => a[k]! + ((b[k]! - a[k]!) * i) / n + ((c[k]! - a[k]!) * j) / n) as [number, number, number]);
    }
    return out;
  };
  const drawn = (gapsOf: readonly ReturnType<typeof gaps>[number][]) => {
    const sink = new MeshSink();
    band(sink, RING, OUT, BOTTOM, TOP, [1, 1, 1, 1], [0, 0], 0, gapsOf);
    return sink;
  };

  it("draws nothing of the band over a plate where it breaks, and closes each piece's end", () => {
    const p = plate(2, 5.4, 0.06);
    const sink = drawn(gaps(p));
    const over = (q: readonly number[]) => q[0]! > 2 - PLATE_CLEAR + 0.005 && q[0]! < 5.4 + PLATE_CLEAR - 0.005 && q[2]! < 0;
    expect(points(sink).filter(over)).toEqual([]);
    expect(points(drawn([])).filter(over).length).toBeGreaterThan(0);
    // The ends across the street edge face along it, out of the pieces, from the wall to the band's face.
    const ends: number[] = [];
    for (let v = 0; v < sink.vertexCount; v++) if (Math.abs(sink.normals[v * 3]!) > 0.99 && sink.positions[v * 3 + 2]! < 0.001 && sink.positions[v * 3]! > 1 && sink.positions[v * 3]! < 9) ends.push(+sink.positions[v * 3]!.toFixed(3), +sink.positions[v * 3 + 2]!.toFixed(3));
    expect(new Set(ends.filter((_, i) => i % 2 === 0))).toEqual(new Set([+(2 - PLATE_CLEAR).toFixed(3), +(5.4 + PLATE_CLEAR).toFixed(3)]));
    expect(Math.min(...ends.filter((_, i) => i % 2 === 1))).toBeCloseTo(-OUT, 3);
  });

  it("draws an unbroken band as before: a face, a top and an underside per edge, no ends", () => {
    expect(drawn([]).vertexCount).toBe(RING.length * 12);
    expect(drawn(gaps(plate(2, 5.4, 0.06))).vertexCount).toBe(RING.length * 12 + 12 + 8);
  });

  it("gives a frame's trim bands the gaps round its building's plates, and none without them", () => {
    const b = { ring: RING, base: 0, plates: [plate(2, 5.4, 0.06)] } as unknown as MapBuilding;
    const f = { b, style: { stringCourse: true, cornice: false, window: 0 }, ground: BOTTOM, eave: 12, top: 12 } as unknown as FacadeFrame;
    const [course] = trimBands(f);
    expect([course!.out, course!.bottom]).toEqual([OUT, BOTTOM]);
    expect(course!.gaps?.map((g) => g.edge)).toEqual([street]);
    expect(trimBands({ ...f, b: { ...b, plates: undefined } } as unknown as FacadeFrame)[0]!.gaps).toBeUndefined();
  });
});

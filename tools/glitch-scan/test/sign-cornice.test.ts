import { describe, expect, it } from "vitest";
import type { TrimBand } from "../../../packages/engine/src/renderer/mapcity/facade-frame";
import type { StaticProp } from "../../../packages/sim/src/content/builders";
import { againstWall } from "../../../packages/sim/src/content/lublin/places";
import { GAME_PROPS } from "../../../packages/sim/src/content/street-props";
import { planNearBuilding } from "../../../packages/engine/src/renderer/mapcity/facade-plan";
import { type P2, cleanRing, pointInRing } from "../../../packages/engine/src/renderer/mapcity/polygon";
import { MeshSink } from "../../../packages/engine/src/renderer/mesh-sink";
import { TOUCH, type TrimShell, cityTrim, neonPlate, platesInTrim } from "./sign-cornice";

const box = (x0: number, z0: number, x1: number, z1: number): P2[] => cleanRing([{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }]);
/** A main cornice under an eave at `eave`, as `trimBands` has it. */
const cornice = (eave: number): TrimBand[] => [
  { out: 0.18, bottom: eave - 0.55, top: eave - 0.3 },
  { out: 0.42, bottom: eave - 0.3, top: eave },
];
const neon = (x: number, y: number, z: number, width: number, height: number, facing: "z-" | "z+" | "x-" | "x+" = "z-"): StaticProp => ({
  center: { x, y, z },
  view: { kind: "neon", size: facing[0] === "z" ? { x: width, y: height, z: 0.15 } : { x: 0.15, y: height, z: width }, color: "#ffb000", label: "SAKE", facing },
  solid: false,
});
const found = (p: StaticProp, shells: readonly TrimShell[]) => platesInTrim([neonPlate(p)!], shells);

describe("a sign's plate in a trim band (sign-in-cornice, G-191)", () => {
  // The house the sign hangs on (its street wall at z = 0, facing -z) and its neighbour, standing
  // 0.3 m out in front of that wall, lower, its cornice under an eave at 4.55 m.
  const house: TrimShell = { building: "house", ring: box(0, 0, 10, 10), bands: cornice(12) };
  const neighbour: TrimShell = { building: "neighbour", ring: box(10, -0.3, 20, 10), bands: cornice(4.55) };
  const shells = [house, neighbour];

  it("finds a plate 0.16 m off the wall whose end reaches into the neighbour's cornice (SAKE before round 2 of G-160)", () => {
    const hits = found(neon(9.55, 4, -0.16, 0.55, 2.8), shells);
    expect(hits.map((h) => h.building)).toEqual(["neighbour"]);
    expect(hits[0]!.low).toBeGreaterThan(4.0);
    expect(hits[0]!.high).toBeLessThan(4.55);
  });

  it("finds a plate under its own house's cornice reaching into it", () => {
    expect(found(neon(5, 11, -0.16, 2, 1.2), shells).map((h) => h.building)).toEqual(["house"]);
  });

  it("finds none clear of the band: along the wall, under it, past its face, or only touching it", () => {
    expect(found(neon(9, 4, -0.16, 0.55, 2.8), shells)).toEqual([]);
    expect(found(neon(9.55, 2.5, -0.16, 0.55, 2.8), shells)).toEqual([]);
    expect(found(neon(5, 11.5, -0.5, 2, 1.2), shells)).toEqual([]);
  });

  describe("by a string course 0.12 m deep over a ground floor of 3.2 m", () => {
    const course: TrimShell = { building: "house", ring: box(0, 0, 10, 10), bands: [{ out: 0.12, bottom: 3.2, top: 3.42 }] };
    /** A plate 0.9 m tall `off` the wall, its top at `top`. */
    const plate = (off: number, top: number) => neon(5, top - 0.45, -off, 3.4, 0.9);

    it("finds a plate 6 cm off the wall across it (KLINIKA on the clinic's front)", () => {
      expect(found(plate(0.06, 3.35), [course]).map((h) => [h.building, h.low > 3.2, h.high < 3.42])).toEqual([["house", true, true]]);
    });

    it("finds a plate whose top edge is 5 cm into it, and none with 2 cm", () => {
      expect(found(plate(0.06, 3.25), [course])).toHaveLength(1);
      expect(found(plate(0.06, 3.22), [course])).toEqual([]);
    });

    it("finds none 0.5 cm behind its face", () => {
      expect(found(plate(0.115, 3.35), [course])).toEqual([]);
    });

    describe("broken round a plate (TrimBand.gaps, G-1668)", () => {
      // The street wall's edge on the band's face runs from x = -0.12, so x 3..5 is u 3.12..5.12 along it.
      const broken: TrimShell = { ...course, bands: [{ ...course.bands[0]!, gaps: [{ edge: 0, from: 3.12, to: 5.12 }] }] };
      /** A plate 1 mm wide across the band, 6 cm off the wall, at x. */
      const strip = (x: number) => platesInTrim([{ what: "strip", a: [x, 3.1, -0.06], b: [x + 0.001, 3.1, -0.06], d: [x, 3.5, -0.06] }], [broken]);

      it("finds none in the gap, up to 2 cm short of its ends", () => {
        expect([3.02, 4, 4.98].flatMap(strip)).toEqual([]);
      });

      it("finds a plate 2 cm and 5 cm past either end of the gap", () => {
        expect([2.95, 2.98, 5.02, 5.05].map((x) => strip(x).map((h) => h.building))).toEqual([["house"], ["house"], ["house"], ["house"]]);
      });
    });
  });

  it("leaves a plate's stretch in a building's outline to the checks by the walls", () => {
    // Through the neighbour's front: in its outline, not in the air in front of its cornice.
    expect(found(neon(12, 4.3, 0.2, 2, 0.4), shells)).toEqual([]);
  });

  it("reads a neon's plate where the renderer draws it, across the way it faces", () => {
    const along = neonPlate(neon(5, 3, -0.16, 2, 1))!;
    expect([along.a[0], along.b[0], along.a[2], along.b[2]]).toEqual([4, 6, -0.16, -0.16]);
    const across = neonPlate(neon(-0.16, 3, 5, 2, 1, "x-"))!;
    expect([across.a[2], across.b[2], across.a[0], across.b[0]]).toEqual([4, 6, -0.16, -0.16]);
    expect([across.a[1], across.d[1]]).toEqual([2.5, 3.5]);
  });

  describe("on the city", () => {
    /** SAKE as `facadeNeon` hangs it (district-kanal.ts): 0.16 m off the nearest wall, square to an axis. */
    const sake = (x: number, z: number, up: number): StaticProp => {
      const w = againstWall(x, z, 0.16);
      const alongX = Math.abs(Math.sin(w.yaw)) < Math.SQRT1_2;
      const facing = alongX ? (Math.cos(w.yaw) > 0 ? "z+" : "z-") : Math.sin(w.yaw) > 0 ? "x+" : "x-";
      return neon(w.at.x, w.at.y + up, w.at.z, 0.55, 2.8, facing);
    };

    it("finds SAKE where it hung before G-160 (545, -74) cut by the next house's string course", () => {
      const hits = found(sake(545, -74, 2.8), cityTrim().shells);
      expect(hits).toHaveLength(1);
      expect(hits[0]!.high - hits[0]!.low).toBeLessThan(0.25);
    });

    it("finds none on Neon Koi's front, straightened onto the room as the game draws it", () => {
      const koi = GAME_PROPS.filter((p) => p.view.kind === "neon" && p.view.label === "NEON KOI");
      expect(koi).toHaveLength(1);
      expect(platesInTrim(koi.map((p) => neonPlate(p)!), cityTrim().shells)).toEqual([]);
      const front = cityTrim().shells.find((s) => s.building === "w66330644")!;
      expect(front.ring.filter((p) => Math.abs(p.z + 94) < 0.6).map((p) => p.z)).toEqual([-94, -94]);
    });

    describe("KLINIKA and KARAOKE, the string course breaking round them (G-1668)", () => {
      const game = (label: string) => GAME_PROPS.filter((p) => p.view.kind === "neon" && p.view.label === label);
      const cases = [
        { label: "KLINIKA", building: "w67499277" },
        { label: "KARAOKE", building: "w66309787" },
      ];

      it.each(cases)("finds none on $label's plate", ({ label }) => {
        const neons = game(label);
        expect(neons).toHaveLength(1);
        expect(platesInTrim(neons.map((p) => neonPlate(p)!), cityTrim().shells)).toEqual([]);
      });

      /** The points where the sink's triangles cross the plate's plane, every centimetre, inside its rectangle and out of `ring`. */
      const crossings = (sink: MeshSink, plate: ReturnType<typeof neonPlate> & object, ring: readonly P2[]): number[][] => {
        // Both plates face south (-z), so their plane is z = const and runs along x.
        const v = (i: number) => [sink.positions[i * 3]!, sink.positions[i * 3 + 1]!, sink.positions[i * 3 + 2]!];
        const out: number[][] = [];
        for (let t = 0; t + 2 < sink.indices.length; t += 3) {
          const tri = [0, 1, 2].map((k) => v(sink.indices[t + k]!));
          const side = tri.map((q) => q[2]! - plate.a[2]);
          const ends: number[][] = [];
          for (let k = 0; k < 3; k++) {
            const [p, q] = [tri[k]!, tri[(k + 1) % 3]!];
            const [sp, sq] = [side[k]!, side[(k + 1) % 3]!];
            if ((sp < 0 && sq > 0) || (sp > 0 && sq < 0)) ends.push(p.map((c, j) => c + ((q[j]! - c) * sp) / (sp - sq)));
          }
          if (ends.length < 2) continue;
          const [e0, e1] = [ends[0]!, ends[1]!];
          const n = Math.max(1, Math.ceil(Math.hypot(e1[0]! - e0[0]!, e1[1]! - e0[1]!) / 0.01));
          for (let k = 0; k <= n; k++) {
            const [x, y, z] = e0.map((c, j) => c + ((e1[j]! - c) * k) / n) as [number, number, number];
            if (x > plate.a[0] + 0.02 && x < plate.b[0] - 0.02 && y > plate.a[1] + TOUCH.y && y < plate.d[1] - TOUCH.y && !pointInRing({ x, z }, ring)) out.push([x, y, z]);
          }
        }
        return out;
      };

      it.each(cases)("draws nothing of $building across $label's plate", ({ label, building }) => {
        const c = cityTrim();
        const i = c.shells.findIndex((s) => s.building === building);
        const sink = new MeshSink();
        planNearBuilding(sink, c.frames[i]!);
        const neon = game(label)[0]!;
        expect(neon.view.kind === "neon" && neon.view.facing).toBe("z-");
        expect(crossings(sink, neonPlate(neon)!, c.shells[i]!.ring)).toEqual([]);
      });
    });
  });
});

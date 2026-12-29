import type { FigureFacts } from "@seki/engine";
import { describe, expect, it } from "vitest";
import { breaches } from "../src/measure/breach.ts";
import { facing } from "../src/measure/facing.ts";
import { feetOver } from "../src/measure/feet.ts";
import { bodySize, tape } from "../src/measure/girths.ts";
import { LIMITS, figureReport } from "../src/measure/report.ts";
import { Surface } from "../src/measure/surface.ts";
import { box, insideOut, joined, shapeOf, shifted, tube } from "./shapes.ts";

const FACTS: FigureFacts = { headHeight: 1.5, hipHeight: 0.9, masculine: false, springs: false, face: [], meshes: 2, triangles: 24 };

describe("the nearest point of a surface", () => {
  const cube = new Surface(box("k", [0, 0, 0], [1, 1, 1], 3));

  it("tells outside from inside at faces, edges and corners", () => {
    expect(cube.nearest(0.5, 0.5, 1.25)).toEqual({ distance: 0.25, outside: true, rim: false });
    expect(cube.nearest(0.5, 0.5, 0.9)!.outside).toBe(false);
    expect(cube.nearest(0.5, 0.5, 0.9)!.distance).toBeCloseTo(0.1, 9);
    for (const p of [
      [1.1, 1.1, 0.5],
      [1.1, 1.1, 1.1],
      [-0.1, 1.2, -0.3],
    ] as [number, number, number][])
      expect(cube.nearest(...p)).toMatchObject({ outside: true, rim: false });
    for (const p of [
      [0.99, 0.99, 0.5],
      [0.99, 0.99, 0.99],
      [0.01, 0.99, 0.01],
    ] as [number, number, number][])
      expect(cube.nearest(...p)).toMatchObject({ outside: false, rim: false });
  });

  it("agrees with a search of every triangle", () => {
    const sleeve = new Surface(tube("r", 0, [0, 1, 0], 0.5, 0.07));
    for (let i = 0; i < 60; i++) {
      const p = [Math.sin(i) * 0.4 + 0.25, 1 + Math.sin(i * 2.3) * 0.2, Math.cos(i * 1.7) * 0.2] as const;
      const got = sleeve.nearest(...p)!;
      const r = Math.hypot(p[1] - 1, p[2]);
      const along = Math.max(0, -p[0], p[0] - 0.5);
      // A round tube of 48 sides: within the sagitta of one side of the true distance.
      expect(got.distance).toBeCloseTo(Math.hypot(along, r - 0.07), 3);
      if (along === 0 && Math.abs(r - 0.07) > 0.001) expect(got.outside).toBe(r > 0.07);
    }
  });

  it("is the same whatever triangle the search starts from, and in a tree taken over from another pose (G-2248)", () => {
    const [bound, bent] = [tube("r", 0, [0, 1, 0], 0.5, 0.07), tube("r", 0, [0.03, 1.02, -0.05], 0.4, 0.06)];
    const [fresh, posed] = [new Surface(bent), new Surface(bent, new Surface(bound))];
    let kinds = 0;
    for (let i = 0; i < 80; i++) {
      const p = [Math.sin(i) * 0.4 + 0.25, 1 + Math.sin(i * 2.3) * 0.2, Math.cos(i * 1.7) * 0.2] as const;
      const [far, own] = [fresh.nearest(...p)!, fresh.triangle];
      for (const start of [own, 0, (own * 7 + i) % fresh.count, fresh.count - 1]) expect([fresh.nearest(...p, start), fresh.triangle]).toEqual([far, own]);
      const taken = posed.nearest(...p)!;
      expect([taken.outside, taken.rim]).toEqual([far.outside, far.rim]);
      expect(taken.distance).toBeCloseTo(far.distance, 12);
      kinds |= far.outside ? 1 : 2;
      expect(posed.cast(p, [0, -1, 0])?.t ?? -1).toBeCloseTo(fresh.cast(p, [0, -1, 0])?.t ?? -1, 12);
    }
    expect(kinds).toBe(3);
  });

  it("has a side at a corner by its triangles' angles there, not by their number (G-2248)", () => {
    // A thin spike: twenty narrow triangles on its left, one on its right, one at each end.
    const left = Array.from({ length: 21 }, (_, i) => [-0.02, 0, -0.1 + i / 100]);
    const loop = [...left, [0.02, 0, 0.1], [0.02, 0, -0.1]];
    const spike = new Surface({ positions: Float32Array.from([[0, 1, 0], ...loop].flat()), indices: Uint32Array.from(loop.flatMap((_, i) => [0, i + 1, ((i + 1) % loop.length) + 1])) });
    for (const x of [0.05, -0.05]) expect(spike.nearest(x, 1.002, 0)).toMatchObject({ outside: true, rim: false });
  });

  it("a corner is on the rim where one of its edges is of one triangle, one without an area not counted (G-2248)", () => {
    // A tent of four triangles round its top, and a flat sliver along the first one's edge.
    const positions = Float32Array.from([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1, 0, 0.5, 0, 0, 0, -1]);
    const tent = new Surface({ positions, indices: Uint32Array.from([1, 0, 4, 1, 4, 2, 2, 4, 3, 3, 4, 0, 0, 1, 5]) });
    expect(tent.nearest(0, 0.7, 0)).toMatchObject({ outside: true, rim: false });
    expect(tent.nearest(-1.1, -0.1, -1.1)!.rim).toBe(true);
    expect(tent.nearest(0.3, -0.1, -1.2)!.rim).toBe(true);
    // From under the top turned down, the nearest is the top itself, and it is behind.
    const pit = new Surface({ positions: positions.map((x, i) => (i % 3 === 1 ? -x : x)), indices: Uint32Array.from([0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0]) });
    expect(pit.nearest(0, -0.7, 0)).toMatchObject({ outside: false, rim: false });
  });

  it("has no side past an open edge", () => {
    const sleeve = new Surface(tube("r", 0, [0, 1, 0], 0.5, 0.07));
    expect(sleeve.nearest(-0.05, 1.07, 0)!.rim).toBe(true);
    expect(sleeve.nearest(0.05, 1.09, 0)!.rim).toBe(false);
  });

  it("finds the first triangle on a ray and its side", () => {
    expect(cube.cast([0.4, 0.45, 5], [0, 0, -1])).toMatchObject({ t: 4, front: true });
    expect(cube.cast([0.4, 0.45, 0.5], [0, 0, -1])).toMatchObject({ t: 0.5, front: false });
    expect(cube.cast([1.4, 0.45, 5], [0, 0, -1])).toBeNull();
    expect(new Surface({ positions: new Float32Array(), indices: new Uint32Array() }).cast([0, 0, 1], [0, 0, -1])).toBeNull();
  });
});

describe("parts that go into each other", () => {
  const trunk = box("tułów", [-0.2, 0.9, -0.1], [0.2, 1.4, 0.1], 8);
  const arm = box("proteza", [0.205, 1, -0.04], [0.28, 1.3, 0.04], 8, 1);

  it("are found in a pose, with the depth, the bone and the place", () => {
    // A finer plate, so its own points go deepest: the trunk's nearest are 6 cm apart.
    const [found, ...rest] = breaches([trunk, arm], [trunk, shifted(arm, [-0.013, 0.011, 0.003])]);
    expect(rest).toEqual([]);
    expect([found!.part, found!.into].sort()).toEqual(["proteza", "tułów"]);
    expect(found!.mm).toBeCloseTo(8, 2);
    expect(found!.at[0]).toBeCloseTo(found!.part === "proteza" ? 0.192 : 0.2, 5);
    expect(found!.bone).toBe(found!.part === "proteza" ? 1 : 0);
    // The hand alone reaches into the trunk's face, away from its points: only its own are inside.
    const finger = box("palec", [0.205, 1.03, 0.012], [0.25, 1.05, 0.02], 1, 1);
    const [tip] = breaches([trunk, finger], [trunk, shifted(finger, [-0.013, 0, 0])]);
    expect(tip).toMatchObject({ part: "palec", into: "tułów", bone: 1 });
    expect(tip!.mm).toBeCloseTo(8, 2);
  });

  it("are not reported when they are built into each other, or only pass by", () => {
    const sunk = shifted(arm, [-0.02, 0, 0]);
    expect(breaches([trunk, sunk], [trunk, sunk])).toEqual([]);
    expect(breaches([trunk, arm], [trunk, shifted(arm, [0.02, 0, 0])])).toEqual([]);
    expect(breaches([trunk, arm], [trunk, shifted(arm, [0, 0.6, 0])])).toEqual([]);
  });

  it("leave out points past a cuff's edge", () => {
    // Both sleeves are one part, so its box goes on past the cuff.
    const [near, far] = [tube("rękawy", 0, [0, 1, 0], 0.3, 0.06), tube("rękawy", 0, [0.5, 1, 0], 0.3, 0.06)];
    const sleeve = joined(near, far);
    const hand = box("dłoń", [0.31, 0.98, -0.02], [0.4, 1.02, 0.02], 2);
    expect(breaches([sleeve, hand], [sleeve, shifted(hand, [0, 0.03, 0])])).toEqual([]);
    // From over the cuff's radius to under it, 1 cm past its edge: beside the opening, not in the sleeve.
    const over = shifted(hand, [0, 0.08, 0]);
    const past = shifted(hand, [0, 0.03, 0]);
    expect(breaches([sleeve, over], [sleeve, past])).toEqual([]);
    // The same way 6 cm further in is through the cloth.
    expect(breaches([sleeve, shifted(over, [-0.06, 0, 0])], [sleeve, shifted(past, [-0.06, 0, 0])])).not.toEqual([]);
  });
});

describe("a part turned inside out", () => {
  const trunk = box("tułów", [-0.2, 0.9, -0.1], [0.2, 1.4, 0.1], 4);
  const head = box("głowa", [-0.1, 1.45, -0.1], [0.1, 1.7, 0.1], 4);

  it("is told by rays from outside, or by its normals", () => {
    expect(facing([trunk, head])).toEqual([
      { part: "tułów", against: 0, behind: 0 },
      { part: "głowa", against: 0, behind: 0 },
    ]);
    const [whole] = facing([insideOut(trunk, true), head]);
    expect(whole).toMatchObject({ against: 0, behind: 100 });
    const [normals] = facing([{ ...trunk, normals: trunk.normals.map((x) => -x) }, head]);
    expect(normals).toMatchObject({ against: 100, behind: 0 });
    const [triangles] = facing([insideOut(trunk, false), head]);
    expect(triangles).toMatchObject({ against: 100, behind: 100 });
  });

  it("is not judged by a handful of rays", () => {
    // 38 rays meet the box at this step and 44 at the finer one, either side of the 40 that say something.
    expect(facing([insideOut(trunk, true)], 0.28)[0]!.behind).toBeNull();
    expect(facing([insideOut(trunk, true)], 0.26)[0]!.behind).toBe(100);
  });
});

describe("feet", () => {
  const foot = box("but", [-0.1, 0, -0.1], [0, 0.1, 0.1], 1, 1);
  const hem = box("płaszcz", [-0.3, -0.05, -0.3], [0.3, 1, 0.3], 1, 0);
  const bones = { chips: [0, 1, 0], lfoot: [0, 0.1, 0] } as const;

  it("are measured at the lower one, not at a hem under them", () => {
    const other = shifted(foot, [0.2, 0.12, 0]);
    expect(feetOver(shapeOf([hem, shifted(foot, [0, 0.03, 0]), other], bones))).toBeCloseTo(3, 4);
    expect(feetOver(shapeOf([hem, shifted(foot, [0, -0.015, 0]), other], bones))).toBeCloseTo(-1.5, 4);
    expect(feetOver(shapeOf([hem], bones))).toBeCloseTo(-5, 4);
  });
});

describe("a tape measure", () => {
  const round = (r: number, from = 0, to = 2 * Math.PI) => Array.from({ length: 60 }, (_, i) => from + ((to - from) * i) / 59).map((a) => [Math.cos(a) * r, Math.sin(a) * r] as const);

  it("goes round the outside without the hollows, and only the whole way", () => {
    expect(tape([...round(0.1), ...round(0.05)])).toBeCloseTo(62.8, 0);
    expect(tape(round(0.1, 0, Math.PI))).toBeNull();
    expect(tape([[0, 0]])).toBeNull();
    // A cut open over 70 degrees is not a girth; a full one of an arm's few points is.
    expect(tape(round(0.1, 0, (290 / 180) * Math.PI))).toBeNull();
    expect(tape(Array.from({ length: 24 }, (_, i) => (i * Math.PI) / 12).map((a) => [Math.cos(a) * 0.1, Math.sin(a) * 0.1] as const))).toBeCloseTo(62.7, 0);
  });
});

describe("sizes of a body", () => {
  const NAMES = {
    chips: [0, 1, 0],
    cchest: [0, 1.2, 0],
    cneck: [0, 1.45, 0],
    chead: [0, 1.55, 0],
    lupperarm: [-0.15, 1.4, 0],
    llowerarm: [-0.4, 1.4, 0],
    lupperleg: [-0.07, 0.95, 0],
    llowerleg: [-0.07, 0.5, 0],
    rupperarm: [0.15, 1.4, 0],
    rlowerarm: [0.4, 1.4, 0],
    rupperleg: [0.07, 0.95, 0],
    rlowerleg: [0.07, 0.5, 0],
  } as const;
  const bone = (name: keyof typeof NAMES) => Object.keys(NAMES).indexOf(name);
  /** A trunk of tubes of known radii: the bust's ring between the chest bone and the armpit, a waist, hips. */
  const body = (bust: number) =>
    shapeOf(
      [
        tube("biodra", 1, [0, 0.85, 0], 0.2, 0.15, bone("chips"), 20),
        tube("talia", 1, [0, 1.05, 0], 0.13, 0.11, bone("chips"), 20),
        tube("pierś", 1, [0, 1.18, 0], 0.08, 0.12, bone("cchest"), 20),
        tube("biust", 1, [0, 1.27, 0], 0.05, bust, bone("cchest"), 20),
        tube("szyja", 1, [0, 1.43, 0], 0.14, 0.055, bone("cneck")),
        tube("ramię", 0, [-0.4, 1.4, 0], 0.25, 0.045, bone("lupperarm")),
        tube("ramię p", 0, [0.15, 1.4, 0], 0.25, 0.05, bone("rupperarm")),
        tube("udo", 1, [-0.07, 0.5, 0], 0.4, 0.075, bone("lupperleg")),
        tube("udo p", 1, [0.07, 0.5, 0], 0.4, 0.07, bone("rupperleg")),
        { ...box("głowa", [-0.08, 1.55, -0.08], [0.08, 1.75, 0.08], 1, bone("chead")), role: "skin" },
        { ...box("włosy", [-0.1, 1.6, -0.1], [0.1, 1.82, 0.1], 1, bone("chead")), role: "hair" },
        box("but", [-0.1, 0, -0.1], [0, 0.1, 0.1], 1, bone("llowerleg")),
      ],
      NAMES,
    );
  const round = (r: number) => 200 * Math.PI * r;

  it("are the girths it was made with, to half a centimetre", () => {
    const { over, skin, height, withHair } = bodySize(body(0.145));
    expect(height).toBeCloseTo(175, 3);
    expect(withHair).toBeCloseTo(182, 3);
    const want = { szyja: 0.055, klatka: 0.12, biust: 0.145, talia: 0.11, biodra: 0.15, ramie_l: 0.045, ramie_p: 0.05, udo_l: 0.075, udo_p: 0.07 };
    for (const [name, r] of Object.entries(want)) expect(Math.abs(over[name as keyof typeof over]! - round(r)), name).toBeLessThan(0.5);
    expect(Object.values(skin).every((x) => x === null)).toBe(true);
  });

  it("move with the parameter alone: a bigger bust leaves the chest and the waist", () => {
    const [a, b] = [bodySize(body(0.13)).over, bodySize(body(0.16)).over];
    expect(b.biust! - a.biust!).toBeCloseTo(round(0.03), 0);
    expect([b.klatka, b.talia, b.biodra, b.szyja]).toEqual([a.klatka, a.talia, a.biodra, a.szyja]);
  });

  it("are missing on a file without the bones", () => {
    const { over, height } = bodySize(shapeOf([box("k", [0, 0, 0], [1, 1, 1])], { kosc: [0, 0, 0] }));
    expect(height).toBeCloseTo(100, 5);
    expect(new Set(Object.values(over))).toEqual(new Set([null]));
  });
});

describe("the report's limits", () => {
  const trunk = box("tułów", [-0.2, 0.9, -0.1], [0.2, 1.4, 0.1], 8);
  const arm = box("proteza", [0.205, 1, -0.04], [0.28, 1.3, 0.04], 8, 0);
  const foot = box("but", [-0.1, 0, -0.1], [0, 0.1, 0.1], 1, 1);
  const bones = { chips: [0, 1, 0], lfoot: [0, 0.1, 0] } as const;
  const bind = shapeOf([trunk, arm, foot], bones);
  const faultsOf = (deepMm: number, feetCm: number, standing = true) =>
    figureReport(FACTS, bind, [{ name: "stoi", standing, shape: shapeOf([trunk, shifted(arm, [-0.005 - deepMm / 1000, 0, 0]), shifted(foot, [0, feetCm / 100, 0])], bones) }]).faults;

  it("let through what is under them and name what is over", () => {
    expect(faultsOf(4.9, 1.95)).toEqual([]);
    expect(faultsOf(4.9, -1.95)).toEqual([]);
    expect(faultsOf(5.1, 0)).toEqual([expect.stringMatching(/^stoi: (proteza wchodzi w tułów|tułów wchodzi w proteza) na 5\.1 mm przy kości chips$/)]);
    expect(faultsOf(0, 2.1)).toEqual(["stoi: stopy 2.1 cm nad podłogą"]);
    expect(faultsOf(0, -2.1)).toEqual(["stoi: stopy 2.1 cm pod podłogą"]);
    expect(faultsOf(0, 9, false)).toEqual([]);
  });

  it("hold for a share of turned triangles", () => {
    const turned = (share: number) => {
      const n = trunk.normals.slice();
      const indices = trunk.indices;
      // Whole triangles from the first: a square's two share their corners, so they turn together.
      for (let t = 0; t < (share / 100) * (indices.length / 3); t++) for (let k = 0; k < 3; k++) for (let x = 0; x < 3; x++) n[indices[t * 3 + k]! * 3 + x] = -trunk.normals[indices[t * 3 + k]! * 3 + x]!;
      return figureReport(FACTS, shapeOf([{ ...trunk, normals: n }], bones), []);
    };
    const [few, many] = [turned(6), turned(11)];
    expect(few.facing[0]!.against).toBeGreaterThan(5);
    expect(few.facing[0]!.against).toBeLessThan(LIMITS.againstPct);
    expect(few.faults).toEqual([]);
    expect(many.facing[0]!.against).toBeGreaterThan(LIMITS.againstPct);
    expect(many.facing[0]!.against).toBeLessThan(20);
    expect(many.faults[0]).toMatch(/^tułów: normalne przeciwne/);
  });

  it("hold for a part half seen from behind", () => {
    // Two plates of one part, one turned over: the share seen from behind follows their sizes.
    const plates = (turned: number) => {
      const a = box("płyty", [-0.3, 1, -0.3], [0.3, 1.02, 0.3], 2);
      const b = insideOut(box("płyty", [-0.3 * turned, 1.4, -0.3 * turned], [0.3 * turned, 1.42, 0.3 * turned], 2), true);
      return figureReport(FACTS, shapeOf([joined(a, b)], bones), []);
    };
    const [less, more] = [plates(0.9), plates(1.15)];
    expect(less.facing[0]!.behind).toBeGreaterThan(35);
    expect(less.facing[0]!.behind).toBeLessThan(LIMITS.behindPct);
    expect(less.faults).toEqual([]);
    expect(more.facing[0]!.behind).toBeGreaterThan(LIMITS.behindPct);
    expect(more.facing[0]!.behind).toBeLessThan(65);
    expect(more.faults[0]).toMatch(/^płyty: część wywrócona/);
  });
});

import { describe, expect, it } from "vitest";
import type { AppearanceDescriptor } from "@seki/core";
import { Matrix, Vector3 } from "../src/babylon";
import { type CarryKit, inHand, kitOf, layCarry } from "../src/renderer/carry-fit";
import { CarryShape, type Loop, type Stuff, layLoop } from "../src/renderer/carry-shapes";
import { CarrySurface, type Flat, mixed, outlineOf, reachOf } from "../src/renderer/carry-surface";
import { CHEST, FIGURE, HIPS, only, trunk, wrap } from "./carry-body";

const UP = Vector3.Up();
const KIT: CarryKit = { pistol: null, long: null, melee: null };
const at = (m: Matrix, x: number, y: number, z: number) => Vector3.TransformCoordinates(new Vector3(x, y, z), m);
const of = (shape: CarryShape, stuff: Stuff) => shape.at.filter((_, i) => shape.stuff[i] === stuff);
const least = (list: readonly number[]) => Math.min(...list);
const most = (list: readonly number[]) => Math.max(...list);
/** How far a point is out of the round trunk of `radius`. */
const offRound = (p: Vector3, radius: number) => Math.hypot(p.x, p.z) - radius;

describe("what the clothes give a strap", () => {
  it("mixes the bones of several points: the four greatest shares, whole again", () => {
    const five = new Map([[0, 0.3], [1, 0.25], [2, 0.2], [3, 0.15], [4, 0.1]]);
    expect([...mixed([[five, 1]]).keys()]).toEqual([0, 1, 2, 3]);
    expect(mixed([[five, 1]]).get(0)).toBeCloseTo(0.3 / 0.9, 6);
    expect(mixed([[only(HIPS), 3], [only(CHEST), 1]]).get(HIPS)).toBeCloseTo(0.75, 6);
    expect([...mixed([[only(HIPS), 1], [only(CHEST), 0]]).keys()]).toEqual([HIPS]);
  });

  it("finds the first cloth on a line, its bones and whose it is, no farther than asked", () => {
    const surface = new CarrySurface();
    wrap(surface, { from: 0, to: 1, size: () => [0.1, 0.1] });
    wrap(surface, { from: 0, to: 1, size: () => [0.12, 0.12], outer: true, on: () => only(CHEST), open: (turn) => turn < 1 });
    const from = (turn: number) => new Vector3(Math.sin(turn) * 0.2, 0.505, Math.cos(turn) * 0.2);
    const look = (turn: number, far = 0.2) => surface.hit(surface.near(from(turn), UP, 0.02), from(turn), from(turn).subtract(new Vector3(0, 0.505, 0)).normalize().scale(-1), far);
    expect(look(3)!.far).toBeCloseTo(0.08, 3);
    expect(look(3)!.outer).toBe(true);
    expect([...look(3)!.on.keys()]).toEqual([CHEST]);
    expect(look(0.5)!.far).toBeCloseTo(0.1, 3);
    expect(look(0.5)!.outer).toBe(false);
    expect(look(3, 0.079)).toBeNull();
    expect(look(3, 0.081)).not.toBeNull();
  });

  it("draws the convex outline of a section and tells how far it reaches", () => {
    const square: Flat[] = [[0, 0], [2, 0], [2, 2], [0, 2], [1, 1], [1, 0.2]];
    expect(outlineOf(square)).toHaveLength(4);
    expect(reachOf(outlineOf(square), [1, 1], 1, 0)).toBeCloseTo(1, 6);
    expect(reachOf(outlineOf(square), [1, 1], Math.SQRT1_2, Math.SQRT1_2)).toBeCloseTo(Math.SQRT2, 6);
    expect(reachOf(outlineOf(square), [0.5, 1], -1, 0)).toBeCloseTo(0.5, 6);
  });
});

describe("a strap round the clothes", () => {
  const round = (over = {}) => trunk({ size: () => [0.15, 0.15], ...over });
  const loop = (surface: CarrySurface, over: Partial<Loop> = {}) => {
    const shape = new CarryShape();
    const places = layLoop(shape, surface, { origin: new Vector3(0, 1, 0), across: UP, width: 0.034, pieces: 24, edges: false, over: "tight", ...over })!;
    return { shape, places };
  };

  it("lies 6 mm over them where they touch it, 5.5 mm over a jacket, 34 mm wide", () => {
    for (const [over, off] of [["tight", 0.006], ["folds", 0.0055]] as const) {
      const { shape } = loop(round(), { over });
      // The middles of the pieces are the nearest to a round trunk.
      const middles = Array.from({ length: 24 }, (_, i) => offRound(shape.at[i * 4]!.add(shape.at[i * 4 + 1]!).scaleInPlace(0.5), 0.15));
      expect(least(middles)).toBeGreaterThan(off - 0.0004);
      expect(least(middles)).toBeLessThan(off + 0.0004);
      expect(most(middles)).toBeLessThan(off + 0.001);
      expect(most(shape.at.map((p) => p.y)) - least(shape.at.map((p) => p.y))).toBeCloseTo(0.034, 5);
      expect(shape.faces).toHaveLength(48);
    }
  });

  it("has edges 9 mm deep that end 3 mm in the clothes", () => {
    const { shape } = loop(round(), { edges: true });
    expect(shape.faces).toHaveLength(48 * 3);
    const face = most(of(shape, "strap").map((p) => offRound(p, 0.15)));
    expect(face - least(of(shape, "dark").map((p) => offRound(p, 0.15)))).toBeCloseTo(0.009, 4);
  });

  it("goes over a ridge, down from it no steeper than 0.6, and a jacket's 0.7", () => {
    const ridge = round({ size: (_: number, turn: number) => (Math.abs(turn - Math.PI / 2) < 0.03 ? [0.18, 0.18] : [0.15, 0.15]) });
    const { places } = loop(ridge);
    const offs = places.map((p) => offRound(p.at, 0.15));
    expect(most(offs)).toBeGreaterThan(0.03);
    expect(most(offs)).toBeLessThan(0.045);
    expect(least(offs)).toBeLessThan(0.008);
    const { shape } = loop(ridge);
    // Its face is over the ridge's corner.
    const s = new CarrySurface();
    s.add(shape.at.map((p) => ({ at: p, on: only(HIPS), outer: false })), shape.faces);
    const hit = s.hit(s.near(new Vector3(0, 1, 0), UP, 0.02), new Vector3(0.25, 1, 0), new Vector3(-1, 0, 0), 0.2)!;
    expect(0.25 - hit.far).toBeGreaterThan(0.18 + 0.004);
  });

  it("goes straight over an open jacket from front to front, and not over one that ends above it", () => {
    const open = (from: number) => {
      const surface = round({ size: () => [0.1, 0.1] });
      wrap(surface, { from, to: 1.5, size: () => [0.15, 0.15], outer: true, open: (turn) => turn < 0.5 || turn > 2 * Math.PI - 0.5 });
      return surface;
    };
    const ahead = (surface: CarrySurface) => most(loop(surface, { bridge: true, over: "folds", pieces: 60 }).places.map((p) => (Math.abs(p.at.x) < 0.02 ? p.at.z : -1)));
    expect(ahead(open(0.8))).toBeGreaterThan(0.15 * Math.cos(0.5) + 0.004);
    expect(ahead(open(1.05))).toBeLessThan(0.112);
  });

  it("goes down into a hollow of 5 cm, and straight over one of 6.5", () => {
    // 40 cm square, ahead of it a hollow 12 cm wide at its floor and 28 at its brim.
    const hollow = (deep: number) => trunk({
      size: (_, turn) => {
        const [side, ahead] = [Math.abs(Math.sin(turn)), Math.cos(turn)];
        if (side > Math.abs(ahead)) return [0.2 / side, 0.2 / side];
        const off = (Math.atan2(side, ahead) * 180) / Math.PI;
        const r = (0.2 - (ahead > 0 ? deep * Math.max(0, Math.min(1, (35 - off) / 11)) : 0)) / Math.abs(ahead);
        return [r, r];
      },
    });
    const ahead = (deep: number) => most(loop(hollow(deep), { pieces: 60 }).places.map((p) => (Math.abs(p.at.x) < 0.02 ? p.at.z : -1)));
    expect(ahead(0.05)).toBeLessThan(0.165);
    expect(ahead(0.065)).toBeGreaterThan(0.2);
  });

  it("goes over what stands up to 7 cm off the clothes beside its middle, and not over what is 10 cm off them", () => {
    const beside = (radius: number, up: number) => {
      const surface = round();
      wrap(surface, { from: 1 + up - 0.0005, to: 1 + up + 0.0005, row: 0.001, size: () => [radius, radius] });
      return least(loop(surface).places.map((p) => offRound(p.at, 0.15)));
    };
    expect(beside(0.2, 0.01)).toBeGreaterThan(0.05);
    expect(beside(0.25, 0.01)).toBeLessThan(0.008);
    // Cloth 3 mm past its edge holds it up too, 7 mm past it does not.
    expect(beside(0.16, 0.0205)).toBeGreaterThan(0.014);
    expect(beside(0.16, 0.0245)).toBeLessThan(0.008);
  });

  it("has half its pieces at the two ends of a flat body, where it bends, with little over a quarter of its length there", () => {
    const surface = new CarrySurface();
    // Two sides 40 cm long, joined by half rounds of 5 cm.
    const ring = [0, 1].flatMap((end) => Array.from({ length: 25 }, (_, i) => {
      const [turn, way] = [(i / 24) * Math.PI, end ? -1 : 1];
      return [way * (0.2 + 0.05 * Math.sin(turn)), way * 0.05 * Math.cos(turn)] as const;
    }));
    const n = ring.length;
    surface.add([0.9, 0.95, 1.05, 1.1].flatMap((y) => ring.map(([x, z]) => ({ at: new Vector3(x, y, z), on: only(HIPS), outer: false }))),
      [0, 1, 2].flatMap((r) => ring.flatMap((_, i) => { const [a, b] = [r * n + i, r * n + ((i + 1) % n)]; return [[a, b, b + n], [a, b + n, a + n]] as [number, number, number][]; })));
    const ends = loop(surface, { pieces: 96 }).places.filter((p) => Math.abs(p.at.x) > 0.2).length;
    expect(ends).toBeGreaterThan(42);
    expect(ends).toBeLessThan(54);
  });

  it("goes round nothing where there is nothing", () => {
    expect(layLoop(new CarryShape(), new CarrySurface(), { origin: Vector3.Zero(), across: UP, width: 0.034, pieces: 24, edges: false, over: "tight" })).toBeNull();
  });
});

describe("what a figure carries its weapons in", () => {
  const look = (weapons: Partial<AppearanceDescriptor["weapons"]>): AppearanceDescriptor => ({ weapons: { primary: null, secondary: null, melee: null, active: "secondary", ...weapons }, garments: {}, implants: [] });
  it("is for what it has, in the hand or not, and nothing for the unarmed", () => {
    expect(kitOf(look({}))).toBeNull();
    expect(kitOf(look({ secondary: "pistol" }))).toEqual({ pistol: "pistol", long: null, melee: null });
    expect(kitOf(look({ primary: "rifle" }))).toEqual({ pistol: null, long: "rifle", melee: null });
    expect(kitOf(look({ melee: "baton" }))).toEqual({ pistol: null, long: null, melee: "baton" });
  });

  it("puts a file's point in the hand's measures: the barrel down, the grip in the fist", () => {
    expect(inHand("pistol", -0.055, -0.03)).toEqual([0, 0]);
    expect(inHand("pistol", 0.045, 0.02)[0]).toBeCloseTo(-0.1, 6);
    expect(inHand("pistol", 0.045, 0.02)[1]).toBeCloseTo(0.05, 6);
    const [y, z] = inHand("blade", -0.306 + 0.1, 0.014);
    expect(Math.hypot(y, z)).toBeCloseTo(0.1, 6);
    expect(z).toBeCloseTo(0.1 * Math.sin(0.2976), 4);
  });

  it("the belt's middle is 3 cm over the hips, and 4.5 cm with a jacket let down", () => {
    for (const [coat, up] of [[false, 0.03], [true, 0.045]] as const) {
      const strap = of(layCarry(trunk({ outer: coat }), { ...KIT, pistol: "pistol" }, { ...FIGURE, coat }).shape, "strap").map((p) => p.y);
      expect((least(strap) + most(strap)) / 2).toBeCloseTo(0.95 + up, 4);
    }
  });

  it("the handgun hangs on the right, its holster on the trousers and its muzzle a little off them", () => {
    for (const pistol of ["pistol", "revolver"] as const) {
      const { shape, hip } = layCarry(trunk(), { ...KIT, pistol }, FIGURE);
      const leather = of(shape, "leather");
      expect(hip!.on).toBe("hips");
      expect(leather.every((p) => p.x > 0.1)).toBe(true);
      const top = at(hip!.at, 0, 0.02, 0.04);
      const muzzle = at(hip!.at, 0, -0.15, 0.04);
      expect(muzzle.y).toBeLessThan(top.y - 0.16);
      // 0.08 of a turn off the body.
      expect((muzzle.x - top.x) / 0.17).toBeGreaterThan(0.06);
      expect((muzzle.x - top.x) / 0.17).toBeLessThan(0.11);
      // No leather in the body, none far off it.
      const offs = leather.map((p) => Math.hypot(p.x / 0.15, p.z / 0.1)).sort((a, b) => a - b);
      expect(offs[0]).toBeGreaterThan(1);
      expect(most(leather.map((p) => p.x))).toBeLessThan(0.215);
    }
    const lean = (coat: boolean) => { const { hip } = layCarry(trunk({ outer: coat }), { ...KIT, pistol: "pistol" }, { ...FIGURE, coat }); return at(hip!.at, 0, -0.15, 0.04).x - at(hip!.at, 0, 0.02, 0.04).x; };
    expect(lean(true)).toBeGreaterThan(lean(false) + 0.17 * 0.05);
    expect(lean(true)).toBeLessThan(0.17 * 0.2);
  });

  /** Points of `stuff` in the measures of the thing that hangs there. */
  const inFrame = (shape: CarryShape, stuff: Stuff, hung: Matrix) => of(shape, stuff).map((p) => Vector3.TransformCoordinates(p, Matrix.Invert(hung)));
  /** A trunk with flat sides, 30 cm wide at the belt, its sides going out by `slope` downward. */
  const flatSided = (slope = 0) => trunk({
    from: 0.6,
    size: (y, turn) => {
      const wide = 0.15 + (0.95 - y) * slope;
      const r = Math.min(wide / Math.max(1e-6, Math.abs(Math.sin(turn))), 0.25 / Math.max(1e-6, Math.abs(Math.cos(turn))));
      return [r, r];
    },
  });

  it("the holster is 0.7 as thick at the muzzle as at its top", () => {
    const [top] = inHand("pistol", -0.03, 0);
    // Of plain faces, with no bevel.
    const { shape, hip } = layCarry(flatSided(), { ...KIT, pistol: "pistol" }, FIGURE, true);
    const leather = inFrame(shape, "leather", hip!.at);
    const thick = (y: number) => { const row = leather.filter((p) => Math.abs(p.y - y) < 1e-4).map((p) => p.x); return most(row) - least(row); };
    expect(thick(least(leather.map((p) => p.y)))).toBeCloseTo(0.031 * 0.7, 4);
    expect(thick(top)).toBeCloseTo(0.031, 4);
  });

  it("the baton's ring, 27 mm round, lies 2 mm over the belt", () => {
    const { shape, melee } = layCarry(flatSided(), { ...KIT, melee: "baton" }, FIGURE);
    const belt = most(of(shape, "strap").filter((p) => Math.abs(p.z + 0.03) < 0.03).map((p) => -p.x));
    expect(-at(melee!.at, 0, inHand("baton", -0.19, 0)[0], 0).x - belt - 0.027).toBeCloseTo(0.002, 4);
  });

  it("over hips that widen the holster leans 0.13 at most, over its own 0.08, and the baton half of that", () => {
    const leanOf = (m: Matrix) => { const [a, b] = [at(m, 0, 0, 0), at(m, 0, -0.1, 0)]; return Math.atan2(Math.abs(b.x) - Math.abs(a.x), a.y - b.y); };
    const gun = (slope: number) => leanOf(layCarry(flatSided(slope), { ...KIT, pistol: "pistol" }, FIGURE).hip!.at);
    expect(gun(0.5)).toBeCloseTo(0.13 + 0.08, 3);
    expect(gun(0)).toBeCloseTo(0.08, 3);
    expect(leanOf(layCarry(flatSided(0.5), { ...KIT, melee: "baton" }, FIGURE).melee!.at)).toBeCloseTo(0.065, 3);
  });

  it("the sheath is filled out to a hollow back, by 3 cm at most", () => {
    const pad = (deep: number) => {
      const { shape, melee } = layCarry(trunk({ size: (y, turn) => [0.15, Math.cos(turn) < 0 ? 0.1 - deep * Math.max(0, Math.min(1, (0.19 - Math.abs(y - 1.03)) / 0.04)) : 0.1] }), { ...KIT, melee: "blade" }, FIGURE);
      return -least(inFrame(shape, "leather", melee!.at).map((p) => p.x)) - 0.0115;
    };
    expect(pad(0.08)).toBeCloseTo(0.03, 5);
    expect(pad(0.01)).toBeGreaterThan(0.018);
    expect(pad(0.01)).toBeLessThan(0.028);
  });

  it("the baton hangs on the left behind the belt's middle, clear of a jacket's hem, and a tab joins its ring to the belt", () => {
    const flared = new CarrySurface();
    wrap(flared, { from: 0.4, to: 1.5, size: () => [0.1, 0.08] });
    // A jacket 15 cm wide at the belt, 19 cm at its hem.
    const wide = (y: number) => 0.15 + Math.max(0, Math.min(0.04, (1 - y) * 0.3));
    wrap(flared, { from: 0.85, to: 1.5, size: (y) => [wide(y), wide(y)], outer: true });
    const { shape, melee } = layCarry(flared, { ...KIT, melee: "baton" }, { ...FIGURE, coat: true });
    expect(melee!.on).toBe("hips");
    const [fist, tip] = [at(melee!.at, 0, 0, 0), at(melee!.at, 0, -0.42, 0)];
    // Upright over a jacket.
    expect(tip.x).toBeCloseTo(fist.x, 5);
    expect(fist.z).toBeCloseTo(-0.03, 2);
    // At the hem there is as much room as the baton is thick there, and 2 mm.
    const hem = Math.sqrt(0.19 ** 2 - 0.03 ** 2);
    expect(-fist.x - hem).toBeGreaterThan(0.015);
    expect(-fist.x - hem).toBeLessThan(0.023);
    // Leather from the ring to the belt, with no gap: the nearest of it is in the strap.
    const leather = of(shape, "leather");
    expect(most(leather.map((p) => p.x))).toBeGreaterThan(-0.155 - 0.002);
    expect(least(leather.map((p) => p.x))).toBeLessThan(fist.x - 0.02);
    const tab = leather.filter((p) => p.x > fist.x + 0.03);
    expect(most(tab.map((p) => p.z)) - least(tab.map((p) => p.z))).toBeCloseTo(0.03, 3);
    expect(most(tab.map((p) => p.y)) - least(tab.map((p) => p.y))).toBeCloseTo(0.028, 3);
  });

  it("the sheath lies on the back, filled out to the small of it, and the long gun over it", () => {
    const hollow = (y: number) => 0.1 - 0.04 * Math.max(0, 1 - Math.abs(y - 1.05) / 0.15);
    const surface = () => trunk({ size: (y: number, turn: number) => [0.15, Math.cos(turn) < 0 ? hollow(y) : 0.1] });
    const { shape, melee, back } = layCarry(surface(), { ...KIT, melee: "blade", long: "rifle" }, FIGURE);
    expect([melee!.on, back!.on]).toEqual(["chest", "chest"]);
    const leather = of(shape, "leather");
    const gaps = leather.filter((p) => Math.abs(p.y - 1.05) < 0.25 && Math.abs(p.x) < 0.1).map((p) => -p.z - hollow(p.y) * Math.sqrt(1 - Math.min(1, (p.x / 0.15) ** 2)));
    // Its near side comes to the clothes in the hollow, not into them.
    expect(least(gaps)).toBeGreaterThan(0.001);
    expect(least(gaps)).toBeLessThan(0.012);
    // The handle over the right shoulder, the gun's stock over the left.
    expect(at(melee!.at, 0, 0.05, 0).x).toBeGreaterThan(0.05);
    expect(at(back!.at, 0, 0.25, 0).x).toBeLessThan(-0.05);
    const gun = [0.2, 0, -0.2].map((y) => at(back!.at, 0, y, 0.05).z);
    const case_ = least(leather.map((p) => p.z));
    expect(least(gun)).toBeLessThan(case_ - 0.02);
    // Alone it lies straight on the back.
    for (const long of ["rifle", "shotgun", "smg"] as const) {
      const alone = layCarry(trunk(), { ...KIT, long }, FIGURE).back!;
      const line = [0.1, 0, -0.2].map((y) => at(alone.at, 0, y, 0.05).z);
      expect(most(line)).toBeLessThan(-0.118);
      expect(most(line)).toBeGreaterThan(-0.1 - 0.05);
    }
  });

  it("the low quality has them of fewer pieces", () => {
    const all: CarryKit = { pistol: "pistol", long: "rifle", melee: "blade" };
    const faces = (coat: boolean, lite: boolean) => layCarry(trunk({ outer: coat }), all, { ...FIGURE, coat }, lite).shape.faces.length;
    expect(faces(false, false)).toBeGreaterThan(500);
    expect(faces(false, false)).toBeLessThanOrEqual(600);
    expect(faces(false, true)).toBeLessThanOrEqual(250);
    expect(faces(false, true)).toBeGreaterThan(150);
  });
});

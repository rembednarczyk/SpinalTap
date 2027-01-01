import { describe, expect, it, vi } from "vitest";
import { Quaternion, Vector3 } from "../src/babylon";
import { SheetChains } from "../src/renderer/sheet-chains";
import { readSheets } from "../src/renderer/sheet-file";
import { SheetNet, Way, stepsIn } from "../src/renderer/sheet-net";
import { SHEET, SHIN, THIGH, type SheetFigure, sheetFigure, stride } from "./sheet-figure";

const NEAR = 12;
const run = (f: SheetFigure, seconds: number, fps: number, each: (t: number) => void = () => undefined, away = 0): void => {
  for (let i = 1; i <= Math.round(seconds * fps); i++) {
    each(i / fps);
    f.sheet.update(1 / fps, away, NEAR);
  }
};
/** The way the root of a figure turned by `angle` stands, leaned forward by `lean` (radians). */
const facing = (angle: number, lean = 0): Quaternion => Quaternion.RotationAxis(Vector3.Up(), angle).multiply(new Quaternion(0, 1, 0, 0)).multiply(Quaternion.RotationAxis(Vector3.Right(), lean));
const furthest = (a: readonly Vector3[], b: readonly Vector3[]): number => Math.max(...a.map((p, i) => Vector3.Distance(p, b[i]!)));

/** Metres from a point to the surface of the leg it is nearest to, as `SHEET.legs` has it. */
const offLegs = (f: SheetFigure, p: Vector3): number => {
  let least = Infinity;
  for (const s of ["L", "R"] as const) {
    const [thigh, shin] = [f.node(`J_Bip_${s}_UpperLeg`), f.node(`J_Bip_${s}_LowerLeg`)];
    const hip = f.node("J_Bip_C_Hips").position.add(thigh.position);
    const knee = hip.add(shin.position.applyRotationQuaternion(thigh.rotationQuaternion!));
    const foot = knee.add(new Vector3(0, -0.45, 0).applyRotationQuaternion(thigh.rotationQuaternion!.multiply(shin.rotationQuaternion!)));
    for (const [a, b, ra, rb] of [[hip, knee, ...THIGH], [knee, foot, ...SHIN]] as const) {
      const way = b.subtract(a);
      const t = Math.min(1, Math.max(0, Vector3.Dot(p.subtract(a), way) / way.lengthSquared()));
      least = Math.min(least, Vector3.Distance(p, a.add(way.scale(t))) - ra - (rb - ra) * t);
    }
  }
  return least;
};

describe("SheetChains", () => {
  it("moves a sheet the same at 30, 60 and 120 pictures a second, also of a figure that turns, and near it at others", () => {
    const [half, whole, twice, odd] = [30, 60, 120, 75].map((fps) => {
      const f = sheetFigure();
      f.sheet.update(1 / fps, 0, NEAR);
      return Array.from({ length: 18 }, (_, i) => {
        run(f, 1 / 7.5, fps, (t) => {
          stride(f, i / 7.5 + t);
          f.root.rotationQuaternion = facing(2.5 * Math.sin(i / 7.5 + t));
        });
        return f.points();
      });
    });
    const off = (a: Vector3[][]): number => Math.max(...a.map((p, i) => furthest(p, whole![i]!)));
    expect(off(half!)).toBeLessThan(1e-6);
    expect(off(twice!)).toBeLessThan(1e-6);
    // Pictures that fall beside a thirtieth of a second see other moments of the legs.
    expect(off(odd!)).toBeLessThan(0.015);
  });

  it("forgets no picture of 30 a second: a thigh that kicks for one of them has moved the cloth", () => {
    const [kicked, stood] = [0.6, 0].map((by) => {
      const f = sheetFigure();
      run(f, 1, 30);
      for (const left of [by, 0, 0]) {
        f.pose(left, 0);
        f.sheet.update(1 / 30, 0, NEAR);
      }
      return f.points();
    });
    expect(furthest(kicked!, stood!)).toBeGreaterThan(0.02);
  });

  it("takes a step of a sixtieth of a second and at most six a picture", () => {
    expect([0, 1 / 1000, 1 / 60, 1 / 59, 1 / 30, 1 / 20, 0.1, 5].map(stepsIn)).toEqual([0, 1, 1, 2, 2, 3, 6, 6]);
  });

  it("stands quite still on a figure that stands, and after a stride", () => {
    const f = sheetFigure();
    run(f, 1, 60, (t) => stride(f, t));
    stride(f, 0.2);
    run(f, 2, 60);
    let [before, shook] = [f.points(), 0];
    for (let i = 0; i < 60; i++) {
      f.sheet.update(1 / 60, 0, NEAR);
      const now = f.points();
      shook = Math.max(shook, furthest(before, now));
      before = now;
    }
    expect(shook).toBeLessThan(0.00005);
  });

  it("is never inside a leg, and its threads down a chain keep their length", () => {
    const f = sheetFigure();
    let least = Infinity;
    run(f, 2, 30, (t) => {
      if (t > 0.1) for (const p of f.points()) least = Math.min(least, offLegs(f, p));
      stride(f, t, 0.9);
    });
    // The sheet was shown in the pose before this one: a picture's way of a thigh, some 1 cm, may be missing.
    f.sheet.update(1 / 30, 0, NEAR);
    for (const p of f.points()) expect(offLegs(f, p)).toBeGreaterThan(SHEET.room - 0.006);
    // All the way through the run, 15 mm measured.
    expect(least).toBeGreaterThan(SHEET.room - 0.008);
    SHEET.joints.forEach((chain, c) =>
      chain.slice(1).forEach((name, r) => {
        const [a, b] = [f.node(chain[r]!), f.node(name)].map((n) => n.position.scale(1 / n.scaling.z));
        const [p, q] = [SHEET.rest[c]![r + 1]!, SHEET.rest[c]![r + 2]!];
        const long = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
        // Never longer; what is a little slack lies in the cloth.
        expect(Vector3.Distance(a!, b!)).toBeLessThan(long + 1e-6);
        expect(Vector3.Distance(a!, b!)).toBeGreaterThan(long - 0.001);
      }),
    );
  });

  it("hangs aslant from thigh to thigh in a stride instead of behind either leg", () => {
    const f = sheetFigure();
    f.pose(0.7, -0.5);
    run(f, 1.5, 60);
    const hem = (c: number): Vector3 => f.points()[c * 4 + 3]!;
    // Chain 2 lies on the raised left thigh, chain 0 hangs before the right one that went back; the still sheet's went 20 cm after it.
    expect(-hem(2).z).toBeGreaterThan(0.3);
    expect(-hem(0).z).toBeGreaterThan(0.12);
    expect(hem(1).z).toBeGreaterThan(hem(2).z);
    expect(hem(1).z).toBeLessThan(hem(0).z);
  });

  it("does not notice a teleport, a fall or a pause", () => {
    const f = sheetFigure();
    run(f, 1, 60, (t) => stride(f, t));
    const other = sheetFigure();
    run(other, 1, 60, (t) => stride(other, t));
    other.root.position.set(500, -40, 3);
    for (let i = 0; i < 100; i++) other.sheet.update(0, 0, NEAR);
    expect(furthest(f.points(), other.points())).toBeLessThan(1e-9);
    stride(f, 1.05);
    stride(other, 1.05);
    f.sheet.update(1 / 60, 0, NEAR);
    other.sheet.update(1 / 60, 0, NEAR);
    expect(furthest(f.points(), other.points())).toBeLessThan(1e-6);
  });

  it("goes on at its speed when time is slowed to a tenth, and back", () => {
    /** Metres a second the quickest point goes in the next pictures, each `dt` of the slowed time. */
    const speeds = (f: SheetFigure, from: number, pictures: number, dt: number): number[] => {
      let last = f.points();
      return Array.from({ length: pictures }, (_, i) => {
        stride(f, from + (i + 1) * dt);
        f.sheet.update(dt, 0, NEAR);
        const now = f.points();
        const speed = furthest(now, last) / dt;
        last = now;
        return speed;
      });
    };
    const [f, other] = [sheetFigure(), sheetFigure()];
    run(f, 1.1, 60, (t) => stride(f, t));
    run(other, 1.3, 60, (t) => stride(other, t));
    const before = speeds(f, 1.1, 6, 1 / 60);
    const slowed = speeds(f, 1.2, 60, 1 / 600);
    // The same way as at full speed, and never at rest on it.
    expect(furthest(f.points(), other.points())).toBeLessThan(0.005);
    const [after, full] = [f, other].map((g) => speeds(g, 1.3, 6, 1 / 60));
    // A step of the slowed time that went on by the way of a whole one threw the cloth at 5.9 m/s. In pictures it goes by a tenth of the way, so a point at rest is told by its speed too.
    // A picture after each thirtieth goes 1.5 mm, what the last whole step had left between the threads and the legs, and none quicker than the tenth of a second before.
    expect(Math.max(...slowed)).toBeLessThan(Math.max(...before));
    // Where the leg turns back it goes at 0.18 m/s at full speed, and in no slowed picture under 0.2; held as in a whole step it would all but stop after each thirtieth.
    expect(Math.min(...slowed)).toBeGreaterThan(0.15);
    // Back at full speed it goes at once as if it had never been slowed, 0.42 to 0.87.
    after!.forEach((v, i) => expect(Math.abs(v - full![i]!)).toBeLessThan(0.03));
  });

  it("hangs at once in its folds when the figure comes, and when its pose is cut to another", () => {
    const f = sheetFigure();
    f.pose(1.4, 1.4, 1.4, 1.4);
    f.sheet.update(1 / 60, 0, NEAR);
    const first = f.points();
    run(f, 2, 60);
    expect(furthest(first, f.points())).toBeLessThan(0.03);
    const cut = sheetFigure();
    run(cut, 1, 60);
    cut.pose(1.4, 1.4, 1.4, 1.4);
    cut.sheet.update(1 / 60, 0, NEAR);
    expect(furthest(cut.points(), first)).toBeLessThan(1e-6);
    // Not every quick movement is one: a thigh that kicks up by a third of a radian carries the sheet on.
    const kick = sheetFigure();
    run(kick, 1, 60);
    const still = kick.points();
    kick.pose(0.6, 0);
    kick.sheet.update(1 / 60, 0, NEAR);
    const settled = sheetFigure();
    settled.pose(0.6, 0);
    settled.sheet.update(1 / 60, 0, NEAR);
    expect(furthest(kick.points(), still)).toBeGreaterThan(0.02);
    expect(furthest(kick.points(), settled.points())).toBeGreaterThan(0.02);
  });

  it("stays a little behind a figure that turns, not one put to face another way", () => {
    const turned = (angle: number): number => {
      const f = sheetFigure();
      run(f, 1, 60);
      const before = f.points();
      f.root.rotationQuaternion = facing(angle);
      f.sheet.update(1 / 60, 0, NEAR);
      return furthest(f.points(), before);
    };
    expect(turned(0.1)).toBeGreaterThan(0.0008);
    expect(turned(0.1)).toBeLessThan(0.0015);
    expect(turned(0.65)).toBeGreaterThan(0.004);
    expect(turned(0.75)).toBeLessThan(0.002);
  });

  it("turns after the figure, a twentieth behind it, whichever way it goes", () => {
    for (const angle of [0.1, -0.1]) {
      const f = sheetFigure();
      run(f, 1, 60);
      /** The hem's middle as the world sees it, round the figure. */
      const round = (): number => {
        const p = Vector3.TransformCoordinates(f.points()[7]!, f.root.computeWorldMatrix(true));
        return Math.atan2(p.x, front * p.z);
      };
      const front = Math.sign(Vector3.TransformCoordinates(f.points()[7]!, f.root.computeWorldMatrix(true)).z);
      const before = round();
      f.root.rotationQuaternion = facing(angle);
      f.sheet.update(1 / 60, 0, NEAR);
      expect((front * (round() - before)) / angle).toBeGreaterThan(0.92);
      expect((front * (round() - before)) / angle).toBeLessThan(0.97);
    }
  });

  it("hangs down in the world, also from a figure that leans", () => {
    const f = sheetFigure();
    f.root.rotationQuaternion = facing(0.4, 0.5);
    run(f, 3, 60);
    const world = f.root.computeWorldMatrix(true);
    for (const c of [0, 1, 2]) {
      const way = Vector3.TransformNormal(f.points()[c * 4 + 3]!.subtract(f.points()[c * 4]!), world);
      // Down its own axis it would be half a radian off.
      expect(Math.atan2(Math.hypot(way.x, way.z), -way.y)).toBeLessThan(0.2);
    }
  });

  it("comes back from far off as it hangs now, not as it hung when it went", () => {
    const [gone, never] = [0, 100].map((away) => {
      const f = sheetFigure();
      run(f, 1, 60, () => undefined, away);
      f.pose(1.4, 1.4, 1.4, 1.4);
      run(f, 1, 60, () => undefined, 100);
      f.sheet.update(1 / 60, 0, NEAR);
      return f.points();
    });
    expect(furthest(gone!, never!)).toBeLessThan(1e-6);
  });

  describe("the still sheet", () => {
    /** Where a point of the cloth that lies at a chain's hem is drawn: half its weight on either sheet. */
    const drawn = (f: SheetFigure, c: number): Vector3 => {
      const at = new Vector3(...SHEET.rest[c]!.at(-1)!);
      const under = (node: string, from: readonly number[], share: number): Vector3 => {
        const n = f.node(node);
        const own = at.subtract(new Vector3(from[0], from[1], from[2])).multiply(n.scaling);
        return own.applyRotationQuaternion(n.rotationQuaternion!).add(n.position).scale(share / 2);
      };
      return SHEET.hold[c]!
        .at(-1)!
        .map((h) => under(`J_Sheet_${h.bone}`, f.bind(h.bone), h.share))
        .reduce((a, b) => a.add(b), under(SHEET.joints[c]!.at(-1)!, SHEET.rest[c]!.at(-2)!, 1));
    };
    /** The same point by the bones alone, as a sheet without chains has it. */
    const fixed = (f: SheetFigure, c: number): Vector3 =>
      SHEET.hold[c]!.at(-1)!.reduce((sum, h) => {
        const n = f.node(h.bone);
        const m = n.computeWorldMatrix(true).multiply(f.root.computeWorldMatrix(true).clone().invert());
        return sum.add(Vector3.TransformCoordinates(new Vector3(...h.at), m).scale(h.share));
      }, Vector3.Zero());

    it("is shown to the bit on a phone and further off, and nothing is worked out for the cloth", () => {
      const worked = vi.spyOn(SheetNet.prototype, "advance");
      for (const [away, reach] of [[1, 0], [12.1, 12]] as const) {
        const f = sheetFigure();
        for (let i = 0; i < 40; i++) {
          stride(f, i / 30);
          f.sheet.update(1 / 30, away, reach);
        }
        expect(f.sheet.moving).toBe(0);
        f.root.getDescendants(false).forEach((n) => n.computeWorldMatrix(true));
        for (const c of [0, 1, 2]) expect(Vector3.Distance(drawn(f, c), fixed(f, c))).toBeLessThan(1e-6);
        for (const name of SHEET.joints.flat()) expect(f.node(name).scaling.x).toBe(0);
      }
      expect(worked).not.toHaveBeenCalled();
      sheetFigure().sheet.update(1 / 30, 11.9, 12);
      expect(worked).toHaveBeenCalled();
      worked.mockRestore();
    });

    it("gives way to the cloth and comes back over a third of a second, without a jump", () => {
      const f = sheetFigure();
      f.pose(0.7, -0.5);
      for (let i = 0; i < 90; i++) f.sheet.update(1 / 60, 11.9, NEAR);
      expect(f.sheet.moving).toBe(1);
      const seen: number[] = [];
      const pass = (away: number, times: number): number => {
        let [most, last] = [0, [0, 1, 2].map((c) => drawn(f, c))];
        for (let i = 0; i < times; i++) {
          f.sheet.update(1 / 60, away, NEAR);
          const now = [0, 1, 2].map((c) => drawn(f, c));
          most = Math.max(most, furthest(now, last));
          last = now;
          seen.push(f.sheet.moving);
        }
        return most;
      };
      // A little out of the reach it stays cloth: a camera at the edge would make it come and go.
      expect(pass(NEAR * 1.1, 30)).toBeLessThan(0.0005);
      expect(f.sheet.moving).toBe(1);
      expect(pass(NEAR * 1.2, 15)).toBeLessThan(0.03);
      expect(f.sheet.moving).toBeGreaterThan(0);
      expect(pass(NEAR * 1.2, 10)).toBeLessThan(0.03);
      expect(f.sheet.moving).toBe(0);
      expect([0, 1, 2].map((c) => drawn(f, c).subtract(fixed(f, c)).length()).every((d) => d < 1e-6)).toBe(true);
      expect(pass(NEAR * 1.1, 5)).toBeLessThan(1e-9);
      expect(pass(5, 22)).toBeLessThan(0.03);
      expect(f.sheet.moving).toBe(1);
    });
  });

  it("comes and goes by the time that passes, not by pictures, and waits in a pause", () => {
    for (const fps of [30, 60]) {
      const f = sheetFigure();
      run(f, 1, fps, () => undefined, 100);
      run(f, 0.2, fps);
      expect(f.sheet.moving).toBeCloseTo(0.2 / 0.35, 5);
      for (let i = 0; i < 60; i++) f.sheet.update(0, 0, NEAR);
      expect(f.sheet.moving).toBeCloseTo(0.2 / 0.35, 5);
      run(f, 0.1, fps, () => undefined, 100);
      expect(f.sheet.moving).toBeCloseTo(0.1 / 0.35, 5);
    }
  });

  it("asks for every bone the file names", () => {
    const f = sheetFigure();
    expect(f.sheet).not.toBeNull();
    f.node("J_Sheet_1_2").name = "f-else";
    expect(SheetChains.create(f.root, SHEET, "f-")).toBeNull();
  });
});

describe("readSheets", () => {
  it("takes a whole sheet and leaves out one that is not", () => {
    expect(readSheets({ extras: { sheets: [SHEET] } })).toEqual([SHEET]);
    expect(readSheets({})).toEqual([]);
    const broken = [{ ...SHEET, joints: SHEET.joints.slice(1) }, { ...SHEET, room: null }, { ...SHEET, legs: [] }, { ...SHEET, legs: [{ ...SHEET.legs[0], radius: [0.1] }] }, { ...SHEET, legs: [{ ...SHEET.legs[0], bent: undefined }] }, { ...SHEET, legs: [{ ...SHEET.legs[0], over: undefined }] }, { ...SHEET, hold: SHEET.hold.map((c) => c.slice(1)) }, { ...SHEET, rest: SHEET.rest.map((c) => c.slice(0, 2)) }, null, 3];
    expect(readSheets({ extras: { sheets: broken } })).toEqual([]);
  });
});

describe("SheetNet", () => {
  /** What is left of a chain's length from its point `a` to `b` a step after the points under the belt were pushed together to a tenth of it, without weight and legs. */
  const crumpled = (a: number, b: number): number => {
    const net = new SheetNet({ ...SHEET, legs: [{ ...SHEET.legs[0]!, from: [9, 0, 0], to: [9, 1, 0] }], fold: 0 }, [[0, 0]], 1);
    const put = Float64Array.from(net.points);
    for (let c = 0; c < 3; c++) for (let r = 2; r < 6; r++) for (let k = 0; k < 3; k++) put[(c * 6 + r) * 3 + k] = put[(c * 6 + 1) * 3 + k]! * (1 - 0.1 * (r - 1)) + SHEET.rest[c]![r]![k]! * 0.1 * (r - 1);
    const way = new Way(1, 3);
    way.now.set([1, 0, 0, 0, 1, 0, 0, 0, 1]);
    for (let c = 0; c < 3; c++) for (let k = 0; k < 6; k++) way.now[12 + c * 6 + k] = put[c * 18 + k]!;
    way.start();
    net.settle(put);
    net.advance(1 / 60, way, [0, 0, 0], [1, 0, 0, 0, 1, 0, 0, 0, 1], 0);
    const [p, q] = [a, b].map((r) => new Vector3(...net.points.subarray((6 + r) * 3, (6 + r) * 3 + 3)));
    const [u, v] = [a, b].map((r) => new Vector3(...SHEET.rest[1]![r]!));
    return Vector3.Distance(p!, q!) / Vector3.Distance(u!, v!);
  };
  it("creases down a chain no tighter than two fifths from a point to the next, and three over one", () => {
    const next = Math.min(...[1, 2, 3, 4].map((r) => crumpled(r, r + 1)));
    const over = Math.min(...[0, 1, 2, 3].map((r) => crumpled(r, r + 2)));
    // Measured 0.397 and 0.512, on the way back to 0.4 and 0.6.
    expect(next).toBeGreaterThan(0.38);
    expect(next).toBeLessThan(0.42);
    expect(over).toBeGreaterThan(0.49);
    expect(over).toBeLessThan(0.54);
  });

  it("lays the sheet where it has lain since it was looked at", () => {
    const f = sheetFigure();
    run(f, 1.35, 60, (t) => stride(f, t, 0.8));
    const mm = [3, 7, 11].flatMap((i) => f.points()[i]!.asArray().map((v) => Math.round(v * 1000)));
    expect(mm).toMatchInlineSnapshot(`
      [
        84,
        649,
        -171,
        6,
        686,
        -293,
        -110,
        754,
        -360,
      ]
    `);
  });
});

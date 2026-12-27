import { describe, expect, it } from "vitest";
import { Matrix, Vector3 } from "../src/babylon";
import { HELD } from "../src/renderer/sheet-file";
import type { SheetLegs } from "../src/renderer/sheet-legs";
import { SheetNet } from "../src/renderer/sheet-net";
import type { SheetSkin } from "../src/renderer/sheet-skin";
import { type CoatFigure, FLAPS, PLACES, coatFigure, crouch, running, seated } from "./coat-figure";

/** How the two flaps of the trial coat move (ADR-0132 E3f), with the sheets the generator wrote into its file. */

/** The parts of a net that no picture shows one by one. */
interface Inner {
  readonly legs: SheetLegs;
  readonly skin: SheetSkin;
  readonly before: Float64Array;
  took: number;
  soft: number;
  lie(much: number): void;
  pullAcross(down: boolean): void;
  cling(other: SheetNet): void;
  layOver(low: SheetNet): void;
  liftOff(other: Float64Array, n: Float64Array, f: number, i: number, by: number, mine: boolean): void;
}
const inner = (net: SheetNet): Inner => net as unknown as Inner;
const ROWS = FLAPS[0].rest[0]!.length;
const CHAINS = FLAPS[0].rest.length;
const LAST = (CHAINS - 1) * ROWS;
/** A flap as it hangs in the file, on hips that stand as there. */
const flapNet = (n: 0 | 1): SheetNet => {
  const spec = FLAPS[n];
  const net = new SheetNet(spec, spec.legs.map(() => [0, 0] as const), 1);
  net.skin.hips = 0;
  inner(net).legs.bones.set([1, 0, 0, 0, 1, 0, 0, 0, 1, ...PLACES.J_Bip_C_Hips!]);
  net.skin.lay(net.points);
  return net;
};
const vec = (p: ArrayLike<number>, i: number): Vector3 => new Vector3(p[i]!, p[i + 1]!, p[i + 2]!);
const put = (p: Float64Array, i: number, v: Vector3): void => p.set(v.asArray(), i);

/** At 30 pictures a second, as in the film. */
const FILM = 30;
const MOODS: Readonly<Record<string, (f: CoatFigure) => void>> = {
  stand: (f) => f.run(1, undefined, FILM),
  run: (f) => f.run(1.3, (t) => running(f, t), FILM),
  // The picture in which one pass out of the calf instead of three leaves the vent's hem 1.7 mm off.
  "a runner's calf behind the flap": (f) => f.run(71 / 60, (t) => running(f, t)),
  "a quick turn": (f) => {
    f.run(1, undefined, FILM);
    f.run(0.4, (t) => f.turn(t * 2.5 * Math.PI), FILM);
  },
  "after it": (f) => {
    f.run(1, undefined, FILM);
    f.run(0.4, (t) => f.turn(t * 2.5 * Math.PI), FILM);
    f.run(0.25, undefined, FILM);
  },
  "sitting down": (f) => f.run(0.35, (t) => seated(f, Math.min(1, t * 2.5)), FILM),
  seat: (f) => f.run(1.5, (t) => seated(f, Math.min(1, t * 2.5)), FILM),
  "going down on a knee": (f) => f.run(0.35, (t) => crouch(f, Math.min(1, t * 2.5)), FILM),
  crouch: (f) => f.run(1.5, (t) => crouch(f, Math.min(1, t * 2.5)), FILM),
};
/** Tenths of a millimetre of the second and the last joint of the front, the side and the vent of either flap. */
const lies = (f: CoatFigure): number[] => ([0, 1] as const).flatMap((flap) => [0, 2, 4].flatMap((c) => [1, 3].flatMap((r) => f.at(flap, c, r).asArray().map((v) => Math.round(v * 1e4)))));

/** As the last film of the trial had it (27.12), whose picture still awaits the user's word. */
const FILMED: Readonly<Record<string, readonly number[]>> = {
  "stand": [-762, 10111, -1709, -866, 7474, -1686, -2233, 10163, 348, -2229, 7527, 374, 70, 10100, 1566, 6, 7469, 1632, 747, 10109, -1736, 856, 7471, -1733, 2159, 10151, 487, 2137, 7515, 546, -225, 10096, 1432, -449, 7474, 1459],
  "run": [-756, 10120, -1604, -888, 7509, -1239, -2247, 10255, 377, -2188, 7690, 839, -138, 10181, 1921, -1028, 8053, 3183, 914, 10132, -1782, 1955, 7733, -2112, 2181, 10187, 525, 1622, 7617, 533, -214, 10105, 1828, -99, 7674, 2791],
  "a runner's calf behind the flap": [-816, 10119, -1635, -967, 7570, -965, -2258, 10291, 354, -2293, 7807, 1101, -104, 10106, 1685, -1654, 8785, 2909, 1178, 10278, -1935, 2286, 8010, -2576, 2216, 10220, 501, 1909, 7665, 48, -129, 10049, 1609, 461, 7676, 2296],
  "a quick turn": [-1149, 10298, -1447, -2358, 8222, -370, -2199, 10510, 547, -1526, 8367, 1434, -219, 10532, 2261, 980, 9018, 1366, 730, 10169, -1652, 194, 8264, -1751, 2333, 10431, 460, 2200, 8110, -681, 353, 10118, 1668, 1657, 7830, 1606],
  "after it": [-842, 10118, -1738, -1271, 7526, -1892, -2239, 10177, 374, -2150, 7547, 475, -6, 10107, 1732, -262, 7548, 2285, 775, 10114, -1725, 1657, 7663, -1655, 2160, 10175, 499, 2070, 7557, 808, -310, 10096, 1563, -400, 7525, 2099],
  "sitting down": [-1484, 6909, -1981, -2443, 4643, -2494, -2236, 6421, 325, -2198, 3933, -171, -30, 6256, 1661, 18, 5155, -76, 1484, 6894, -1975, 2463, 4618, -2490, 2150, 6379, 492, 2037, 3895, 17, -329, 6295, 1488, -424, 5159, -193],
  "seat": [-1523, 6736, -1908, -2372, 4489, -2542, -2233, 6067, 342, -1910, 3740, -298, -39, 5902, 1698, 237, 4803, -114, 1522, 6708, -1915, 2389, 4453, -2527, 2144, 6035, 498, 1681, 3722, -149, -247, 5972, 1568, -603, 4956, -139],
  "going down on a knee": [-1471, 6581, -1978, -2471, 4313, -2483, -2260, 6156, 334, -1997, 3649, -139, -56, 5980, 1671, -139, 3417, 1479, 775, 5986, -1746, 1109, 3375, -1840, 2156, 6067, 489, 2152, 3475, 605, -353, 6033, 1488, -522, 3525, 1098],
  "crouch": [-1508, 6365, -1960, -2340, 4091, -2389, -2251, 5765, 335, -2223, 3201, -109, -43, 5594, 1618, -325, 3107, 1371, 762, 5608, -1758, 911, 2972, -1774, 2145, 5650, 484, 2163, 3084, 533, -349, 5667, 1460, -518, 3119, 1152],
};

describe("the coat's flaps", () => {
  it.each(Object.keys(MOODS))("lie where the last film had them: %s", (mood) => {
    const f = coatFigure();
    MOODS[mood]!(f);
    const now = lies(f);
    // A tenth of a millimetre is what rounding leaves.
    expect(Math.max(...now.map((v, i) => Math.abs(v - FILMED[mood]![i]!)))).toBeLessThanOrEqual(1);
  });

  it("move the same at 30 pictures a second as at 60", () => {
    const [half, whole] = [30, 60].map((fps) => {
      const f = coatFigure();
      f.run(1 / fps, undefined, fps);
      f.run(1.2, (t) => {
        running(f, t);
        f.turn(2 * Math.sin(3 * t));
      }, fps);
      return lies(f);
    });
    expect(Math.max(...half!.map((v, i) => Math.abs(v - whole![i]!)))).toBeLessThanOrEqual(1);
  });
});

describe("a flap on a thigh raised alone", () => {
  /** Metres over the belt and out from it, for point `r` of chain `c` of what is shown. */
  const over = (net: SheetNet, c: number, r: number): number => net.shown[(c * ROWS + r) * 3 + 1]! - net.shown[(c * ROWS + HELD - 1) * 3 + 1]!;
  const outward = (net: SheetNet, c: number): Vector3 => {
    const way = vec(net.shown, (c * ROWS + HELD - 1) * 3).subtract(new Vector3(...PLACES.J_Bip_C_Hips!));
    way.y = 0;
    return way.normalize();
  };
  const lifted = (by: (c: number, r: number) => number, much = 1): number[][] => {
    const net = flapNet(0);
    for (let c = 0; c < CHAINS; c++) for (let r = HELD; r < ROWS; r++) net.shown[(c * ROWS + r) * 3 + 1] = net.shown[(c * ROWS + HELD - 1) * 3 + 1]! + by(c, r);
    inner(net).lie(much);
    return Array.from({ length: CHAINS }, (_, c) => Array.from({ length: ROWS - HELD }, (_, r) => Math.round(over(net, c, r + HELD) * 1e4) / 10));
  };

  it("lies at most 5 mm over the belt, and its front edge 7 mm under the belt and 28 further down", () => {
    const [edge, rest] = [[7, 28, 28, 28], [5, 5, 5, 5]];
    expect(lifted(() => 0.2)).toEqual([edge, rest, rest, rest, rest]);
    // What lies a millimetre under each stays, what lies one over it comes down to it.
    const at = (c: number, r: number): number => (c > 0 ? 0.005 : r > HELD ? 0.028 : 0.007);
    expect(lifted((c, r) => at(c, r) - 0.001)).toEqual([[6, 27, 27, 27], ...Array.from({ length: 4 }, () => [4, 4, 4, 4])]);
    expect(lifted((c, r) => at(c, r) + 0.001)).toEqual([edge, rest, rest, rest, rest]);
    // Half raised, half of the way; hanging, none.
    expect(lifted(() => 0.025, 0.5)[2]).toEqual([15, 15, 15, 15]);
    expect(lifted(() => 0.025, 0)[2]).toEqual([25, 25, 25, 25]);
  });

  it("stands at least 3 cm out before the belt from the front to the side, and not behind it at the back", () => {
    const stands = (by: number): number[] => {
      const net = flapNet(0);
      for (let c = 0; c < CHAINS; c++) {
        const belt = (c * ROWS + HELD - 1) * 3;
        put(net.shown, belt + 3, vec(net.shown, belt).add(outward(net, c).scale(by)).add(new Vector3(0, -0.05, 0)));
      }
      inner(net).lie(1);
      return Array.from({ length: CHAINS }, (_, c) => {
        const belt = (c * ROWS + HELD - 1) * 3;
        return 0 + Math.round(Vector3.Dot(vec(net.shown, belt + 3).subtract(vec(net.shown, belt)), outward(net, c)) * 1e4) / 10;
      });
    };
    expect(stands(-0.02)).toEqual([30, 30, 30, 0, 0]);
    expect(stands(0.029)).toEqual([30, 30, 30, 29, 29]);
    expect(stands(0.031)).toEqual([31, 31, 31, 31, 31]);
  });

  it("in a whole crouch keeps its corner within a centimetre of the belt, and its light on the side it looked to on the hips", () => {
    const f = coatFigure();
    /** The way the cloth's light looks at joint `r` of chain `c`, in the figure's frame: the third row of what the skin takes from the node. */
    const light = (c: number, r: number): Vector3 => {
      const m = f.node(FLAPS[0].joints[c]![r]!).computeWorldMatrix(true).multiply(Matrix.Invert(f.root.computeWorldMatrix(true)));
      return Vector3.TransformNormal(new Vector3(0, 0, 1), m).normalize();
    };
    f.run(1);
    const before = [0, 1, 2].map((c) => light(c, 0));
    const angle = (a: Vector3, b: Vector3): number => (Math.acos(Math.min(1, Vector3.Dot(a, b))) * 180) / Math.PI;
    let corner = -1;
    f.run(1.5, (t) => {
      if (t > 0.02) corner = Math.max(corner, f.at(0, 0, 1).y - f.at(0, 0, 0).y);
      crouch(f, Math.min(1, t * 2));
    });
    expect(corner).toBeLessThan(0.01);
    // The ink draws an edge from some 49 degrees on: the cloth itself is folded by 81 there, its light by 39.
    const cloth = new Vector3(0, 0, 1).applyRotationQuaternion(f.node(FLAPS[0].joints[0]![0]!).rotationQuaternion!);
    expect(angle(cloth, before[0]!)).toBeGreaterThan(70);
    for (const c of [0, 1, 2]) expect(angle(light(c, 0), before[c]!)).toBeLessThan(42);
  });
});

describe("the two flaps at the vent", () => {
  /** Millimetres by which a pass draws the left flap's edge back when it is `gap` metres from its place beside the other's and slips off at `slips` m/s, in a step of `step` seconds; then how much of it becomes speed. */
  const drawn = (gap: number, slips = 0, step = 1 / 60): [number, number] => {
    const [low, high] = [flapNet(0), flapNet(1)];
    inner(low).took = step;
    const across = new Vector3();
    const i = (LAST + HELD + 1) * 3;
    const o = [0, 0, 0];
    const lap = low.skin.across(LAST + HELD + 1, ...(vec(low.points, i).subtract(vec(high.points, i)).asArray() as [number, number, number]), o as unknown as Float64Array);
    across.set(o[0]!, o[1]!, o[2]!).scaleInPlace(-Math.sign(lap));
    const { before } = inner(low);
    put(low.points, i, vec(low.points, i).add(across.scale(gap)));
    put(before, i, vec(low.points, i));
    // The other's edge goes along the cloth, down.
    const down = vec(low.skin.frames, (LAST + HELD + 1) * 12 + 3);
    put(inner(high).before, i, vec(high.points, i).add(down.scale(slips * step)));
    const [was, late] = [vec(low.points, i), vec(before, i)];
    inner(low).cling(high);
    const by = Vector3.Dot(was.subtract(vec(low.points, i)), across) * 1000;
    return [by, by - Vector3.Dot(late.subtract(vec(before, i)), across) * 1000];
  };

  it("draw together by 0.22 of the gap, less the further they are apart, and not at all from half a metre on", () => {
    // Turned the other way about, over each other, nothing holds them.
    expect(drawn(-0.02)[0]).toBe(0);
    for (const gap of [0.05, 0.1, 0.25]) {
      const [by, speed] = drawn(gap);
      expect(by).toBeCloseTo(gap * 220 * (1 - gap / 0.5) ** 2, 1);
      // Three tenths of it are speed.
      expect(speed / by).toBeCloseTo(0.3, 6);
    }
    expect(drawn(0.49)[0]).toBeGreaterThan(0);
    expect(drawn(0.51)[0]).toBe(0);
  });

  // 145 pictures a second take one step each, 45 two of a ninetieth: a way of the same length is another speed there.
  it.each([60, 90, 145])("let go of each other when one slips off at more than 1.2 m/s, in steps of 1/%i s", (steps) => {
    const whole = drawn(0.1, 0, 1 / steps)[0];
    expect(drawn(0.1, 0.6, 1 / steps)[0] / whole).toBeCloseTo(0.5, 6);
    expect(drawn(0.1, 1.19, 1 / steps)[0]).toBeGreaterThan(0);
    expect(drawn(0.1, 1.21, 1 / steps)[0]).toBe(0);
  });

  /** Millimetres the right flap's edge stands off the left one's after it was put `off` metres off it, `beside` metres past it down the cloth and `along` it by a share of the way to the next chain. */
  const lapped = (off: number, beside = 0, along = 0): number => {
    const [low, high] = [flapNet(0), flapNet(1)];
    const row = LAST + HELD + 1;
    const i = row * 3;
    const n = vec(low.skin.frames, row * 12 + 6);
    const way = vec(low.points, i - ROWS * 3).subtract(vec(low.points, i));
    const square = Vector3.Cross(n, way).normalize();
    const place = vec(low.points, i).add(way.scale(along)).add(square.scale(beside));
    put(high.points, i, place.add(n.scale(off)));
    inner(high).liftOff(low.points, low.skin.frames, row * 12 + 6, i, FLAPS[1].loose!.over!.by, true);
    return Math.round(Vector3.Dot(vec(high.points, i).subtract(place), n) * 1e4) / 10;
  };

  it("lap a centimetre apart: the edge is brought back from up to 7 cm behind and 6 beside the other, further off it hangs free", () => {
    expect([0.009, 0, -0.02, -0.068].map((off) => lapped(off))).toEqual([10, 10, 10, 10].map((v) => expect.closeTo(v, 0)));
    expect([0.011, -0.073].map((off) => lapped(off))).toEqual([11, -73]);
    expect(lapped(0, 0.059)).toBeCloseTo(10, 0);
    expect(lapped(0, 0.061)).toBe(0);
    // Past the edge by a fifth of the way to the next chain, and as far as that one.
    expect([-0.19, 0.5, 0.98].map((along) => lapped(0, 0, along))).toEqual([10, 10, 10].map((v) => expect.closeTo(v, 0)));
    expect([-0.21, 1.02].map((along) => lapped(0, 0, along))).toEqual([0, 0]);
  });

  it("lap also where the lower edge meets the upper one between its chains: both of them go, the line by a centimetre", () => {
    const [low, high] = [flapNet(0), flapNet(1)];
    const row = LAST + HELD + 1;
    const i = row * 3;
    const j = i - ROWS * 3;
    const n = vec(low.skin.frames, row * 12 + 6);
    const way = new Vector3(0.1, 0, 0).subtract(n.scale(0.1 * n.x));
    // The lower edge lies on the middle of the upper sheet's line.
    put(high.points, i, vec(low.points, i).subtract(way));
    put(high.points, j, vec(low.points, i).add(way));
    const was = [i, j].map((k) => vec(high.points, k));
    inner(high).layOver(low);
    const by = [i, j].map((k, e) => Vector3.Dot(vec(high.points, k).subtract(was[e]!), n));
    expect((by[0]! + by[1]!) / 2).toBeCloseTo(0.01, 3);
    expect(Math.min(...by)).toBeGreaterThan(0.003);
  });

  it("hang closed when he stands, and close again after a quick turn that opened them", () => {
    const f = coatFigure();
    /** How far the hem of the vent stands open (m): the left edge past the right one. */
    const open = (): number => Vector3.Distance(f.at(0, 4, 3), f.at(1, 4, 3));
    f.run(1);
    const closed = open();
    let widest = 0;
    f.run(0.4, (t) => {
      f.turn(t * 2.5 * Math.PI);
      widest = Math.max(widest, open());
    });
    expect(widest).toBeGreaterThan(closed + 0.05);
    f.run(0.6);
    expect(open()).toBeLessThan(closed + 0.005);
  });
});

describe("a coat's cloth", () => {
  it("gets deeper folds where it is drawn together and shallower where it is taut, 0.6 to 1.7 times as deep", () => {
    const deep = (size: number): number => {
      const net = flapNet(0);
      net.skin.lay(Float64Array.from(net.points, (v) => v * size));
      return net.skin.frames[(2 * ROWS + HELD) * 12 + 11]!;
    };
    expect(deep(1)).toBeCloseTo(1, 6);
    expect(deep(0.94)).toBeCloseTo(1.206, 3);
    expect(deep(0.76)).toBeCloseTo(1.679, 3);
    expect(deep(0.74)).toBe(1.7);
    expect(deep(1.08)).toBeCloseTo(0.628, 3);
    expect(deep(1.09)).toBe(0.6);
  });

  it("is drawn with these folds: as deep as at rest when he stands, deeper and shallower in a turn", () => {
    const f = coatFigure();
    const depths = (): number[] => FLAPS.flatMap((s) => s.joints.flat()).map((n) => f.node(n).scaling.z / 2);
    f.run(1);
    f.run(0.4, (t) => f.turn(t * 2.5 * Math.PI));
    expect(Math.max(...depths())).toBeGreaterThan(1.2);
    expect(Math.min(...depths())).toBeLessThan(0.9);
  });

  it("folds twice as tight over the edge of a seat", () => {
    /** The least share of its width between two chains to which cloth pushed together to a fifth is let go. */
    const tight = (seated: number): number => {
      const net = flapNet(0);
      const all = inner(net);
      for (let c = 0; c < CHAINS; c++) for (let r = HELD; r < ROWS; r++) for (const k of [0, 2]) net.points[(c * ROWS + r) * 3 + k]! *= 0.2;
      all.legs.seated = seated;
      all.soft = 0; // nothing but the tightest fold
      for (let i = 0; i < 60; i++) all.pullAcross(i % 2 === 0);
      const wide = (p: ArrayLike<number>, c: number): number => Vector3.Distance(vec(p, (c * ROWS + 4) * 3), vec(p, ((c + 1) * ROWS + 4) * 3));
      const rest = FLAPS[0].rest.flat(2);
      return Math.min(...[0, 1, 2, 3].map((c) => wide(net.points, c) / wide(rest, c)));
    };
    expect(tight(0)).toBeCloseTo(0.707, 2);
    expect(tight(1)).toBeCloseTo(0.326, 2);
  });

  it("turns its light three fifths of the way back to where it looked on the hips", () => {
    const { skin, points } = flapNet(0);
    const row = 2 * ROWS + HELD;
    const own = vec(skin.frames, row * 12 + 6);
    const [c, s] = [Math.cos(0.4), Math.sin(0.4)];
    for (const [sign, m] of [[1, [c, 0, -s, 0, 1, 0, s, 0, c]], [-1, [c, 0, s, 0, 1, 0, -s, 0, c]]] as const) {
      const faced = vec(skin.faced(row, [...m, 0, 0, 0]), 6);
      const turned = Math.atan2(Vector3.Cross(own, faced).y, Vector3.Dot(own, faced));
      // The chain hangs all but upright: the sine of the hips' turn, 0.389.
      expect(turned * sign).toBeCloseTo(0.6 * s, 2);
    }
    expect(vec(skin.faced(row, [1, 0, 0, 0, 1, 0, 0, 0, 1]), 6).subtract(own).length()).toBeLessThan(1e-6);
    void points;
  });

  it.each([60, 90, 145])("loses speed to still air the faster it goes, a coat 4 a second for each m/s, in steps of 1/%i s", (steps) => {
    /** The share of its speed that is left to a point after a step, thrown sideways at `speed`. */
    const left = (speed: number): number => {
      const spec = FLAPS[0];
      const far = { ...spec, legs: spec.legs.map((l) => ({ ...l, from: [9, 0, 0] as const, to: [9, 1, 0] as const, bent: { ...l.bent, from: [9, 0, 0] as const, to: [9, 1, 0] as const } })) };
      const net = new SheetNet(far, far.legs.map(() => [0, 0] as const), 1);
      const all = inner(net) as Inner & { slowed(h: number): void };
      all.took = 1 / steps;
      for (let i = 0; i < net.points.length; i += 3) all.before[i] = net.points[i]! - speed / steps;
      all.slowed(1 / steps);
      return ((net.points[30]! - all.before[30]!) * steps) / speed;
    };
    expect(left(1)).toBeCloseTo(Math.exp(-4 / steps), 6);
    expect(left(3)).toBeCloseTo(Math.exp(-12 / steps), 6);
  });
});

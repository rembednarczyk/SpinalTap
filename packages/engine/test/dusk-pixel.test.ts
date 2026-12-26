import { describe, expect, it } from "vitest";
import { DOOR_MARK, DUSK, DUSK_LOOK, MONUMENT_MARK } from "../src/npr/dusk-look";
import { INK_MARK, INK_READ, PAINTED_INK } from "../src/npr/painted-ink";
import { ROOMS } from "../src/npr/toon-rooms";
import { wallMeta } from "../src/renderer/mapcity/facade-frame";
import { type ToonPixel, toonPixel } from "./toon-pixel";

/** Whole pixels of the toon shader in the dusk look (ADR-0143 P1b, `?look=mrok`): who takes the dark, who takes the rim, what the wet ground shows. */

const NIGHT = [1, 0, 0, 0];
const DAY = [0, 1, 0, 0];
const luma = (c: readonly number[]): number => 0.299 * c[0]! + 0.587 * c[1]! + 0.114 * c[2]!;
const pixel = (defines: readonly string[], w: ToonPixel["with"], probe?: readonly number[]): number[] => toonPixel({ defines, with: w, ...(probe ? { probe } : {}) });
/** The same pixel in the look and in the player's game. */
const both = (defines: readonly string[], w: ToonPixel["with"], probe?: readonly number[]) => ({ now: pixel([...defines, DUSK], { duskNow: NIGHT, ...w }, probe), today: pixel(defines, w, probe) });

describe("a character in the dusk", () => {
  const FIGURE = { fill: 0.6, baseColor: [0.2, 0.2, 0.25] };
  /** Turned this far from the eye (0 to it .. 1 square to it), some metres off. */
  const turned = (t: number, dist = 5) => ({ vNormal: [Math.sqrt(1 - (1 - t) ** 2), 0, 1 - t], cameraPosition: [0, 1, dist] });

  it("keeps the light the city round it loses", () => {
    const { now, today } = both([], FIGURE);
    expect(now).toEqual(today);
    const wall = both([], { baseColor: [0.2, 0.2, 0.25] });
    expect(luma(wall.now)).toBeLessThan(0.85 * luma(wall.today));
  });

  it("has a rim of its district's colour, painted and not added, where a wall turned as far has none", () => {
    const edge = both([], { ...FIGURE, ...turned(0.8) });
    const tint = [1, 0.54, 0.84];
    // Today's rim is the white of the preset over the light; in the dark the edge is the district's pink, no brighter than its limit.
    for (const i of [0, 1, 2]) expect(edge.now[i]!).toBeCloseTo(Math.max(tint[i]! * 0.5, 0), 1);
    expect(edge.now[1]! / edge.now[0]!).toBeLessThan(0.7);
    const wall = both([], { ...turned(0.8), baseColor: [0.05, 0.05, 0.06], rimStrength: 0 });
    expect(luma(wall.now)).toBeLessThan(0.1);
    // Under a roof there is today's.
    expect(pixel([DUSK], { ...FIGURE, ...turned(0.8), duskNow: [0, 0, 0, 0] })).toEqual(edge.today);
  });

  it("has its rim wider and brighter from 15 m than from 5", () => {
    const rim = (t: number, dist: number) => pixel([DUSK], { ...FIGURE, ...turned(t, dist), duskNow: NIGHT });
    // The edge half turned from the eye: cloth from close by, the rim from afar.
    expect(rim(0.5, 5)[0]!).toBeLessThan(0.25);
    expect(rim(0.5, 15)[0]!).toBeGreaterThan(0.5);
    expect(rim(0.8, 15)[0]! / rim(0.8, 5)[0]!).toBeCloseTo(DUSK_LOOK.rim.light[1] / DUSK_LOOK.rim.light[0], 1);
  });
});

describe("what keeps its light in the dusk", () => {
  const roof = (mark: number) => ({ vUV2: [0, 16 + mark], vNormal: [0, 1, 0], sunDir: [0, 1, 0], cameraPosition: [0, 9, 5], baseColor: [0.8, 0.7, 0.75] });

  it("leaves a monument's pale paint alone and takes a house's down", () => {
    const [monument, house] = [both(["FACADE"], roof(MONUMENT_MARK)), both(["FACADE"], roof(0))];
    // Today's pixel knows no mark, so it is painted without one.
    expect(monument.now).toEqual(house.today);
    expect(luma(house.now)).toBeLessThan(0.4 * luma(house.today));
  });

  it("greys a monument by day as the houses round it: the floodlight is the night's", () => {
    const [monument, house] = [roof(MONUMENT_MARK), roof(0)].map((w) => pixel(["FACADE", DUSK], { ...w, duskNow: DAY }));
    expect(monument).toEqual(house);
    expect(luma(house!)).toBeLessThan(0.95 * luma(pixel(["FACADE"], roof(0))));
  });

  it("draws the doors, and the monuments from afar, in the characters' firm line", () => {
    const mark = (defines: readonly string[], w: ToonPixel["with"], look = true) => pixel([...defines, PAINTED_INK, ...(look ? [DUSK] : [])], { duskNow: NIGHT, ...w })[3];
    const door = (alpha: number, look?: boolean) => mark(["VERTEXCOLOR"], { vColor: [1, 1, 1, alpha] }, look);
    expect([door(DOOR_MARK), door(1), door(0.66), door(DOOR_MARK, false)]).toEqual([INK_MARK.firm, 1, 1, 1]);
    // A pane's own mark for the brush (P1d-1) is the world to the ink.
    const asInk = (alpha: number) => (alpha > INK_READ.world ? 1 : alpha);
    const from = (dist: number, style: number) => asInk(mark(["FACADE"], { vUV2: wallMeta(3.2, 3, style, 0.4), cameraPosition: [0, 1, dist] })!);
    // From 24 m on the painted line is thinner than theirs, and the helmet of Brama Krakowska is seen from 35.
    expect([from(20, 1 + MONUMENT_MARK), from(28, 1 + MONUMENT_MARK), from(28, 1)]).toEqual([1, INK_MARK.firm, 1]);
    expect(mark([], { fill: 0.6 })).toBe(INK_MARK.figure);
    // The alpha of the city kit is its glow, whatever a door's is.
    expect(mark(["VERTEXCOLOR", "TEXTURE", "CITYKIT"], { vColor: [1, 1, 1, DOOR_MARK] })).not.toBe(INK_MARK.firm);
  });
});

describe("a wall by the light in the dusk", () => {
  it("is of its district's air where no light falls", () => {
    const dark = (fogColor: readonly number[]) => pixel([DUSK], { duskNow: NIGHT, baseColor: [0.12, 0.12, 0.12], ambientColor: [0.3, 0.3, 0.3], sunColor: [0, 0, 0], rimStrength: 0, fogColor });
    const [teal, amber] = [dark([0.05, 0.12, 0.13]), dark([0.14, 0.1, 0.05])];
    expect(teal[2]! / teal[0]!).toBeGreaterThan((1.1 * amber[2]!) / amber[0]!);
  });

  const wall = (style: number, x: number, y: number) => ({ vUV: [x, y], vUV2: wallMeta(3.2, 3, style, 0.3), vWorldPos: [x, y, 0], cameraPosition: [x, y, 5], rimStrength: 0 });
  /** What a lamp 9 m strong adds to a wall it stands `off` metres from, at the height `y`. */
  const lamp = (y: number, off: number, over: ToonPixel["with"] = {}, defines = ["FACADE"]) => {
    const [on, out] = [1, 0].map((pointCount) => both(defines, { ...wall(1, 0.05, y), pointPos: [[0.05, y, off, 9]], pointColor: [[1, 0.8, 0.5, 1]], pointClip: [[-100, -100, 100, 100]], pointClipY: [[-100, 100]], pointCount, ...over }));
    return { now: luma(on!.now) - luma(out!.now), today: luma(on!.today) - luma(out!.today) };
  };
  const [STREET, HIGH] = [1, 11.1];

  it("goes dark up high by a lamp too, where the lamp lit it as the street", () => {
    const [street, high] = [lamp(STREET, 2), lamp(HIGH, 2)];
    expect(high.today / street.today).toBeCloseTo(1, 1);
    // 0.39 on the ground floor to 0.15 on the third: some light is left there, and it is no light of the street.
    expect(street.now).toBeGreaterThan(0.35);
    expect(street.now).toBeLessThan(0.44);
    expect(high.now).toBeGreaterThan(0.12);
    expect(high.now).toBeLessThan(0.19);
  });

  it("has the lamp's pool drawn in: whole at 3 m, a band down at 4, where it was whole", () => {
    const at = [3, 4].map((off) => lamp(STREET, off));
    expect(at[1]!.today).toBeCloseTo(at[0]!.today, 9);
    expect(at[0]!.now).toBeCloseTo(lamp(STREET, 2).now, 9);
    // 0.39 to 0.22: the next band, and not the dark.
    expect(at[1]!.now).toBeGreaterThan(0.18);
    expect(at[1]!.now).toBeLessThan(0.26);
    // It is not the reach of the lamp that ends: the band after it lies on the wall 7 m off.
    expect(lamp(STREET, 7).now).toBeGreaterThan(0.1);
  });

  it("is lit by a lamp as today under a roof, and so is a character in the street", () => {
    for (const off of [2, 4]) {
      const [roofed, figure] = [lamp(HIGH, off, { duskNow: [0, 0, 0, 0] }), lamp(HIGH, off, { fill: 0.6 }, [])];
      expect(roofed.now).toBeCloseTo(roofed.today, 9);
      expect(figure.now).toBeCloseTo(figure.today, 9);
      expect(figure.now).toBeGreaterThan(0.1);
    }
  });

  it("leaves the street, and what stands in it, the light of the street and not of the upper floors", () => {
    // The street keeps 0.78 of the sky's light and the floors over it 0.3; in both a cold tone goes over the rest.
    for (const defines of [[], ["MAP_GROUND"]]) {
      const { now, today } = both(defines, { baseColor: [0.2, 0.2, 0.25], vNormal: [0, 1, 0], sunDir: [0, 1, 0], cameraPosition: [0, 5, 5], rimStrength: 0, wetness: 0 });
      expect(luma(now) / luma(today)).toBeGreaterThan(0.6);
      expect(luma(now) / luma(today)).toBeLessThan(0.9);
    }
  });

  it("keeps the edge of the sky's light down the street, which a character has painted instead", () => {
    // Seen as the walls further down every street are: along them, and here half from the front.
    const seen = (y: number, dot: number, moonlit: boolean, over: ToonPixel["with"] = {}) =>
      255 * luma(pixel(["FACADE", DUSK], { ...wall(1, 0.05, y), duskNow: NIGHT, rimStrength: 0.08, rimColor: [0.56, 0.7, 0.79], baseColor: [0.4, 0.38, 0.4], sunDir: [0, 0, moonlit ? 1 : -1], cameraPosition: [0.05 + 12 * Math.sqrt(1 - dot * dot), y, 12 * dot], ...over }));
    for (const y of [STREET, 5, HIGH]) for (const [moonlit, from, to] of [[true, 11, 17], [false, 3.5, 6.5]] as const) {
      const edge = seen(y, 0.3, moonlit) - seen(y, 0.6, moonlit);
      // 14 levels in the moonlight and 5 in the shade.
      expect(edge).toBeGreaterThan(from);
      expect(edge).toBeLessThan(to);
      expect(seen(y, 0.3, moonlit, { rimStrength: 0 })).toBeCloseTo(seen(y, 0.6, moonlit), 0);
    }
  });

  it("loses a little more of the sun than of the sky's light by day", () => {
    const left = (light: ToonPixel["with"]) => { const { now, today } = both(["FACADE"], { ...wall(1, 0.05, STREET), duskNow: DAY, ...light }); return luma(now) / luma(today); };
    expect(left({ sunColor: [0.6, 0.6, 0.6], ambientColor: [0, 0, 0] })).toBeCloseTo(0.625, 2);
    expect(left({ sunColor: [0, 0, 0], ambientColor: [0.6, 0.6, 0.6] })).toBeCloseTo(0.652, 2);
  });

  /** The wall over fifteen metres of a house's front, on average, with the shops below (style 9) or homes (1). */
  const over = (style: number, y: number, dusk = NIGHT) => {
    const row = Array.from({ length: 30 }, (_, i) => luma(pixel(["FACADE", DUSK], { ...wall(style, i / 2, y), duskNow: dusk })));
    return row.reduce((a, b) => a + b) / row.length;
  };

  it("takes the light of the shop fronts under it, for a storey and not on the whole house", () => {
    // 0.31 over the shops, 0.16 with none of their light.
    expect(over(9, 4.3)).toBeGreaterThan(0.25);
    expect(over(9, 4.3)).toBeLessThan(0.37);
    expect(over(9, 4.3)).toBeGreaterThan(1.6 * over(1, 4.3));
    expect(over(9, 11.1)).toBeCloseTo(over(1, 11.1), 2);
    // By day the shops throw none, and it never lies on a ledge that looks up.
    const at = (style: number, w: ToonPixel["with"]) => luma(pixel(["FACADE", DUSK], { ...wall(style, 6, 4.3), duskNow: NIGHT, ...w }));
    const ledge = { vNormal: [0, 1, 0], cameraPosition: [6, 6, 5] };
    expect(at(9, {})).toBeGreaterThan(1.5 * at(1, {}));
    for (const w of [{ selfLit: 0.5 }, ledge]) expect(at(9, w)).toBeCloseTo(at(1, w), 9);
    // Under a roof the wall out in the street has today's glow at its foot, and none of the shops'.
    const seen = both(["FACADE"], { ...wall(9, 6, 4.3), duskNow: [0, 0, 0, 0] });
    expect(luma(seen.now)).toBeCloseTo(luma(seen.today), 9);
  });
});

describe("the panes in the dusk", () => {
  /** The panes of a row of homes, the eye 6 m off. */
  const panes = (defines: readonly string[], w: ToonPixel["with"], homes = 60, y = 5.6) => Array.from({ length: homes }, (_, c) => {
    const at = [c * 3 + 1.2, y];
    return pixel(defines, { vUV: at, vUV2: wallMeta(3.2, 3, 1, 0.41), vWorldPos: [at[0]!, y, 0], cameraPosition: [at[0]!, y, 6], ...w });
  });

  it("are dark holes by day but for the lit ones", () => {
    const byDay = (look: boolean) => panes(["FACADE", ...(look ? [DUSK] : [])], { duskNow: DAY, selfLit: 1, baseColor: [0.3, 0.3, 0.3] }).map(luma);
    const [now, today] = [byDay(true), byDay(false)];
    const lit = today.map((l) => l > 0.4);
    expect(lit.filter(Boolean).length).toBeGreaterThan(5);
    now.forEach((l, i) => (lit[i] ? expect(l).toBeGreaterThan(0.95 * today[i]!) : expect(l).toBeLessThan(0.5 * today[i]!)));
  });

  it.each([["painted on them", []], ["behind them", [ROOMS]]] as const)("have curtains and failing lamps in the rooms %s", (_, how) => {
    const rooms = (dusk: readonly number[]) => panes(["FACADE", ...how, DUSK], { duskNow: dusk }, 300).map(luma);
    // The same homes are lit at every moment of the night; the clock moves the light of some of them.
    const [still, first, later] = [rooms([1, 0, 0, 3]), rooms([1, 0, 1, 0.8]), rooms([1, 0, 1, 2.3])];
    const moved = first.filter((l, i) => Math.abs(l - later[i]!) > 0.004).length;
    expect(moved).toBeGreaterThan(0);
    expect(moved).toBeLessThan(20);
    expect(rooms([1, 0, 0, 9])).toEqual(still);
  });

  it.each([["painted on them", []], ["behind them", [ROOMS]]] as const)("have no failing lamps from afar in the rooms %s", (_, how) => {
    /** How far the lamps dip between two moments, seen from `dist`: of each home. */
    const dips = (dist: number) => {
      const row = (at: number) => Array.from({ length: 300 }, (_, c) => { const x = c * 3 + 1.2; return luma(pixel(["FACADE", ...how, DUSK], { duskNow: [1, 0, 1, at], vUV: [x, 5.6], vUV2: wallMeta(3.2, 3, 1, 0.41), vWorldPos: [x, 5.6, 0], cameraPosition: [x, 5.6, dist] })); });
      const [first, later] = [row(0.8), row(2.3)];
      return first.map((l, i) => Math.abs(l - later[i]!)).filter((d) => d > 0.004);
    };
    const [near, late, far] = [dips(30), dips(54), dips(70)];
    // Two or three homes of 300 from over the street; a pane is a pixel from 70 m, and a wall of them would sparkle.
    expect(near.length).toBeGreaterThan(0);
    expect(near.length).toBeLessThan(8);
    // A fifth of the dip is left at 54 m; the rooms, which fade over into the flat panes to 64 m, would keep a third.
    expect(Math.max(...late) / Math.max(...near)).toBeGreaterThan(0.12);
    expect(Math.max(...late) / Math.max(...near)).toBeLessThan(0.28);
    expect(far).toEqual([]);
  });

  it.each([["painted on them", []], ["behind them", [ROOMS]]] as const)("have other curtains on every floor and in every house in the rooms %s", (_, how) => {
    /** Of each home: whether its curtains are drawn, `null` with no light in it. */
    const drawn = (y: number, seed: number) => {
      const [now, today] = [1, 0].map((dusk) => Array.from({ length: 200 }, (_, c) => { const x = c * 3 + 1.2; return luma(pixel(["FACADE", ...how, DUSK], { duskNow: [dusk, 0, 0, 0], vUV: [x, y], vUV2: wallMeta(3.2, 3, 1, seed), vWorldPos: [x, y, 0], cameraPosition: [x, y, 6] })); }));
      return now!.map((l, c) => { const left = l / today![c]!; return today![c]! < 0.2 || left < 0.2 ? null : left < 0.6; });
    };
    const home = drawn(5.6, 0.41);
    for (const other of [drawn(8.8, 0.41), drawn(5.6, 0.7)]) {
      const lit = home.map((h, c) => [h, other[c]!]).filter(([a, b]) => a !== null && b !== null);
      expect(lit.length).toBeGreaterThan(8);
      expect(lit.filter(([a, b]) => a !== b).length).toBeGreaterThan(1);
    }
  });

  it("leave the shop fronts their steady light: the failing lamps are the homes'", () => {
    const fronts = (at: number) => panes(["FACADE", ROOMS, DUSK], { duskNow: [1, 0, 1, at], vUV2: wallMeta(3.2, 3, 9, 0.41) }, 300, 1.8).map(luma);
    const first = fronts(0.8);
    expect(first.filter((l) => l > 0.3).length).toBeGreaterThan(50);
    expect(fronts(2.3)).toEqual(first);
  });
});

describe("the wet ground in the dusk", () => {
  /** A puddle seen from 12 m off at the eye's height, under a probe that holds one colour all round. */
  const GROUND = ["MAP_GROUND", "WATER_MASK", "ENV_REFLECT"];
  const puddle = { vNormal: [0, 1, 0], vWorldPos: [3.3, 0, 0.4], cameraPosition: [3.3, 1.6, 12], vUV2: [0, 0], vWater: [0, 1], baseColor: [0.3, 0.3, 0.32] };
  const water = (probe: readonly number[]) => both(GROUND, puddle, probe);

  it("has puddles no brighter than they were without the look, whose sky glows more", () => {
    const [was, now] = [(v: number) => luma(water([0.8 * v, 0.72 * v, v]).today), (v: number) => luma(pixel([...GROUND, DUSK], { ...puddle, duskNow: NIGHT }, [0.8, 0.72, 1].map((c) => c * v * DUSK_LOOK.sky.glow)))];
    for (const v of [0.3, 0.36, 0.45, 0.6]) expect(now(v)).toBeLessThan(was(v));
    // Under a black sky theirs were as black; now a sheen, darker than the least light the sky ever lay on them.
    expect(now(0.2)).toBeLessThan(was(0.3));
    // It is standing water at all: the probe shows in it.
    expect(luma(water([0.8, 0.72, 1]).now)).toBeGreaterThan(1.5 * luma(water([0, 0, 0]).now));
  });

  it("keeps the colour of a neon in them, which the dark of the paint does not grey", () => {
    const sat = (c: readonly number[]) => 1 - Math.min(...c.slice(0, 3)) / Math.max(...c.slice(0, 3));
    const { now, today } = water([0.05, 0.75, 0.8]);
    expect(sat(now)).toBeGreaterThan(sat(today));
    expect(sat(now)).toBeGreaterThan(0.6);
    expect(now[2]!).toBeGreaterThan(today[2]!);
  });

  it("shows the sky in them as a sheen of the district's colour, which was grey", () => {
    const grey = [0.6, 0.6, 0.6];
    const lit = (look: boolean) => {
      const over = (envStrength: number) => pixel([...GROUND, ...(look ? [DUSK] : [])], { ...puddle, duskNow: NIGHT, envStrength }, grey);
      const [on, off] = [over(1), over(0)];
      return [0, 1, 2].map((i) => on[i]! - off[i]!);
    };
    const [now, today] = [lit(true), lit(false)];
    expect(today[0]! / today[1]!).toBeCloseTo(1, 1);
    // The pink of the probe pixel's district: 1 to 0.54.
    expect(now[0]! / now[1]!).toBeGreaterThan(1.25);
    expect(now[0]! / now[1]!).toBeLessThan(1.85);
  });

  it("shows the lamps' streaks brighter, in the lamps' own colour", () => {
    const lamp = { streakLamp: [[3.3, 5, -12, 0.3]], streakColor: [[0.4, 0.3, 0.1]], streakCount: 1, envStrength: 0 };
    const sum = (look: boolean, i: number) => {
      let all = 0;
      for (let z = -10; z < 11; z += 0.5) {
        const at = { ...puddle, ...lamp, vWorldPos: [3.3, 0, z] };
        const shown = (w: ToonPixel["with"]) => both(GROUND, w)[look ? "now" : "today"][i]!;
        all += shown(at) - shown({ ...at, streakCount: 0 });
      }
      return all;
    };
    for (const i of [0, 1, 2]) {
      expect(sum(false, i)).toBeGreaterThan(0);
      expect(sum(true, i) / sum(false, i)).toBeCloseTo(DUSK_LOOK.wet.streaks, 4);
    }
  });
});

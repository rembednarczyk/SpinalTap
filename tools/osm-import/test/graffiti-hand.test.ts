import { describe, expect, it } from "vitest";
import { GRAFFITI_TABLE, graffitiHeight } from "../../../packages/core/src/world/decals.ts";
import { COVERS, WORD_COVER, coveredBy } from "../src/graffiti-layers.ts";
import { CONTRAST, DARK_FROM, GANG_REACH, GLOW_APART, HAND_REACH, type Manner, PAIR_WALLS, PATCH_WALLS, RHYTHM, SAME_APART, SEEN, WHITE_OVER, WORD_APART, cansFor, contrast, designOf, fitsOn, newHand, wordOf } from "../src/graffiti-paint.ts";
import { type Put, stretch } from "./graffiti-street.ts";

/** The hand that paints one piece (ADR-0143 P3i): every rule from both its sides. */

const AGED: Manner = { age: 1 };
/** Paints `first` at the start of a street, `second` its middle `apart` m on; is the second there? */
const second = (first: string, then: string, apart: number, how: Manner = AGED): boolean => {
  const out: Put[] = [];
  const hand = newHand([]);
  const [a, b] = [designOf(first), designOf(then)];
  hand.paint(stretch(out, "a", 0, 0, 12, 9), a, 6, GRAFFITI_TABLE[a]!.from, 0.8, how);
  hand.paint(stretch(out, "b", apart, 0, 12, 9), b, 6, GRAFFITI_TABLE[b]!.from, 0.8, how);
  return out.length === 2;
};

describe("one design and one word do not come twice in a view", () => {
  it("keeps a design 60 m from itself, a big one 75", () => {
    expect([SAME_APART, second("tag-mzyk", "tag-mzyk", 59.9), second("tag-mzyk", "tag-mzyk", 60.1)]).toEqual([60, false, true]);
    for (const big of ["mzyk", "zgrzyt", "karp", "jutro"]) expect([second(big, big, 74.9), second(big, big, 75.1)], big).toEqual([false, true]);
  });

  it("keeps a word 15 m from itself, painted, as a tag or showing from under a patch", () => {
    for (const [a, b] of [["mzyk", "tag-mzyk"], ["bzik", "zamal-nie"], ["kleks", "zamal"], ["pyk", "zamal-bylo"], ["neko", "zamal-neko"], ["tag-oko", "plakat-oko"]] as const) {
      expect(wordOf(designOf(a)), a).toBe(wordOf(designOf(b)));
      expect([second(a, b, WORD_APART - 0.1), second(a, b, WORD_APART + 0.1)], `${a}, ${b}`).toEqual([false, true]);
    }
    expect(wordOf(designOf("hebi-szablon"))).toBe("hebi");
    expect(second("mzyk", "tag-kleks", 7)).toBe(true);
  });

  it("puts one patch on 3 walls and two designs together on 2, not more", () => {
    const many = (names: readonly string[], walls: number): number[] => {
      const out: Put[] = [];
      const hand = newHand([]);
      for (let k = 0; k < walls; k++) names.forEach((n, i) => hand.paint(stretch(out, `w${k}`, k * 200, 0, 20, 9), designOf(n), 3 + i * 8, GRAFFITI_TABLE[designOf(n)]!.from, 1, AGED));
      return names.map((n) => out.filter((p) => p.design === designOf(n)).length);
    };
    expect([PATCH_WALLS, many(["zamal"], 5)]).toEqual([3, [3]]);
    expect([PAIR_WALLS, many(["pyk", "tag-oko"], 4)]).toEqual([2, [4, 2]]);
  });
});

describe("where the hand reaches and what is seen", () => {
  const paints = (name: string, bottom: number, patch: Parameters<typeof stretch>[6] = {}, hebi = [{ x: 0, z: 0 }]): boolean =>
    newHand(hebi).paint(stretch([], "a", 0, 0, 14, 12, patch), designOf(name), 7, GRAFFITI_TABLE[designOf(name)]!.from, bottom, AGED) !== null;

  it("sprays by hand no higher than 2 m, from a ladder higher", () => {
    expect(HAND_REACH).toBe(2);
    for (const by of ["tag-mzyk", "koziolek", "vlepki"]) expect([paints(by, 1.9), paints(by, 2.1)], by).toEqual([true, false]);
    expect(paints("mzyk", 5)).toBe(true);
  });

  it("paints what is seen from 6 places, a word of the roller from 3", () => {
    const seen = (n: number) => ({ seen: () => n });
    expect(SEEN).toBe(6);
    expect([paints("tag-mzyk", 1, seen(5)), paints("tag-mzyk", 1, seen(6))]).toEqual([false, true]);
    expect([paints("jutro", 6, seen(2)), paints("jutro", 6, seen(3))]).toEqual([false, true]);
  });

  it("keeps the marks of Hebi 90 m from its people", () => {
    expect([paints("hebi", 1, {}, [{ x: 7, z: GANG_REACH - 0.1 }]), paints("hebi", 1, {}, [{ x: 7, z: GANG_REACH + 0.1 }]), paints("hebi", 1, {}, [])]).toEqual([true, false, false]);
    expect(GANG_REACH).toBe(90);
  });

  it("stays on its stretch from end to end, foot to cap, its lean counted", () => {
    const at = (u: number, bottom: number, how: Manner = AGED): boolean => newHand([]).paint(stretch([], "a", 0, 0, 10, 4), designOf("pyk"), u, 2, bottom, how) !== null;
    const h = graffitiHeight(designOf("pyk"), 2);
    expect([at(0.99, 1), at(1, 1), at(9, 1), at(9.01, 1)]).toEqual([false, true, true, false]);
    expect([at(5, 0.39), at(5, 0.4), at(5, 4 - 0.1 - h), at(5, 4 - 0.09 - h)]).toEqual([false, true, true, false]);
    // A tag leans: it takes more height than its own.
    const tag = (bottom: number): boolean => newHand([]).paint(stretch([], "a", 0, 0, 10, 4), designOf("tag-mzyk"), 5, 1.4, bottom, AGED) !== null;
    expect([tag(0.42), tag(0.6)]).toEqual([false, true]);
  });

  it("fits a design on a stretch as wide as its kind, the stretch and its height let it, in whole decimetres", () => {
    const d = designOf("mzyk");
    const fit = (length: number, high: number): number | null => fitsOn({ u0: 0, u1: length, bottom: 0, cap: high }, d);
    expect([fit(20, 20), fit(4.29, 20), fit(3.6, 20), fit(3.55, 20)]).toEqual([5, 4.2, 3.6, null]);
    expect(fit(20, 0.1 + graffitiHeight(d, 4.05))).toBe(4);
    expect(fit(20, 0.1 + graffitiHeight(d, 3.59))).toBeNull();
  });
});

describe("the rhythm along a wall", () => {
  /** A free piece `gap` m beside another, its middle `up` m over that one's. */
  const beside = (gap: number, up: number, how: Manner = {}): boolean => {
    const out: Put[] = [];
    const hand = newHand([]);
    const [a, b] = [designOf("pyk"), designOf("kleks")];
    const s = stretch(out, "a", 0, 0, 30, 9);
    hand.paint(s, a, 2, 2, 2, AGED);
    const mid = 2 + graffitiHeight(a, 2) / 2 + up;
    hand.paint(s, b, 2 + 1 + gap + 1.2, 2.4, mid - graffitiHeight(b, 2.4) / 2, how);
    return out.length === 2;
  };

  it("stands close, within 1 m, or over 6 m away, on another height while it is near", () => {
    expect(RHYTHM).toEqual({ gaps: 1.4, high: 0.4, near: 6, close: 1 });
    expect([beside(0.95, 0.5), beside(1.05, 0.5), beside(5.95, 0.5), beside(6.05, 0.5)]).toEqual([true, false, false, true]);
    expect([beside(0.5, 0.39), beside(0.5, 0.41), beside(0.5, -0.39), beside(0.5, -0.41)]).toEqual([false, true, false, true]);
    expect(beside(6.05, 0)).toBe(true);
  });

  it("asks nothing of the layers of an old wall", () => {
    expect([beside(3, 0), beside(3, 0, AGED)]).toEqual([false, true]);
    // What is asked fresh by hand keeps the beat; only a big name does not.
    expect(beside(3, 0, { fresh: true })).toBe(false);
  });

  it("keeps two gaps in a row unlike, 1.4 times at least", () => {
    const third = (gap: number): boolean => {
      const out: Put[] = [];
      const hand = newHand([]);
      const s = stretch(out, "a", 0, 0, 40, 9);
      const [a, b, c] = ["pyk", "neko", "tag-kleks"].map(designOf) as [number, number, number];
      hand.paint(s, a, 2, 2, 2, AGED);
      hand.paint(s, b, 3 + 0.5 + 1, 2, 3, AGED);
      hand.paint(s, c, 5.5 + gap + 0.5, 1, 1, {});
      return out.length === 3;
    };
    expect([third(0.34), third(0.37), third(0.68), third(0.72)]).toEqual([true, false, false, true]);
  });

  it("goes on over the neighbour's wall on the same line, not round the corner nor across the street", () => {
    const next = (patch: Parameters<typeof stretch>[6], z = 0): boolean => {
      const out: Put[] = [];
      const hand = newHand([]);
      hand.paint(stretch(out, "a", 0, 0, 10, 9), designOf("pyk"), 8, 2, 2, AGED);
      hand.paint(stretch(out, "b", 10, z, 10, 9, patch), designOf("kleks"), 2.2, 2.4, 2, {});
      return out.length === 2;
    };
    expect(next({})).toBe(false);
    expect([next({}, 1.9), next({}, 2.1)]).toEqual([false, true]);
    expect(next({ front: { x: 1, z: 0 } })).toBe(true);
  });
});

describe("the can shows on what is under it", () => {
  const DARK = [6, 7];

  it("takes a dark can only on plaster lighter than 0.35, elsewhere a light one that shows, white at the least", () => {
    expect([DARK_FROM, CONTRAST]).toEqual([0.35, 2.5]);
    expect([cansFor(0.36), cansFor(0.5), cansFor(1)]).toEqual([DARK, DARK, DARK]);
    expect(cansFor(0.35)).toEqual([0]);
    expect(cansFor(0.02)).toEqual([0, 1, 2, 3, 4, 5]);
    // The pink one, 0.43 light, shows up to 0.14.
    expect([cansFor(0.13).includes(2), cansFor(0.15).includes(2)]).toEqual([true, false]);
    for (const c of [0, 3, 5]) expect(cansFor(0.25)).toContain(c);
  });

  const hues = (light: number, over?: string): Set<number | undefined> => {
    const got = new Set<number | undefined>();
    for (let k = 0; k < 60; k++) {
      const out: Put[] = [];
      const s = stretch(out, `h${k}`, 0, 0, 12, 9, { light });
      const hand = newHand([]);
      const on = over ? hand.paint(s, designOf(over), 6, GRAFFITI_TABLE[designOf(over)]!.from, 1, AGED)! : undefined;
      hand.paint(s, designOf("tag-mzyk"), 6, 1.2, 1.2, on ? { on } : AGED);
      if (out.length > (over ? 1 : 0)) got.add(out.at(-1)!.hue);
    }
    return got;
  };

  it("writes with those cans, over another piece in white alone and not where white is lost", () => {
    expect([...hues(0.5)].sort()).toEqual(DARK);
    expect([...hues(0.05)].every((h) => h! < 6)).toBe(true);
    expect(hues(0.05).size).toBeGreaterThan(3);
    expect(WHITE_OVER).toBe(1.7);
    for (const over of ["pyk", "bzik", "mgla", "zamal-neko"]) expect([...hues(0.5, over)], over).toEqual([0]);
    // White on the white word of the roller.
    expect(hues(0.1, "gzyms").size).toBe(0);
    expect(contrast(0.88, 0.49)).toBeGreaterThan(WHITE_OVER);
  });

  it("sprays a stencil of one colour only where it shows", () => {
    const shows = (light: number): boolean => newHand([]).paint(stretch([], "a", 0, 0, 12, 9, { light }), designOf("porty"), 6, 0.9, 1, AGED) !== null;
    expect([shows(0.06), shows(0.08), shows(0.65), shows(0.75)]).toEqual([true, false, false, true]);
  });
});

describe("how old and how bright", () => {
  const street = (name: string, n: number, how: Manner = {}): Put[] => {
    const out: Put[] = [];
    const hand = newHand([]);
    for (let k = 0; k < n; k++) hand.paint(stretch(out, `s${k}`, k * 100, 0, 12, 9), designOf(name), 6, GRAFFITI_TABLE[designOf(name)]!.from, 1, how);
    return out;
  };

  it("paints 9 in 20 fresh, 3 in 8 faded, the rest old; a patch and what is asked fresh are fresh", () => {
    const got = street("tag-kleks", 600).filter((p) => !p.glow);
    expect([0, 1, 2].map((age) => got.filter((p) => p.age === age).length)).toEqual([150, 140, 43]);
    expect(street("tag-kleks", 40, { fresh: true }).every((p) => p.age === 0 && !p.glow)).toBe(true);
    expect(street("zamal", 3, { age: 2 }).map((p) => p.age)).toEqual([0, 0, 0]);
  });

  it("lets some shine, 120 m apart at least, and turns the hue of a throw-up, not of a name", () => {
    const glows = street("tag-kleks", 600).filter((p) => p.glow);
    expect(GLOW_APART).toBe(120);
    expect(glows.length).toBe(67);
    for (let i = 1; i < glows.length; i++) expect(glows[i]!.x - glows[i - 1]!.x).toBeGreaterThan(GLOW_APART);
    const turned = street("pyk", 300);
    expect(new Set(turned.map((p) => p.hue))).toEqual(new Set([0, 1, 2, 3, 4, 5, 6, 7]));
    expect(turned.filter((p) => p.hue === 0).length).toBe(85);
    expect(new Set(street("remur", 40).map((p) => p.hue))).toEqual(new Set([0]));
    expect(new Set(street("pyk", 40, { fresh: true }).map((p) => p.hue))).toEqual(new Set([0]));
  });
});

describe("how much one takes of another", () => {
  it("counts the width of a piece under those over it", () => {
    const q = { u: 5, width: 4, bottom: 0, top: 2 };
    expect(coveredBy(q, [{ u: 3, width: 1, bottom: 1, top: 3 }])).toBeCloseTo(0.125, 1);
    expect(coveredBy(q, [{ u: 3, width: 1, bottom: 2, top: 3 }])).toBe(0);
    expect(coveredBy(q, [{ u: 3.5, width: 1, bottom: 1, top: 3 }, { u: 6.5, width: 1, bottom: 1, top: 3 }])).toBeCloseTo(0.5, 1);
    expect([COVERS, WORD_COVER]).toEqual([[0.1, 0.28], 0.15]);
  });
});

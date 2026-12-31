import { describe, expect, it } from "vitest";
import { DUSK, DUSK_GLSL, DUSK_WALL_GLSL } from "../src/npr/dusk-look";
import { NEON } from "../src/npr/neon-look";
import { SHOP_LIGHT, SHOP_ROLL, shopLight, shopWide } from "../src/npr/shop-fronts";
import { FACADE_GLSL } from "../src/npr/toon-city";
import { ROOMS, ROOMS_GLSL } from "../src/npr/toon-rooms";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { WORN } from "../src/npr/wall-wear";
import { WORN_MARK } from "../src/npr/worn-mark";
import { wallMeta } from "../src/renderer/mapcity/facade-frame";
import { type GlslProgram, type Tally, functionText, glslProgram, preprocess, tally } from "./glsl-functions";

/** What a front's pixel pays for its windows (`facadeGlass`, `facadeRoom`): the wall between them for none, a shop's pane for one roll, today's game for no light of the trial looks; and that the picture is the one without these ways out. */

const helpers = ["float hash(", "float vnoise(", "float gridLine("].map((s) => functionText(TOON_FRAGMENT, s)).join("\n");
const TEXT = `${helpers}${DUSK_GLSL}${["float facadeMaterial(", "void facadeDecode(", "float facadeWindow(", "vec4 facadeGlass("].map((s) => functionText(FACADE_GLSL, s)).join("\n")}${DUSK_WALL_GLSL}${ROOMS_GLSL}`;
const LOOKS = { today: [], full: [DUSK, ROOMS, NEON], fronts: [DUSK, ROOMS, NEON, WORN] } as const;
type Look = keyof typeof LOOKS;
const NAMES = Object.keys(LOOKS) as Look[];
const [N, V] = [[0, 0, -1], [0.36, -0.18, -0.915]];
const [STOREY, BAY, GROUND] = [3.2, 3, 4];
const SHOP = 8;
const metaOf = (style: number, bin: number, worn: boolean): number[] => {
  const [x, y] = wallMeta(STOREY, BAY, style, (bin + 0.5) / 256);
  return [x, y + (worn ? WORN_MARK : 0)];
};
interface At { readonly q: readonly number[]; readonly meta: readonly number[]; readonly night?: number; readonly dist?: number; readonly room?: boolean }
/** Glass, mask and glow at a place of a wall, with the room behind it when asked for. */
const seen = (p: GlslProgram, { q, meta, night = 1, dist = 6, room = false }: At): number[] => {
  const globals = { vWorldPos: [...q, 0], vNormal: N, vColor: [0.5, 0.5, 0.5, 1], duskNow: [night, 1 - night, 0.7, 3.3], fogColor: [0.1, 0.09, 0.15], pondClock: 0 };
  const g = p.call("facadeGlass", [[...q], [...meta], N, V, dist, night, 0], globals);
  const [glass, glow] = [g.value as number[], g.out["glow"] as number];
  if (!room) return [...glass, glow];
  const r = p.call("facadeRoom", [glass, [0.3, 0.25, 0.3], [...q], [...meta], N, V, [1, 0, 0], dist, night, glow], globals);
  return [...(r.value as number[]), glass[3]!, r.out["glow"] as number];
};
const counted = (look: Look): ((at: At) => { readonly at: number[]; readonly ops: number; readonly calls: (name: string) => number }) => {
  const cost: Tally = tally();
  const p = glslProgram(TEXT, ["FACADE", ...LOOKS[look]], {}, cost);
  return (o) => {
    cost.ops = 0;
    cost.calls.clear();
    const at = seen(p, o);
    const calls = new Map(cost.calls);
    return { at, ops: cost.ops, calls: (name) => calls.get(name) ?? 0 };
  };
};
const COUNTED = { today: counted("today"), full: counted("full"), fronts: counted("fronts") };
/** Places all over a wall of five bays and three storeys, on no line of its grid. */
const grid = (by: number): number[][] => Array.from({ length: Math.floor(15 / by) }, (_, i) => Array.from({ length: Math.floor(10 / by) }, (_, k) => [0.07 + i * by, 0.09 + k * by])).flat();
const mean = (xs: readonly number[]): number => xs.reduce((s, x) => s + x, 0) / xs.length;

describe("the wall between the windows", () => {
  it("rolls nothing over the ground floor, and at most whether its gate is there on it", () => {
    for (const look of NAMES) for (const style of [0, 1, 2, 3, 6]) for (const bin of [77, 199]) {
      const walls = grid(0.31).map((q) => ({ q, r: COUNTED[look]({ q, meta: metaOf(style, bin, look === "fronts") }) })).filter(({ r }) => r.at[3] === 0);
      expect(walls.length).toBeGreaterThan(300);
      for (const { q, r } of walls) {
        const gate = q[1]! < GROUND && style < 1.5 && Math.floor(q[0]! / BAY) === 1;
        expect(r.calls("hash"), `${look} ${style} ${q.join(" ")}`).toBe(gate ? 1 : 0);
        expect(r.at).toEqual([0, 0, 0, 0, 0]);
      }
    }
  });

  it("rolls nothing round a shop's pane", () => {
    for (const look of NAMES) {
      const walls = grid(0.31).filter((q) => q[1]! < GROUND).map((q) => COUNTED[look]({ q, meta: metaOf(1 + SHOP, 77, look === "fronts") })).filter((r) => r.at[3] === 0);
      expect(walls.length).toBeGreaterThan(80);
      for (const r of walls) expect([r.calls("hash"), r.calls("pow"), ...r.at]).toEqual([0, 0, 0, 0, 0, 0, 0]);
    }
  });

  it("costs less than half of a window, up to 120 m; from 240 m on neither costs its lights", () => {
    for (const look of NAMES) {
      const meta = metaOf(1, 77, look === "fronts");
      const upper = grid(0.31).filter((q) => q[1]! > GROUND);
      const cost = (dist: number): readonly [number, number] => {
        const all = upper.map((q) => ({ mask: (COUNTED[look]({ q, meta })).at[3]!, ops: COUNTED[look]({ q, meta, dist }).ops }));
        return [0, 1].map((m) => mean(all.filter((a) => a.mask === m).map((a) => a.ops))) as unknown as readonly [number, number];
      };
      const [near, past] = [cost(119.9), cost(120.5)];
      expect(near[0], look).toBeLessThan(0.5 * near[1]);
      expect(past[0], look).toBeGreaterThan(1.6 * near[0]);
      const [last, far] = [cost(239.9), cost(240.1)];
      for (const i of [0, 1] as const) expect(far[i], look).toBeLessThan(0.8 * last[i]);
    }
  });
});

describe("a window over the ground floor", () => {
  /** On the glass, off its bars and its curtain's side: every window of a wall of five bays and two storeys. */
  const panes = Array.from({ length: 10 }, (_, i) => [BAY * (i % 5) + 1.2, GROUND + STOREY * Math.floor(i / 5) + 1.2]);

  it("rolls its light only where somebody is home, and the grey glass only where nobody is", () => {
    const rolls = (look: Look, room: boolean): Record<string, number[]> => {
      const by: Record<string, Set<number>> = {};
      for (const bin of [20, 77, 128]) for (const q of panes) {
        const [glass, all] = [false, room].map((r) => COUNTED[look]({ q, meta: metaOf(1, bin, look === "fronts"), room: r })) as [ReturnType<(typeof COUNTED)[Look]>, ReturnType<(typeof COUNTED)[Look]>];
        // A lit room's own rolls (who is there, what stands in it) come and go: only the glass's are told of it.
        const lit = glass.at[4]! > 0.5;
        (by[lit ? "lit" : "dark"] ??= new Set()).add(lit || !room ? glass.calls("hash") : all.calls("hash") - glass.calls("hash"));
      }
      return Object.fromEntries(Object.entries(by).map(([k, v]) => [k, [...v].sort((x, y) => x - y)]));
    };
    // Whether the storey is lit, the window's roll; and in a lit one its curtain, and in the dusk its lamp.
    expect(rolls("today", false)).toEqual({ dark: [2], lit: [3] });
    for (const look of ["full", "fronts"] as const) {
      expect(rolls(look, false), look).toEqual({ dark: [2], lit: [4] });
      // Behind dark glass: the window's roll, its lamp, the sky's roofs, the field's shade and where the glint is.
      expect(rolls(look, true)["dark"], look).toEqual([5]);
    }
  });

  it("works no grey glass out where a lamp burns", () => {
    const cost = tally();
    const [short, long] = [TEXT, TEXT.replace(/if \(!front && lit < [^)]*\)/, "if (!front)")].map((t) => {
      expect(t).toContain("if (!front");
      const p = glslProgram(t, ["FACADE", ...LOOKS.full], {}, cost);
      return (q: readonly number[]): readonly [number, boolean] => {
        cost.calls.clear();
        const at = seen(p, { q, meta: metaOf(1, 77, false), room: true });
        return [cost.calls.get("hash")!, at[4]! > 0.5];
      };
    }) as [(q: readonly number[]) => readonly [number, boolean], (q: readonly number[]) => readonly [number, boolean]];
    const spared = panes.map((q) => [short(q)[1], long(q)[0] - short(q)[0]] as const);
    expect(new Set(spared.map(([lit, less]) => `${lit} ${less}`))).toEqual(new Set(["true 2", "false 0"]));
  });
});

describe("the light of a shop's pane", () => {
  /** In a pane, off its frame; the clinic's wall is far away. */
  const inPane = (bin: number, c: number): number[] => [BAY * shopWide((bin + 0.5) / 256) * (c + 0.3), 1.6];

  it("is one roll among the neons and one more for its shutter, whatever the roll says", () => {
    for (const look of ["full", "fronts"] as const) for (const bin of [0, 41, 77, 105, 199]) for (let c = 0; c < 6; c++) {
      const r = COUNTED[look]({ q: inPane(bin, c), meta: metaOf(1 + SHOP, bin, look === "fronts") });
      const roll = ((bin * SHOP_ROLL.light[0] + c * SHOP_ROLL.light[1] + SHOP_ROLL.light[2]) % SHOP_ROLL.light[3]) / SHOP_ROLL.light[3];
      const pink = roll > SHOP_ROLL.pink[0] && roll <= SHOP_ROLL.pink[1];
      // The light's, whether it is an odd front's when it is pink, and the shutter's.
      expect(r.calls("mod"), `${look} ${bin} ${c} ${shopLight((bin + 0.5) / 256, c)}`).toBe(pink ? 3 : 2);
      // Whether it is dark enough for them, asked once, and the goods.
      expect(r.calls("hash")).toBe(2);
    }
  });

  it("asks how dark it is once in the glass and once in the room, and again only on the clinic", () => {
    const texts = [functionText(FACADE_GLSL, "vec4 facadeGlass("), functionText(ROOMS_GLSL, "vec3 facadeRoom(")];
    for (const text of texts) expect(preprocess(text, LOOKS.fronts).split("seed * 31.0").length - 1).toBe(2);
  });

  it("leaves no line with a semicolon alone: Babylon drops such a one on its way to the card, and no front would compile", () => {
    expect(TOON_FRAGMENT).not.toMatch(/^\s*;/m);
  });

  it("is none of the trial looks' in today's game", () => {
    const text = (...defines: string[]): string => preprocess(`vec3 of(float h) {\n  return ${SHOP_LIGHT};\n}`, defines);
    const of = (h: number, ...defines: string[]): unknown => glslProgram(text(...defines)).call("of", [h]).value;
    const [deep, old, warm, grey] = [[0.9, 0.28, 0.66], [0.35, 0.92, 1], [1, 0.8, 0.52], [0.22, 0.228, 0.243]];
    expect((text().match(/\?/g) ?? []).length).toBe(3);
    expect([2.7, 0.9, 0.7, 0.6, 0.2].map((h) => of(h))).toEqual([old, old, [1, 0.42, 0.78], [0.75, 1, 0.6], warm]);
    expect([2.7, 0.2, -1].map((h) => of(h, WORN))).toEqual([old, warm, grey]);
    expect([2.7, 1.9, 0.2, -1].map((h) => of(h, NEON))).toEqual([deep, old, warm, grey]);
  });
});

describe("the ways out", () => {
  /** The same shader that works everything out for every pixel: each way out gone, whatever it asks; a shop's mask is its pane's again. */
  const long = ([
    [/\n +if \(vit [^\n]*return vec4\(0\.0\);/, ""],
    [/\n +if \(rect [^\n]*return vec4\(0\.0\);/, ""],
    [/\n +if \(detail [^}]*\}/, ""],
    [/if \(lit > [^)]*\) \{/, "if (true) {"],
    [/if \(!front && lit < [^)]*\)/, "if (!front)"],
    ["return vec4(col, 1.0);", "return vec4(col, vit);"],
    ["glow = lit * (1.0 - frame);", "glow = vit * lit * (1.0 - frame);"],
  ] as const).reduce((text: string, [way, by]) => text.replace(way, by), TEXT);

  it("leave the picture as it is, near, in the haze and from afar, by night and by day", () => {
    expect(TEXT.length - long.length).toBeGreaterThan(150);
    for (const look of ["today", "fronts"] as const) {
      const [short, full] = [TEXT, long].map((t) => glslProgram(t, ["FACADE", ...LOOKS[look]])) as [GlslProgram, GlslProgram];
      let mixed = 0;
      for (const [style, bin] of [[1, 77], [2, 199], [4, 20], [1 + SHOP, 41], [3 + SHOP, 199]] as const) for (const [night, dist] of [[1, 6], [0, 6], [0.5, 40], [1, 119.9], [1, 121], [0.7, 180], [1, 239], [1, 241]] as const) for (const q of grid(dist === 6 ? 0.97 : 1.77)) {
        const at = { q, meta: metaOf(style, bin, look === "fronts"), night, dist, room: look === "fronts" };
        const [a, b] = [seen(short, at), seen(full, at)];
        // Under a mask of nought no colour is seen.
        const shown = (c: readonly number[]): number[] => [...c.slice(0, 3).map((x) => (c[3]! > 0 ? x : 0)), c[3]!, c[4]!];
        expect(shown(a), `${look} ${style} ${bin} ${night} ${dist} ${q.join(" ")}`).toEqual(shown(b));
        if (a[3]! > 0 && a[3]! < 1) mixed++;
      }
      expect(mixed).toBeGreaterThan(100);
    }
  });

  it("have no derivative and no texture behind them: the pixels of a quad part there", () => {
    for (const look of NAMES) for (const text of ["vec4 facadeGlass("].map((s) => functionText(FACADE_GLSL, s)).concat(helpers, look === "today" ? [] : [functionText(DUSK_GLSL, "float homeDim("), functionText(DUSK_GLSL, "float duskGlass(")])) {
      expect(preprocess(text, ["FACADE", ...LOOKS[look]])).not.toMatch(/fwidth|dFd[xy]|texture/);
    }
  });
});

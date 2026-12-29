import { describe, expect, it } from "vitest";
import { DUSK } from "../src/npr/dusk-look";
import { NEON, NEON_GLSL } from "../src/npr/neon-look";
import { FACADE_GLSL } from "../src/npr/toon-city";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { WORN, WORN_LITE } from "../src/npr/wall-wear";
import { townAlpha } from "../src/npr/town-mark";
import { WORN_MARK, wallAlpha } from "../src/npr/worn-mark";
import { trimMeta, wallMeta } from "../src/renderer/mapcity/facade-frame";
import { type Value, functionText, glslProgram } from "./glsl-functions";
import { type ToonPixel, toonPixel } from "./toon-pixel";

/** The worn walls in the shader's `main` (ADR-0143 P3a-3): where the wear stands among the rest, and that a wall without a mark does not know of it. */

const ALPHA = wallAlpha({ state: 1, rows: 0, under: false, floors: 3 });
const [X, Y] = wallMeta(3, 3, 1, 0.41);
const WORN_META = [X, Y + WORN_MARK * 10];
/** On the open wall between two windows, by night. */
const AT = { vUV: [3, 7], vWorldPos: [3, 7, 0], cameraPosition: [3, 7, 6], vUV2: WORN_META, vColor: [0.75, 0.6, 0.75, ALPHA], rimStrength: 0, sunColor: [0, 0, 0], neonField: 9, duskNow: [1, 0, 0, 0] };
const pixel = (defines: readonly string[], o: Partial<ToonPixel> = {}): number[] => toonPixel({ ...o, defines: ["FACADE", "VERTEXCOLOR", "UV1", "UV2", ...defines], fwidth: 0.001, with: { ...AT, ...o.with } as never, pattern: () => [0.5, 0.5] }).slice(0, 3);
const BARE = [1.2, 0.5, 0, 0] as const;
const ratio = (c: readonly number[]) => c[0]! / c[2]!;

describe("a worn wall in the picture", () => {
  it("shows its brick, by night and by day, under the neons, in the dusk and on a phone", () => {
    for (const defines of [[], [NEON], [DUSK], [DUSK, NEON], [WORN_LITE], [DUSK, NEON, WORN_LITE]]) for (const selfLit of [1, 0.5]) {
      const [whole, bare] = [pixel([WORN, ...defines], { with: { selfLit } }), pixel([WORN, ...defines], { wear: BARE, with: { selfLit } })];
      // A brick is redder than the violet plaster round it.
      expect(ratio(bare) / ratio(whole), `${defines.join(" ")} ${selfLit}`).toBeGreaterThan(1.3);
    }
  });

  it("takes a house without a front of 2077 by its own wear: a patch of its brick, fading with the distance", () => {
    for (const defines of [[], [NEON]]) {
      // A wall of three bays: in state 1 one of its two piers is bare, in state 0.5 none, and at 160 m neither.
      const at = (x: number, state: number, far = 6) => ratio(pixel([WORN, ...defines], { with: { vUV: [x, 5.29], vWorldPos: [x, 5.29, 0], cameraPosition: [x, 5.29, far], vColor: [0.75, 0.6, 0.75, townAlpha(state, "plaster", 1)] } }));
      const redder = (far?: number) => [3, 6].map((x) => at(x, 1, far) / at(x, 0.5, far)).sort((p, q) => p - q);
      expect(redder(), defines.join(" ")).toEqual([expect.closeTo(1, 1), expect.toSatisfy((r: number) => r > 1.3)]);
      expect(redder(160)).toEqual([expect.closeTo(1, 6), expect.closeTo(1, 6)]);
    }
  });

  it("keeps its plaster its own hue under the neons, and has its brick rusty in the sun, neither pink nor crimson", () => {
    // Without the wear's own light the violet plaster would be half as blue, and the brick in the sun without a red of its own.
    for (const defines of [[NEON], [DUSK, NEON]]) expect(1 / ratio(pixel([WORN, ...defines])), defines.join(" ")).toBeGreaterThan(3);
    const [red, green] = pixel([WORN], { wear: BARE, with: { selfLit: 0.5, sunColor: [1, 1, 1], sunDir: [0, 0, 1], duskNow: [0, 0, 0, 0] } }) as [number, number, number];
    expect(red / green).toBeGreaterThan(1.5);
    expect(red).toBeGreaterThan(0.45);
    // Not by the shade either, under a violet light: from 8 degrees on, and no redder than a rusty red.
    const shade = pixel([WORN], { wear: BARE, with: { selfLit: 0.5, sunColor: [0, 0, 0], ambientColor: [0.5, 0.4, 0.9], duskNow: [0, 0, 0, 0] } }) as [number, number, number];
    expect(shade[1]).toBeGreaterThan(shade[2]);
  });

  it("knows in the picture where the sun is: the brick a tone down there, the plaster in more of its own hue", () => {
    const sun = (o: Partial<ToonPixel> = {}) => pixel([WORN], { ...o, with: { selfLit: 0.5, sunColor: [1, 1, 1], sunDir: [0, 0, 1], duskNow: [0, 0, 0, 0] } }) as [number, number, number];
    // Without the wear's own day the brick was 0.62, near white, and the plaster 1.40 as blue as green.
    const [red] = sun({ wear: BARE });
    expect(red).toBeGreaterThan(0.48);
    expect(red).toBeLessThan(0.57);
    const [, green, blue] = sun();
    expect(blue / green).toBeGreaterThan(1.5);
  });

  it("is the city's own where nothing marks it: the same pixel with the wear and without", () => {
    for (const defines of [[], [NEON], [DUSK, NEON]]) for (const meta of [[X, Y], [...wallMeta(3, 3, 9, 0.41)], [...trimMeta(0.41)], [X, Y + 32]]) for (const y of [2, 7]) {
      const o = { wear: BARE, with: { vUV2: meta, vUV: [3, y] } };
      const plain = pixel(defines, o);
      pixel([WORN, ...defines], o).forEach((c, i) => expect(c, `${defines.join(" ")} ${meta.join()}`).toBeCloseTo(plain[i]!, 12));
    }
  });

  it("shows a panel's display over the light and the mist, as bright by day", () => {
    const [m0, m1] = trimMeta(0.41);
    const at = (x: number, y: number) => pixel([WORN, NEON, DUSK], { with: { vUV: [8 + x, 40 + y], vUV2: [m0, m1 + WORN_MARK * 5] } });
    // A diode's green, whatever lights the wall.
    const [r, g, b] = at(0.075, -0.095) as [number, number, number];
    expect([r, g, b].map((x) => Number(x.toFixed(2)))).toEqual([0.22, 1, 0.54]);
  });

  it("takes the light of the shop fronts on its belt by the height it is at, not by its own metres", () => {
    const [m0, m1] = trimMeta(0.41);
    const belt = (tint: number) => pixel([WORN, DUSK], { with: { vUV: [8, 40], vUV2: [m0 + 0.125, m1 + WORN_MARK * 8], rimTint: [tint, 0, 0, 1], duskNow: [0, 0, 0, 0] } })[0]!;
    // At 40 m, as its own metres say, there would be none.
    expect(belt(1) - belt(0)).toBeGreaterThan(0.03);
  });

  it("keeps the city's streaks, sills and patches off a worn wall, for it has its own", () => {
    const paint = glslProgram([/* the noise it reads */ "float vnoise(vec2 p) {\n  return 1.0;\n}\nfloat hash(vec2 p) {\n  return 0.5;\n}\n", ...["float facadeMaterial(", "void facadeDecode(", "float facadeWindow(", "vec3 facadePaint("].map((s) => functionText(FACADE_GLSL, s))].join("\n"), ["FACADE", WORN]);
    const at = (meta: readonly number[], y: number, alpha = 0.93) => (paint.call("facadePaint", [[0.5, 0.5, 0.5], [3, y], [...meta], [0, 0, 1], [3, y, 0], 5], { vColor: [1, 1, 1, alpha] }).value as number[])[0]!;
    expect(at(WORN_META, 7)).toBe(0.5);
    expect(at([X, Y], 7)).toBeLessThan(0.5);
    // A house without such a front keeps the city's own under its wear.
    expect(at(WORN_META, 7, townAlpha(1, "plaster", 3))).toBe(at([X, Y], 7));
    // The dark of the plinth stays; a pane of the superstructures is none of them.
    expect(at(WORN_META, 0.5)).toBeCloseTo(0.35, 6);
    expect(at([X, Y + 4096], 7)).toBeLessThan(0.5);
  });
});

describe("what goes by the marks of a wall", () => {
  const f = (glsl: string, name: string) => functionText(glsl, name);
  it("reads the same storey, bay, style, shop and seed under any mark, and a pane of the superstructures as it was", () => {
    const decode = (defines: readonly string[]) => glslProgram([f(FACADE_GLSL, "float facadeMaterial("), f(FACADE_GLSL, "void facadeDecode(")].join("\n"), defines);
    const [worn, plain] = [decode([WORN, "DUSK"]), decode(["DUSK"])];
    const read = (p: typeof worn, meta: readonly number[]) => ["storey", "bay", "style", "shop", "seed"].map((k) => p.call("facadeDecode", [[...meta], 0, 0, 0, 0, 0]).out[k]);
    for (const style of [1, 3, 9]) for (const mark of [1, 10, 63]) {
      const [x, y] = wallMeta(3.2, 2.84, style, 0.41);
      expect(read(worn, [x, y + 64 * mark])).toEqual(read(plain, [x, y]));
    }
    expect(read(worn, [X, Y + 4100])).toEqual(read(plain, [X, Y + 4100]));
  });

  it("is no monument, whatever its number", () => {
    const monument = glslProgram(f(TOON_FRAGMENT, "float duskMonument("), [WORN]);
    const at = (y: number) => monument.call("duskMonument", [[0, y]], { vColor: [1, 1, 1, 1] }).value;
    expect([at(1.4), at(33.4), at(WORN_MARK + 1.4), at(63 * WORN_MARK + 1.4)]).toEqual([0, 1, 0, 0]);
    expect([at(63.4), at(63.6)]).toEqual([1, 0]);
  });

  it("has its painted frames from 18 m on alone, whole at 40, for near it has built ones; on a phone always", () => {
    const parts = ["float facadeMaterial(", "void facadeDecode(", "float facadeWindow("].map((s) => f(FACADE_GLSL, s)).join("\n");
    const program = (defines: readonly string[]) => glslProgram(parts + NEON_GLSL, [NEON, "FACADE", WORN, ...defines], { texture: (): Value => [0, 0, 0, 0] });
    const [full, lite] = [program([]), program([WORN_LITE])];
    // Beside a window's jamb: 6 cm off the pane, which ends at 0.7 of a bay of 3 m.
    const at = (p: typeof full, meta: readonly number[], dist: number, alpha = 0.93) => p.call("neonStucco", [[2.16, 5.3], [...meta], [0, 0, 1], dist], { neonField: 0, neonAt: [0, 12, 0, 1], vColor: [1, 1, 1, alpha] }).value as number;
    expect([at(full, WORN_META, 17), at(full, WORN_META, 29), at(full, WORN_META, 41)]).toEqual([0, expect.closeTo(0.5, 6), 1]);
    expect([at(full, [X, Y], 5), at(lite, WORN_META, 5), at(full, WORN_META, 5, townAlpha(1, "plaster", 3))]).toEqual([1, 1, 1]);
  });
});

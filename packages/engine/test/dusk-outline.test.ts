import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { type CityLook, TODAY_LOOK } from "../src/npr/city-look";
import { DISTRICT_PALETTES } from "../src/npr/district-palette";
import { DUSK_LOOK } from "../src/npr/dusk-look";
import { inkLightOf } from "../src/npr/line-art";
import { INK_MARK, INK_READ, PAINTED_INK_GLSL, PAINTED_LINE_GLSL } from "../src/npr/painted-ink";
import { ToonMaterials } from "../src/npr/toon-material";
import { type Value, glslProgram } from "./glsl-functions";

/** The light on a character's outline under the dusk look (ADR-0143 P1b): in the line-art pass, run on the CPU over a drawn-up picture. */

const RIM = [0.4, 0.3, 0.2] as const;
const CLOTH = 0.04;
interface Shot {
  readonly d?: number;
  /** The mark of the thing five pixels wide in the middle, how bright it is behind it, and how far off that is (0 the sky). */
  readonly mark?: number;
  readonly behind?: number;
  readonly far?: number;
  readonly night?: number;
  /** The mark of its outermost pixel, where the samples share it with the wall. */
  readonly edge?: number;
  /** Its cloth folds in the middle: the normal turns between the pixels 0 and 1. */
  readonly fold?: boolean;
}

/** The pass's picture of pixel x: 0 the middle, 2 the outermost of the thing. */
const drawn = (x: number, { d = 15, mark = INK_MARK.figure, behind = 0.05, far = 30, night = 1, edge = mark, fold = false }: Shot = {}): number[] => {
  const on = (uv: Value) => Math.abs((uv as number[])[0]!);
  const markOf = (px: number) => (px < 1.5 ? mark : px < 2.5 ? edge : 1);
  const normalOf = (px: number) => (fold && px > 0.5 ? [1, 0, 0] : [0, 0, -1]);
  const glsl = glslProgram(PAINTED_INK_GLSL + PAINTED_LINE_GLSL, [], {
    depthAt: (uv) => (on(uv!) < 2.5 ? d : far),
    normalAt: (uv) => normalOf((uv as number[])[0]!),
    markAt: (uv) => markOf(on(uv!)),
    sceneAt: (uv) => (on(uv!) < 2.5 ? [CLOTH, CLOTH, CLOTH] : [behind, behind, behind]),
  });
  return glsl.call("paintedInk", [[CLOTH, CLOTH, CLOTH], markOf(Math.abs(x)), normalOf(x), d, [0, 0, 0, 0]], {
    texel: [1, 1], lineParams: [1, 0.035, 0.35, 70], inkSide: [0, 1, 0], vUV: [x, 0], inkEye: [0, 0, 0], inkMiddle: [0, 0, 1], inkAcross: [1e-6, 0, 0], inkUp: [0, 1e-6, 0],
    inkColor: [0.04, 0.06, 0.09], inkStrength: 1, airColor: [0.3, 0.2, 0.5], airDensity: 0, inkRim: [...RIM, night],
  }).value as number[];
};
const lit = (shot: Shot = {}, x = 2): number => drawn(x, shot)[0]!;
const DARK = lit({ night: 0 });

describe("a character's outline in the dusk", () => {
  it("is lit in the district's colour before the dark, and the cloth inside it stays as it was", () => {
    drawn(2).forEach((c, i) => expect(c).toBeCloseTo(RIM[i]!, 6));
    drawn(-2).forEach((c, i) => expect(c).toBeCloseTo(RIM[i]!, 6));
    for (const x of [-1, 0, 1]) drawn(x).forEach((c) => expect(c).toBeCloseTo(CLOTH, 6));
    expect(DARK).toBeLessThan(CLOTH);
    expect(lit({ far: 0 })).toBeCloseTo(RIM[0], 6);
    // A fold in it is drawn in ink, as ever: only what lies before something further is lit.
    const fold = drawn(0, { fold: true })[0]!;
    expect(fold).toBeLessThan(CLOTH);
    expect(fold).toBeCloseTo(drawn(0, { fold: true, night: 0 })[0]!, 9);
  });

  it("stays dark before what is bright, fading from one to the other with how bright it is behind", () => {
    const [from, to] = DUSK_LOOK.rim.behind;
    expect(lit({ behind: from * 0.9 })).toBeCloseTo(RIM[0], 6);
    expect(lit({ behind: from + 0.05 })).toBeLessThan(RIM[0] - 0.02);
    expect(lit({ behind: to - 0.05 })).toBeGreaterThan(DARK + 0.02);
    expect(lit({ behind: to * 1.1 })).toBeCloseTo(DARK, 6);
    // Half way at a wall under a lamp.
    expect(lit({ behind: 0.25 })).toBeGreaterThan(DARK + 0.1);
    expect(lit({ behind: 0.25 })).toBeLessThan(RIM[0] - 0.1);
    // A dark street's wall is under it, a shop window over it.
    expect(from).toBeGreaterThan(0.1);
    expect(to).toBeLessThan(0.45);
  });

  it("comes with the distance: close by the line is today's", () => {
    expect(lit({ d: 4, far: 8 })).toBeCloseTo(DARK, 6);
    expect(lit({ d: 9, far: 18 })).toBeGreaterThan(DARK + 0.1);
    expect(lit({ d: 9, far: 18 })).toBeLessThan(RIM[0] - 0.1);
    expect(lit({ d: 14, far: 28 })).toBeCloseTo(RIM[0], 6);
  });

  it("is a character's alone: a door and a monument keep the dark line, in every mix of their mark", () => {
    const mixed = (mark: number, other: number, quarters: number) => (mark * quarters + other * (4 - quarters)) / 4;
    expect(lit({ mark: INK_MARK.firm })).toBeCloseTo(DARK, 6);
    for (const off of [-1 / 510, 0, 1 / 510]) for (const quarters of [1, 2, 3]) {
      expect(lit({ mark: INK_MARK.firm + off, edge: mixed(INK_MARK.firm, 1, quarters) + off })).toBeCloseTo(DARK, 6);
      // Somebody's outermost pixel shares its samples with the wall or with a light: the one inside it says who it is.
      for (const other of [1, INK_MARK.glow]) expect(lit({ mark: INK_MARK.figure + off, edge: mixed(INK_MARK.figure, other, quarters) + off })).toBeCloseTo(RIM[0], 6);
    }
    expect(INK_READ.person).toBeGreaterThan(INK_MARK.figure + 1 / 255);
    expect(INK_READ.person).toBeLessThan(INK_MARK.firm - 1 / 255);
  });

  it("draws a door and a monument in the characters' line also where their mark is mixed at an edge", () => {
    const kind = (alpha: number) => glslProgram(PAINTED_INK_GLSL, []).call("inkKind", [alpha]).value;
    for (const off of [-1 / 510, 0, 1 / 510]) for (const other of [1, INK_MARK.glow]) for (const quarters of [1, 2, 3, 4]) {
      expect(kind((INK_MARK.firm * quarters + other * (4 - quarters)) / 4 + off), `${quarters}/4 with ${other}`).toBe(1);
    }
  });

  it("has the district's rim light, dimmed, by night and not under a roof; no pass without the painted ink", () => {
    const engine = new NullEngine();
    const made = (look: Partial<CityLook>) => new ToonMaterials(new Scene(engine), undefined, null, { ...TODAY_LOOK, ...look });
    try {
      const materials = made({ dusk: true, ink: true });
      const { dusk } = materials;
      const inkLight = inkLightOf(materials);
      dusk.district = DISTRICT_PALETTES.targ;
      dusk.setLook(0, 0);
      const [r, g, b, night] = inkLight!.rim();
      expect(night).toBe(1);
      const tint = [1, 3, 5].map((i) => parseInt(DISTRICT_PALETTES.targ.rim.slice(i, i + 2), 16) / 255);
      const share = r / tint[0]!;
      expect(g / tint[1]!).toBeCloseTo(share, 6);
      expect(b / tint[2]!).toBeCloseTo(share, 6);
      // Well over the dark ground (0.12), under what reads as white cloth (0.6).
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      expect(luma).toBeGreaterThan(0.25);
      expect(luma).toBeLessThan(0.6);
      dusk.setLook(0.25, 0);
      expect(inkLight!.rim()[3]).toBe(0.75);
      dusk.setLook(0, 1);
      expect(inkLight!.rim()[3]).toBe(0);
      expect(inkLightOf(made({ dusk: true }))).toBeNull();
      expect(inkLightOf(made({ ink: true }))!.rim()[3]).toBe(0);
    } finally {
      engine.dispose();
    }
  });
});

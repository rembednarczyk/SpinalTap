import type { EntityId, ViewDescriptor } from "@seki/core";
import { describe, expect, it } from "vitest";
import { KOI_SITE } from "../../sim/src/content/lublin/sites";
import { GAME_PROPS } from "../../sim/src/content/street-props";
import { type Mesh, type StandardMaterial, Vector3 } from "../src/babylon";
import type { ToonMaterials } from "../src/npr/toon-material";
import { SUPER_MARK } from "../src/npr/toon-panes";
import type { RendererOptions } from "../src/renderer/babylon-renderer";
import { buildKoiSign, isKoiSign } from "../src/renderer/koi-sign";
import { TUBE_ROW, planKoiSign } from "../src/renderer/koi-sign-plan";
import { propSources } from "../src/renderer/mapcity/neon-sources";
import { buildNeon } from "../src/renderer/props";
import type { Stage } from "../src/renderer/stage";
import { find, front, near } from "./facade2077-mesh";
import { nullRenderer } from "./fixtures/null-renderer";

/** Neon Koi's sign over its aquarium (ADR-0143 P4): its place on the front, its tubes and its sheet metal, and when the game hangs it. */

type Neon = Extract<ViewDescriptor, { kind: "neon" }>;
const prop = GAME_PROPS.find((p) => p.view.kind === "neon" && isKoiSign(p.view))!;
const plate = prop.view as Neon;
const plan = planKoiSign(([u, y, w]) => ({ x: u, y, z: w }));

const koi = find("w66330644");
const wall = front(koi.f);
const blocks = near(koi).blocks;
/** The plate's middle over the ground floor, as the front's own pieces are told. */
const MID = prop.center.y - koi.f.b.base;
const top = (part: string) => Math.max(...blocks.filter((b) => b.part === part && b.y0 < 4.1).map((b) => b.y1));

const span = (list: readonly number[], axis: 0 | 1 | 2): [number, number] => {
  const v = list.filter((_, i) => i % 3 === axis);
  return [Math.min(...v), Math.max(...v)];
};
/** The stretches along the sign that tubes of one row cover, wider than a hair apart. */
const runs = (): [number, number][] => {
  const pos = plan.tubes.positions;
  const found: [number, number][] = [];
  for (let q = 0; q < pos.length / 12; q++) {
    const at = [0, 1, 2, 3].map((k) => [pos[(q * 4 + k) * 3]!, pos[(q * 4 + k) * 3 + 1]!, pos[(q * 4 + k) * 3 + 2]!] as const);
    // The thick tubes' faces reach the furthest out; the thin ones run behind them.
    if (Math.max(...at.map((c) => c[2])) < 0.37) continue;
    const us = at.map((c) => c[0]);
    found.push([Math.min(...us), Math.max(...us)]);
  }
  found.sort((a, b) => a[0] - b[0]);
  const joined: [number, number][] = [];
  for (const [a, b] of found) {
    const last = joined.at(-1);
    if (last && a <= last[1] + 0.005) last[1] = Math.max(last[1], b);
    else joined.push([a, b]);
  }
  return joined;
};

describe("the place of Neon Koi's sign", () => {
  it("is over the middle of the aquarium's windows, above their arches and under the first floor's sills", () => {
    expect(GAME_PROPS.filter((p) => p.view.kind === "neon" && isKoiSign(p.view))).toHaveLength(1);
    const u = wall.a.x - prop.center.x;
    // Over the bar's door, clear of the ends of the third window and of the bank's board after it.
    const door = blocks.filter((b) => b.part === "portal");
    expect(Math.abs(u - (Math.min(...door.map((b) => b.u0)) + Math.max(...door.map((b) => b.u1))) / 2)).toBeLessThan(0.05);
    expect(u + plate.size.x / 2).toBeLessThan(15.6);
    expect(plate.size.x).toBeGreaterThan(6.5);
    const foot = span(plan.metal.positions, 1)[0];
    // The three arches stand whole under it; a lower sign would take the middle one off the wall.
    expect(blocks.filter((b) => b.part === "arch")).toHaveLength(3);
    expect(MID + foot).toBeGreaterThan(top("arch"));
    expect(MID + foot).toBeGreaterThan(top("shop-frame"));
    const sills = blocks.filter((b) => b.part === "sill" && b.u1 > u - 3.5 && b.u0 < u + 3.5 && b.y0 < 6);
    expect(sills.length).toBeGreaterThan(2);
    // The tubes and the metal behind them, three centimetres under the sills.
    for (const sink of [plan.metal, plan.tubes]) for (const s of sills) expect(MID + span(sink.positions, 1)[1]).toBeLessThan(s.y0 - 0.03 + 1e-6);
  });

  it("breaks the ledge by its own length and leaves no console in the arches", () => {
    const u = wall.a.x - prop.center.x;
    const ledge = blocks.filter((b) => b.part === "ledge");
    for (const b of ledge) expect(b.u1 <= u - plate.size.x / 2 + 0.05 || b.u0 >= u + plate.size.x / 2 - 0.05).toBe(true);
    expect(ledge.some((b) => b.u0 < 0.01)).toBe(true);
    // A console: a bracket under the ledge, off its end.
    const consoles = (c: typeof koi): number => near(c).blocks.filter((b) => b.part === "bracket" && Math.abs(b.y1 - c.f.ground - 0.1) < 0.01 && Math.abs(b.y0 - c.f.ground + 0.34) < 0.01).length;
    expect(consoles(koi)).toBe(0);
    // The other families keep theirs where a neon breaks the ledge off.
    expect(consoles(find("w67499276"))).toBe(1);
  });
});

describe("the sign", () => {
  const { metal, tubes } = plan;

  it("fills the plate the game's data hang there, from the wall out, its tubes before the sheet metal", () => {
    const [u0, u1] = span(metal.positions, 0);
    expect([u0, u1]).toEqual([-plate.size.x / 2, plate.size.x / 2]);
    const [t0, t1] = span(tubes.positions, 0);
    expect(t0).toBeGreaterThan(u0);
    expect(t1).toBeLessThan(u1);
    expect(t1 - t0).toBeGreaterThan(0.85 * plate.size.x);
    expect(span(metal.positions, 2)[0]).toBe(0);
    // The crest's line runs before its scales, the letters and the carp before their bands.
    const bands = Math.max(...metal.positions.filter((_, i) => i % 3 === 2));
    expect(span(tubes.positions, 2)[0]).toBeGreaterThan(Math.max(...metal.positions.filter((w, i) => i % 3 === 2 && w < bands - 1e-6)));
    expect(span(tubes.positions.slice(-12), 2)[0]).toBeGreaterThan(bands);
    expect(span(tubes.positions, 2)[1]).toBeLessThan(0.45);
    // No lower than a hand under the plate: the arches are there.
    expect(span(metal.positions, 1)[0]).toBeGreaterThan(-0.52);
    expect(span(metal.positions, 1)[0]).toBeLessThan(-0.33);
  });

  /** The tubes' straight pieces and bends: the row of the texture, where along the sign, how far out it lies and how wide it is across. */
  const pieces = Array.from({ length: tubes.vertexCount / 16 }, (_, i) => {
    const p = (k: number) => [0, 1, 2].map((a) => tubes.positions[(i * 16 + k) * 3 + a]!) as [number, number, number];
    const [a, b] = [p(0), p(15)];
    return { row: tubes.uvs[i * 32 + 1]!, u: a[0], y: a[1], out: a[2], wide: Math.hypot(a[0] - b[0], a[1] - b[1]) };
  });
  const least = (list: typeof pieces): number => Math.min(...list.map((t) => t.wide));
  const crest = pieces.filter((t) => t.out < 0.35);
  const thick = pieces.filter((t) => t.out > 0.35);
  /** The metal's faces: their corners, and how bright they are painted. */
  const faces = Array.from({ length: metal.vertexCount / 4 }, (_, i) => ({
    at: [0, 1, 2, 3].map((k) => [0, 1, 2].map((a) => metal.positions[(i * 4 + k) * 3 + a]!) as [number, number, number]),
    bright: Math.max(...metal.colors.slice(i * 16, i * 16 + 3)),
  }));

  it("has letters, a crest and a carp of their own tubes: 96, 23, 56 and 44 mm across, up to 9 cm deep", () => {
    const isCarp = (t: (typeof pieces)[number]) => t.u > 1.85;
    const widths = [thick.filter((t) => !isCarp(t)), crest, thick.filter((t) => isCarp(t) && t.row === TUBE_ROW.coral), thick.filter((t) => isCarp(t) && t.row === TUBE_ROW.pink)].map(least);
    expect(widths).toEqual([0.096, 0.023, 0.056, 0.044].map((v) => expect.closeTo(v, 3)));
    expect(span(tubes.positions, 2)[1] - 0.36).toBeCloseTo(1.75 * 0.048, 3);
  });

  it("rides on a wave: high at its left end, low under the name, up again under the carp, its letters with it", () => {
    const line = (u: number): number => crest.reduce((a, b) => (Math.abs(b.u - u) < Math.abs(a.u - u) ? b : a)).y;
    expect(line(-3.4) - line(-1.2)).toBeGreaterThan(0.05);
    expect(line(-3.4) - line(-1.2)).toBeLessThan(0.12);
    expect(line(1.1) - line(-1.2)).toBeGreaterThan(0.05);
    // One and a half waves on seven metres: down, up and down again through its middle height.
    const ys = [...crest].sort((a, b) => a.u - b.u).map((t) => t.y);
    const middle = (Math.min(...ys) + Math.max(...ys)) / 2;
    const sides = ys.map((y) => y - middle).filter((d) => Math.abs(d) > 0.02).map(Math.sign);
    expect(sides.filter((d, i) => i > 0 && d !== sides[i - 1])).toEqual([-1, 1, -1]);
    const letters = thick.filter((t) => t.u < 1.85);
    const n = letters.filter((t) => t.u < -2.7).map((t) => t.y);
    // The N, at most a tenth lower than the 0.56 m the user saw.
    expect(Math.max(...n) - Math.min(...n)).toBeGreaterThan(0.5);
    expect(Math.max(...n) - Math.min(...n)).toBeLessThan(0.6);
    const low = Math.min(...letters.map((t) => t.y));
    // And stand on the crest, not in it.
    expect(low).toBeGreaterThan(Math.min(...crest.map((t) => t.y)) + 0.02);
  });

  it("has a dark band behind each tube of the letters and the carp, a rim of 1 to 2.5 cm past each: the glow on the wall is behind them (F3)", () => {
    const bands = faces.filter((f) => f.at.every((c) => c[2] > 0.34));
    expect(bands).toHaveLength(thick.length);
    const across = (f: (typeof faces)[number]): number => Math.hypot(f.at[0]![0] - f.at[3]![0], f.at[0]![1] - f.at[3]![1]);
    const [name, carp] = [bands.filter((f) => f.at.every((c) => c[0] < 1.8)), bands.filter((f) => f.at.some((c) => c[0] > 1.8))].map((l) => Math.max(...l.map(across)));
    expect(name! / 2 - 0.048).toBeGreaterThan(0.01);
    expect(name! / 2 - 0.048).toBeLessThan(0.025);
    expect(carp! / 2 - 0.028).toBeGreaterThan(0.01);
    expect(carp! / 2 - 0.028).toBeLessThan(0.025);
    for (const f of bands) expect(f.bright).toBeLessThan(0.12);
    // They end where the letters' tops do, so none reaches over the sills' three centimetres.
    expect(Math.max(...bands.flatMap((f) => f.at.map((c) => c[1])))).toBeCloseTo(0.395, 6);
  });

  it("has its scales before the sheet behind them, each lifting at its tip", () => {
    const sheet = 0.24;
    const tiles = faces.filter((f) => f.at.every((c) => c[2] > sheet + 0.001 && c[2] < 0.3) && f.at[2]![2] - f.at[0]![2] > 0.001);
    expect(tiles.length).toBeGreaterThan(60);
    for (const f of tiles) expect(f.at[2]![1]).toBeLessThan(f.at[0]![1]);
    expect(Math.max(...tiles.flatMap((f) => f.at.map((c) => c[2]))) - sheet).toBeCloseTo(0.055, 6);
  });

  it("has the carp leap away from the name's end: its nose to the name, its forked tail at the sign's end", () => {
    const high = (from: number, to: number): number => {
      const ys = thick.filter((t) => t.u >= from && t.u < to).map((t) => t.y);
      return Math.max(...ys) - Math.min(...ys);
    };
    const us = thick.map((t) => t.u).filter((u) => u > 1.85);
    const [nose, tail] = [Math.min(...us), Math.max(...us)];
    expect(high(tail - 0.12, tail + 0.01)).toBeGreaterThan(0.3);
    expect(high(nose, nose + 0.12)).toBeLessThan(0.22);
  });

  it("costs under 1700 triangles and 3200 vertices", () => {
    expect((metal.indices.length + tubes.indices.length) / 3).toBeLessThan(1700);
    expect(metal.vertexCount + tubes.vertexCount).toBeLessThan(3200);
  });

  it("shines no more than the carp leaves it of two hundredths of the wall, and enough to be read from 40 m", () => {
    // The wall's 247 m² without its gables, the carp's 3.6 m² of tubes (the sketch A): the user's two hundredths, which the thicker letters of F3 now take nearly whole.
    expect(plan.light + 3.6).toBeLessThan(0.02 * 247);
    expect(plan.light).toBeGreaterThan(0.9);
    // The light is the tubes as they are seen from in front.
    let seen = 0;
    const p = tubes.positions;
    for (let t = 0; t < tubes.indices.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => tubes.indices[t + k]! * 3) as [number, number, number];
      seen += Math.abs((p[b]! - p[a]!) * (p[c + 1]! - p[a + 1]!) - (p[c]! - p[a]!) * (p[b + 1]! - p[a + 1]!)) / 2;
    }
    expect(seen / plan.light).toBeGreaterThan(0.9);
    expect(seen / plan.light).toBeLessThan(1.1);
  });

  it("has the seven letters of the name apart from each other, the two words further, and a carp beside them", () => {
    const all = runs();
    // The carp comes last.
    const letters = all.slice(0, 7);
    expect(all.length).toBeGreaterThanOrEqual(8);
    const gaps = letters.slice(1).map((l, i) => l[0] - letters[i]![1]);
    for (const [i, g] of gaps.entries()) if (i !== 3) expect(g > 0.17 && g < 0.24, `${i}: ${g}`).toBe(true);
    // Between N and K.
    expect(gaps.indexOf(Math.max(...gaps))).toBe(3);
    // 0.60 m of light between the words, 0.44 m before: read apart at a slant too.
    expect(gaps[3]!).toBeGreaterThan(0.57);
    expect(gaps[3]!).toBeLessThan(0.65);
    // N as wide as it is, I a bare tube.
    expect(letters[0]![1] - letters[0]![0]).toBeGreaterThan(0.45);
    expect(letters[6]![1] - letters[6]![0]).toBeCloseTo(0.096, 2);
  });

  it("is painted as the superstructures' steel, in both colours of the carp's tubes", () => {
    for (let i = 3; i < metal.colors.length; i += 4) expect(metal.colors[i]).toBeCloseTo(SUPER_MARK, 6);
    expect(new Set(tubes.uvs.filter((_, i) => i % 2 === 1))).toEqual(new Set([TUBE_ROW.coral, TUBE_ROW.pink]));
  });
});

describe("a tube's bend", () => {
  it("keeps the tube's width in an arc and is cut off at 1.8 of its half in the sharp corners of the N", () => {
    // How far each corner of the tubes stands off its line's bend, in the tube's half widths: 1 where it runs straight.
    const p = plan.tubes.positions;
    const wide: number[] = [];
    for (let v = 0; v < p.length / 3; v += 16) {
      // A piece's four faces: the first's first corner is one edge, the last's last one the other.
      const [a, b] = [v * 3, (v + 15) * 3];
      // The letters' thick tubes reach out the furthest; the carp's and the thin ones are of other widths.
      if (Math.max(...Array.from({ length: 16 }, (_, k) => p[(v + k) * 3 + 2]!)) < 0.42) continue;
      wide.push(Math.hypot(p[a]! - p[b]!, p[a + 1]! - p[b + 1]!) / 0.096);
    }
    expect(Math.min(...wide)).toBeCloseTo(1, 2);
    expect(Math.max(...wide)).toBeCloseTo(1.8, 2);
    expect(wide.filter((w) => w < 1.2).length).toBeGreaterThan(0.8 * wide.length);
  });
});

describe("the sign in the game", () => {
  const FULL: RendererOptions["look"] = { ink: true, rooms: true, towers: true, facades: true, dusk: true, paint: true, neons: true, wet: true, figures: true };
  const hung = (look: RendererOptions["look"], view: Neon = plate, name = "e7") => {
    const r = nullRenderer(look ? { look } : {});
    r.spawn(7 as EntityId, view, { position: { ...prop.center }, yaw: 0, pitch: 0, speed: 0 });
    const { stage: { scene }, materials } = r as unknown as { stage: Stage; materials: ToonMaterials };
    return { scene, facade: materials.get("facade"), metal: scene.getMeshByName(`${name}-metal`) as Mesh | null, tubes: scene.getMeshByName(`${name}-tubes`) as Mesh | null, board: scene.getMeshByName(`${name}-mesh`) };
  };

  it("is built of tubes in the full look alone, a phone's too; the player's game has the plate with the name", () => {
    const full = hung(FULL);
    expect([full.metal !== null, full.tubes !== null, full.board]).toEqual([true, true, null]);
    expect(full.scene.getMaterialByName("e7-mat")!.pluginManager?.getPlugin("LightMark") ?? null).not.toBeNull();
    for (const look of [undefined, { ...FULL!, rooms: false }]) {
      const plain = hung(look);
      expect([plain.metal, plain.tubes, plain.board !== null]).toEqual([null, null, true]);
      // The plate too says that it is a light where the painted ink is on, and there alone.
      expect(!!plain.scene.getMaterialByName("e7-mat")!.pluginManager?.getPlugin("LightMark")).toBe(look !== undefined);
    }
  });

  it("wears the walls' own material on its sheet metal, and on its tubes the colours painted for them, by their own light", () => {
    const { scene, metal, tubes, facade } = hung(FULL);
    expect(metal!.material).toBe(facade);
    const mat = tubes!.material as StandardMaterial;
    const paint = scene.getTextureByName("e7-tex");
    expect(paint).not.toBeNull();
    expect([mat.emissiveTexture, mat.diffuseTexture]).toEqual([paint, null]);
    expect([mat.disableLighting, mat.backFaceCulling, mat.emissiveColor.asArray()]).toEqual([true, false, [0.45, 0.1, 0.26]]);
  });

  it("is Neon Koi's over the street, not the bar's own neon nor another's sign", () => {
    for (const other of [{ ...plate, facing: "x+" as const }, { ...plate, label: "KLINIKA" }]) expect(hung(FULL, other).metal).toBeNull();
  });

  it("stands on the wall with its back, its tubes over the deptak", () => {
    const { metal, tubes } = hung(FULL);
    const z = (m: Mesh) => {
      m.computeWorldMatrix(true);
      const b = m.getBoundingInfo().boundingBox;
      return [b.minimumWorld.z, b.maximumWorld.z] as const;
    };
    expect(z(metal!)[0]).toBeCloseTo(KOI_SITE.front, 6);
    expect(z(tubes!)[0]).toBeGreaterThan(KOI_SITE.front + 0.3);
  });

  it("reads from the deptak: the plan's left is the reader's left", () => {
    const { tubes } = hung(FULL);
    const p = tubes!.getVerticesData("position")!;
    const own = plan.tubes.positions;
    expect(p[0]).toBeCloseTo(-own[0]!, 5);
    expect(p[2]).toBeCloseTo(own[2]!, 5);
  });

  it("lights the street in the plate's colour as strongly as a plate, from where the old one hung, and the wall right by it with 0.35 of a plate's", () => {
    const r = nullRenderer({ look: FULL });
    const { stage, materials } = r as unknown as { stage: Stage; materials: never };
    const at = new Vector3(prop.center.x, prop.center.y, prop.center.z);
    const sign = buildKoiSign(stage.scene, materials, "sign", plate, at);
    const { close, ...light } = sign.light!;
    expect(light).toEqual(buildNeon(stage.scene, "plate", plate, at, false, 2.02).light);
    const [own, whole] = [propSources(plate, sign.light!, at), propSources(plate, light, at)];
    expect(whole.length).toBeGreaterThan(5);
    own.forEach((s, i) => expect({ ...s, power: s.power / whole[i]!.power }).toEqual({ ...whole[i]!, power: expect.closeTo(s.reach < 5 ? 0.35 : 1, 6) }));
    expect(close).toBeDefined();
    // The street's sources as low as the point light, 2.02 m under the plate; the wall's by the plate itself.
    const middle = (street: boolean) => [Math.min, Math.max].map((of) => of(...own.filter((s) => s.reach > 5 === street).map((s) => s.y))).reduce((a, b) => a + b) / 2;
    expect([middle(true), middle(false)]).toEqual([expect.closeTo(at.y - 2.02, 6), expect.closeTo(at.y, 6)]);
    expect(sign.glowing.map((m) => m.name)).toEqual(["sign-tubes"]);
  });

  it("keeps the pink pool on the paving before the bar as it was under the old plate, in the player's game and in the full look alike; the clinic's light stays by its sign", () => {
    const lit = (look: RendererOptions["look"], view: Neon, y: number) => {
      const r = nullRenderer(look ? { look } : {});
      r.spawn(7 as EntityId, view, { position: { ...prop.center, y }, yaw: 0, pitch: 0, speed: 0 });
      return (r as unknown as { materials: ToonMaterials }).materials.light("e7")!;
    };
    // The old plate hung 3.5 m over the bar's floor, the new one 5.52 m.
    const floor = prop.center.y - 5.52;
    for (const look of [undefined, { ...FULL!, rooms: false }, FULL, { ...FULL!, facades: false }]) {
      const light = lit(look, plate, prop.center.y);
      expect(light.position.y - floor).toBeGreaterThan(3.45);
      expect(light.position.y - floor).toBeLessThan(3.55);
      expect([light.position.x, light.position.z - prop.center.z, light.range, light.intensity]).toEqual([prop.center.x, expect.closeTo(1.2, 6), 11, 0.55]);
      expect(lit(look, { ...plate, label: "KLINIKA" }, floor + 3.4).position.y - floor).toBeCloseTo(3.4, 6);
    }
  });

  it("has a hot core in its tubes, a third of their width and magenta in the letters, not white, the coral on the coral's row", () => {
    const canvases = globalThis as { OffscreenCanvas?: unknown };
    const old = canvases.OffscreenCanvas;
    const { stage, materials } = nullRenderer({ look: FULL }) as unknown as { stage: Stage; materials: never };
    const painted: { x: number; y: number; h: number; color: string }[] = [];
    canvases.OffscreenCanvas = function (width: number, height: number) {
      const ctx = { fillStyle: "", fillRect: (x: number, y: number, _w: number, h: number) => void painted.push({ x, y, h, color: ctx.fillStyle }) };
      return { width, height, getContext: () => ctx };
    };
    try {
      buildKoiSign(stage.scene, materials, "sign", plate, Vector3.Zero());
    } finally {
      canvases.OffscreenCanvas = old;
    }
    const size = Math.max(...painted.map((p) => p.y + p.h));
    for (const row of ["coral", "pink"] as const) {
      // The texture's v runs up from the canvas's foot; the row is well inside its band.
      const y = (1 - TUBE_ROW[row]) * size;
      for (const off of [-0.2, 0.2]) expect(painted.find((p) => y + off * size >= p.y && y + off * size < p.y + p.h)!.y).toBe(painted.find((p) => y >= p.y && y < p.y + p.h)!.y);
      const band = painted.filter((p) => y >= p.y && y < p.y + p.h).sort((a, b) => a.x - b.x);
      const share = (i: number) => band.filter((p) => p.color === [...new Set(band.map((q) => q.color))][i]).length / band.length;
      expect([share(0), share(1), share(2)].reduce((a, b) => a + b)).toBeCloseTo(1, 9);
      expect(share(2), row).toBeGreaterThan(0.25);
      expect(share(2), row).toBeLessThan(0.38);
      expect(share(0), row).toBeGreaterThan(0.3);
      expect(share(0), row).toBeLessThan(0.45);
      expect([...new Set(band.map((p) => p.color))].slice(0, 3), row).toEqual(row === "coral" ? ["#8c2100", "#8c5000", "#8cc686"] : ["#8c1458", "#8c4074", "#8caeaa"]);
    }
  });
});

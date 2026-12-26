import { describe, expect, it } from "vitest";
import { type MapBuilding, type WorldPassage, PLAIN_WALL, facadeFrame, frameWallMeta, plainMeta, seedBin, trimMeta } from "../src/renderer/mapcity/facade-frame";
import { planNearBuilding } from "../src/renderer/mapcity/facade-plan";
import { darken } from "../src/renderer/mapcity/facade-style";
import { planPassages } from "../src/renderer/mapcity/passage-plan";
import { cleanRing } from "../src/renderer/mapcity/polygon";
import { type LandmarkFrame } from "../src/renderer/mapcity/landmarks";
import { churchRoof } from "../src/renderer/mapcity/landmarks/church-roof";
import { battlements } from "../src/renderer/mapcity/landmarks/elevation";
import { SWATCH, helmet } from "../src/renderer/mapcity/landmarks/kit";
import { MeshSink, hexColor } from "../src/renderer/mesh-sink";
import { cityAround, near3 } from "./landmark-fixture";
import { SEED, wall } from "./painted-wall";
import { built, houses } from "./superstructure-kinds";
import { toonPixel } from "./toon-pixel";

/** Which of a building's faces the painted look takes for a trim and which for a wall without windows (`PLAIN_WALL`, ADR-0143 P1d-1): a trim is calm, a wall has the patches and the strokes. */

const calm = (meta: readonly number[]): boolean => wall(() => [0.5, 0.5, 0.5], { meta }).out["stucco"] === 1;
const known = new Map<string, boolean>();
interface Face {
  readonly calm: boolean;
  /** Without windows, not a roof nor a pane. */
  readonly bare: boolean;
  readonly color: string;
  /** Upwards share of its normal, its middle and its area. */
  readonly up: number;
  readonly at: { readonly x: number; readonly y: number; readonly z: number };
  readonly area: number;
}
const key = (c: ArrayLike<number>, i = 0) => [c[i]!, c[i + 1]!, c[i + 2]!].map((x) => x.toFixed(3)).join(" ");
const facesOf = (s: MeshSink): Face[] => Array.from({ length: s.indices.length / 3 }, (_, t) => {
  const [a, b, c] = [0, 1, 2].map((k) => s.indices[t * 3 + k]!) as [number, number, number];
  const p = (i: number, k: number) => s.positions[i * 3 + k]!;
  const [u, v] = [b, c].map((i) => [0, 1, 2].map((k) => p(i, k) - p(a, k))) as [number[], number[]];
  const meta = [s.uvs2[a * 2]!, s.uvs2[a * 2 + 1]!];
  const id = meta.join(" ");
  if (!known.has(id)) known.set(id, calm(meta));
  return {
    calm: known.get(id)!, bare: meta[1]! % 32 < 1, color: key(s.colors, a * 4), up: s.normals[a * 3 + 1]!,
    at: { x: (p(a, 0) + p(b, 0) + p(c, 0)) / 3, y: (p(a, 1) + p(b, 1) + p(c, 1)) / 3, z: (p(a, 2) + p(b, 2) + p(c, 2)) / 3 },
    area: Math.hypot(u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!) / 2,
  };
});
const upright = (f: Face) => Math.abs(f.up) < 0.01;
/** A 20 by 10 m tenement, eaves at 12 m. */
const house = (more: Partial<MapBuilding> = {}): MapBuilding => ({ id: 3, ring: cleanRing([{ x: 0, z: 0 }, { x: 20, z: 0 }, { x: 20, z: 10 }, { x: 0, z: 10 }]), base: 0, foot: 0, height: 12, levels: 3, use: "residential", look: 0x5eed, ...more });

describe("the marks of a wall without windows and of a trim", () => {
  it("are in the seed's bin, on a monument too, and all but the paint read the same seed", () => {
    expect(trimMeta(SEED)).toEqual([0, seedBin(SEED)]);
    for (const seed of [0, SEED, 1]) expect([trimMeta(seed)[1], plainMeta(seed)[1]].map((y) => Math.floor(y * 256))).toEqual([Math.floor(seedBin(seed) * 256), Math.floor(seedBin(seed) * 256)]);
    for (const monument of [0, 32]) {
      const at = (share: number, x = 0) => calm([x, (Math.floor(SEED * 256) + share) / 256 + monument]);
      expect([at(0), at(0.5), at(0.64), at(0.66), at(PLAIN_WALL), at(0.95)], String(monument)).toEqual([true, true, true, false, false, false]);
      // In the numbers of the graphics card, and whatever the surface.
      for (const x of [0, 0.5, 256]) expect([trimMeta, plainMeta].map((of) => calm([x, Math.fround(of(SEED)[1] + monument)]))).toEqual([true, false]);
    }
  });

  it("change no pixel of the player's game, nor of its rooms, its dusk and its panes without the paint", () => {
    const at = (meta: readonly number[], defines: readonly string[], q: readonly number[], n: readonly number[]) => toonPixel({ defines: ["FACADE", ...defines], with: { vUV2: [...meta], vUV: [...q], vNormal: [...n], vWorldPos: [q[0]!, q[1]!, 0], cameraPosition: [1, 3, 6] } });
    const lit = new Set<string>();
    for (const defines of [[], ["DUSK"], ["DUSK", "ROOMS", "PANES"]]) for (const seed of [0.02, SEED, 0.83]) for (const q of [[0.4, 0.3], [2.3, 4.1], [5.7, 9.6]]) for (const n of [[0, 0, 1], [0, 1, 0]]) {
      const color = at(trimMeta(seed), defines, q, n);
      expect(at(plainMeta(seed), defines, q, n), `${defines} ${seed} ${q} ${n}`).toEqual(color);
      lit.add(color.join(" "));
    }
    expect(lit.size).toBeGreaterThan(5);
    // The grime down a wall goes by the seed itself, a step as fine as this one would show within a metre or two.
    const row = (meta: readonly number[]) => Array.from({ length: 240 }, (_, i) => at(meta, [], [0.05 * i, 4.1], [0, 0, 1])[0]);
    expect(new Set(row(trimMeta(SEED))).size).toBeGreaterThan(1);
    expect(row(plainMeta(SEED))).toEqual(row(trimMeta(SEED)));
  });

  it("are written by the plans: an attic over the eaves is a wall, its cornices are trims", () => {
    const f = facadeFrame(house(), () => null);
    const sink = new MeshSink();
    planNearBuilding(sink, { ...f, eave: 10.5, top: 12, style: { ...f.style, attic: "crenel", atticHeight: 1.2 } });
    const attic = facesOf(sink).filter((t) => upright(t) && t.at.y > 10.6 && t.at.y < 11.9);
    const plaster = attic.filter((t) => t.color === key(hexColor(f.style.plaster)));
    // From the street, and its other side over the roof.
    const inner = plaster.filter((t) => t.at.x > 0.2 && t.at.x < 19.8 && t.at.z > 0.2 && t.at.z < 9.8);
    expect([inner.length, plaster.length]).toEqual([8, 16]);
    expect(plaster.every((t) => !t.calm)).toBe(true);
    const trims = facesOf(sink).filter((t) => t.color === key(hexColor(f.style.trim)) && upright(t));
    expect(trims.length).toBeGreaterThan(8);
    expect(trims.every((t) => t.calm)).toBe(true);
  });

  it("are the wall's on a gable, and on a blind house's own walls", () => {
    const f = facadeFrame(house({ roof: 4, roofShape: "gabled" }), () => null);
    const sink = new MeshSink();
    planNearBuilding(sink, f);
    const gable = facesOf(sink).filter((t) => upright(t) && t.color === key(hexColor(f.style.plaster)) && t.at.y > 12.5);
    expect(gable.length).toBeGreaterThan(1);
    expect(gable.every((t) => !t.calm)).toBe(true);
    const blind = { ...f, style: { ...f.style, window: 0, shopfront: false }, walls: f.walls.map((w) => ({ ...w, bay: 0 })) } as typeof f;
    for (const w of blind.walls) expect(calm(frameWallMeta(blind, w))).toBe(false);
    for (const w of f.walls) expect((frameWallMeta(f, w)[1] * 256) % 1).toBeCloseTo(w.bay > 0 ? 0.5 : PLAIN_WALL, 9);
  });

  it("are the wall's in a passage, on its sides, its vault and over its arch, and a trim's on the arch round its mouth", () => {
    const passage: WorldPassage = { from: { x: 10, z: -0.01 }, to: { x: 10, z: 10.01 }, width: 3, floor: [0, 0], spring: 2.4, crown: 4 };
    const f = facadeFrame(house({ passages: [passage] }), () => null);
    const sink = new MeshSink();
    planPassages(sink, f);
    const faces = facesOf(sink);
    const of = (hex: string) => faces.filter((t) => t.color === key(hexColor(hex)));
    for (const hex of [darken(f.style.plaster, 0.12), darken(f.style.plaster, 0.28), f.style.plinth]) {
      expect(of(hex).length, hex).toBeGreaterThan(3);
      expect(of(hex).every((t) => !t.calm), hex).toBe(true);
    }
    expect(of(f.style.trim).length).toBeGreaterThan(10);
    expect(of(f.style.trim).every((t) => t.calm)).toBe(true);
  });
});

describe("the marks of the landmarks", () => {
  it("are the wall's on the castle's walls, its attic and its turrets, a trim's on what is cut into them", () => {
    const f = cityAround(887.6, 234).frameOf("w48500136") as LandmarkFrame;
    const faces = facesOf(near3(f)).filter(upright);
    const plaster = faces.filter((t) => t.color === key(hexColor(f.style.plaster)) && t.area > 1);
    expect(plaster.length).toBeGreaterThan(100);
    expect(plaster.filter((t) => t.calm)).toEqual([]);
    // The two turrets either side of the gate, up to their merlons.
    for (const c of [{ x: 836.8, z: 245.2 }, { x: 836.4, z: 230.3 }]) {
      const turret = faces.filter((t) => t.color === key(hexColor(f.style.plaster)) && Math.hypot(t.at.x - c.x, t.at.z - c.z) < 2.6 && t.at.y > f.top + 1);
      expect(turret.length).toBeGreaterThan(16);
      expect(turret.filter((t) => !t.calm).length).toBeGreaterThan(0.6 * turret.length);
    }
    expect(faces.filter((t) => t.calm).length).toBeGreaterThan(100);
  });

  it("are the wall's on the towers: the copper over the town hall's, the helmet of Brama Krakowska, the spire and its gables", () => {
    const steep = (x: number, z: number, id: string, hex: string, least: number) => facesOf(near3(cityAround(x, z).frameOf(id))).filter((t) => Math.abs(t.up) < 0.5 && t.color === key(hexColor(hex)) && t.area > least);
    for (const [name, faces, count] of [
      ["Nowy Ratusz", steep(416.1, -69.6, "w619138854", SWATCH.patina, 0.6), 8],
      ["Brama Krakowska", steep(472.6, -91.2, "w617878341", SWATCH.patina, 0.3), 24],
      ["the spire", steep(586.4, -147.3, "w66286371", SWATCH.patina, 10), 8],
      ["its gables", steep(586.4, -147.3, "w66286371", SWATCH.plasterTrim, 20), 4],
    ] as const) {
      expect(faces.length, name).toBeGreaterThanOrEqual(count);
      expect(faces.filter((t) => t.calm), name).toEqual([]);
    }
  });

  it("are the wall's on a helmet's bell and onion, a trim's on its lantern and its point", () => {
    const f = cityAround(472.6, -91.2).frameOf("w617878341") as LandmarkFrame;
    const crown = f.landmark.part.crown;
    if (crown.kind !== "helm") throw new Error(crown.kind);
    const height = f.b.roof!;
    const sink = new MeshSink();
    helmet(sink, f, crown.profile, height, [1, 0, 0, 0], [0, 1, 0, 0], true);
    const of = (color: readonly number[]) => facesOf(sink).filter((t) => t.color === key(color)).map((t) => ({ calm: t.calm, up: (t.at.y - f.top) / height }));
    const [copper, trim] = [of([1, 0, 0]), of([0, 1, 0])];
    const { lantern, onion } = crown.profile;
    const parts = { bell: copper.filter((t) => t.up < lantern[0]), onion: copper.filter((t) => t.up > lantern[1] && t.up < onion), point: copper.filter((t) => t.up > onion), lantern: trim };
    expect(Object.fromEntries(Object.entries(parts).map(([part, of]) => [part, [of.length > 10, of.every((t) => t.calm), of.some((t) => t.calm)]]))).toEqual({ bell: [true, false, false], onion: [true, false, false], point: [true, true, true], lantern: [true, true, true] });
  });

  it("are the wall's on a church's domes and its ridge turret, a trim's on the domes' cornices", () => {
    const f = cityAround(615, -184).frameOf("w617763433") as LandmarkFrame;
    const spec = f.landmark.part.tier.roofscape!;
    const sink = new MeshSink();
    churchRoof(sink, f, spec);
    const faces = facesOf(sink).filter((t) => Math.abs(t.up) < 0.5);
    const round = (o: { x: number; z: number }, r: number, hex: string, least: number) => faces.filter((t) => Math.hypot(t.at.x - o.x, t.at.z - o.z) < r && t.color === key(hexColor(hex)) && t.area > least);
    const { turret } = spec;
    for (const hex of [f.style.plaster, SWATCH.patina]) {
      const parts = [round(turret!, 1.1, hex, 0.2), ...spec.domes.map((d) => round(d, d.r + 0.05, hex, 0.5))];
      for (const part of parts) {
        expect(part.length, hex).toBeGreaterThanOrEqual(8);
        expect(part.filter((t) => t.calm), hex).toEqual([]);
      }
    }
    const cornices = round(spec.domes[0]!, spec.domes[0]!.r + 0.2, SWATCH.plasterTrim, 0);
    expect(cornices.length).toBeGreaterThanOrEqual(16);
    expect(cornices.every((t) => t.calm)).toBe(true);
  });

  it("are the wall's on battlements, whose merlons keep the grain they had", () => {
    const f = cityAround(887.6, 234).frameOf("w48500136") as LandmarkFrame;
    const sink = new MeshSink();
    battlements(sink, f, 1, 2, [0.5, 0.4, 0.3, 0], [0.2, 0.2, 0.2, 0]);
    const merlons = facesOf(sink).filter((t) => t.color === key([0.5, 0.4, 0.3]));
    expect(merlons.length).toBeGreaterThan(20);
    expect(merlons.every((t) => !t.calm)).toBe(true);
    // Under a part lifted over them the wall goes on to the top in one piece.
    const under = new MeshSink();
    battlements(under, { ...f, landmark: { ...f.landmark, above: [f.b.ring] } }, 1, 2, [0.5, 0.4, 0.3, 0], [0.2, 0.2, 0.2, 0]);
    const wall = facesOf(under).filter((t) => t.color === key([0.5, 0.4, 0.3]));
    expect(wall.length).toBeGreaterThan(8);
    expect(wall.every((t) => !t.calm)).toBe(true);
  });
});

describe("the marks of the superstructures of 2077", () => {
  const TRIMS = new Set(["cornice", "sill", "pilaster", "hoop", "railing", "seam", "surround", "deck", "post", "girder", "lantern frame", "pinnacle"]);
  const BODIES = new Set(["wall", "great tank", "pier", "arch", "side arch", "blind arch", "saw roof", "roof", "capsule", "flank", "shaft", "council lantern", "tank", "water main"]);

  it("are the wall's on each body, a trim's on the frames, the steel and the bands", () => {
    const seen = new Set<string>();
    for (const h of houses()) for (const level of ["full", "far"] as const) {
      const { ledger, solid } = built(h, level);
      const faces = facesOf(solid);
      expect(ledger.faces.length, h.d.id).toBe(faces.length);
      ledger.faces.forEach(({ part }, i) => {
        if (!TRIMS.has(part) && !BODIES.has(part)) return;
        seen.add(part);
        // A wall with windows may go by the name of the seam beside it; the arches of an arcade are their keystones.
        if (!faces[i]!.bare) return;
        if (faces[i]!.calm !== (TRIMS.has(part) || (part === "arch" && h.d.type === "arkada"))) throw new Error(`${h.d.id} ${level}: ${part} is ${faces[i]!.calm ? "calm" : "painted"}`);
      });
    }
    expect([...BODIES].filter((part) => !seen.has(part))).toEqual([]);
  });
});

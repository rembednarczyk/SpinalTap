import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { segmentDistance } from "../../../packages/core/src/math/geometry2d.ts";
import { GRAFFITI_TABLE, graffitiLayout } from "../../../packages/core/src/world/decals.ts";
import { TERRITORIES } from "../../../packages/core/src/world/territories.ts";
import type { LublinChunkData } from "../../../packages/sim/src/content/lublin/types.ts";
import { TERRITORY_GROUPS } from "../../../packages/sim/src/content/territory-groups.ts";
import { churchHouses, loadChurchLand } from "../src/church-land.ts";
import { type Pt, pointInRing } from "../src/geometry.ts";
import { masonryBefore } from "../src/graffiti-clear.ts";
import { BY_THE_WAY, GANG_REACH, GLOW_APART, SAME_APART } from "../src/graffiti-plan.ts";
import { WORD_APART, wordOf } from "../src/graffiti-paint.ts";
import { wayAway } from "../src/graffiti-way.ts";
import { REPO } from "../src/paths.ts";
import { loadRegister } from "../src/register.ts";

/** The graffiti of the shipped map (ADR-0143 P3i): the promises of the plan, read back from the tiles the game loads. */

const DIR = join(REPO, "packages/app/public/map");
const tiles = <T>(end: string): T[] => readdirSync(DIR).filter((f) => f.endsWith(end)).map((f) => JSON.parse(readFileSync(join(DIR, f), "utf8")) as T);
interface House {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly y: number;
  readonly plinth: number;
  readonly height: number;
  readonly outline: readonly number[];
  readonly listed?: boolean;
}
const chunks = tiles<{ chunks: { id: string; district: string; buildings: House[]; barriers?: LublinChunkData["barriers"] }[] }>(".chunks.json").flatMap((t) => t.chunks);
const houses = chunks.flatMap((c) => c.buildings);
const district = new Map(chunks.map((c) => [c.id, c.district]));
const pieces = tiles<{ props: Record<string, { graffiti?: number[] }> }>(".props.json").flatMap((t) =>
  Object.entries(t.props).flatMap(([chunk, p]) =>
    Array.from({ length: (p.graffiti?.length ?? 0) / 5 }, (_, i) => {
      const [x, y, z, yaw, variant] = p.graffiti!.slice(i * 5, i * 5 + 5) as [number, number, number, number, number];
      return { ...graffitiLayout(variant), chunk, x, y, z, yaw };
    })));

/** The house whose wall is nearest to a piece. */
const houseAt = (p: { readonly x: number; readonly z: number }): { readonly id: string; readonly listed: boolean; readonly away: number } => {
  let best = { id: "", listed: false, away: Infinity };
  for (const b of houses) {
    if (Math.abs(b.x - p.x) > 120 || Math.abs(b.z - p.z) > 120) continue;
    const o = b.outline;
    for (let i = 0; i < o.length; i += 2) {
      const j = (i + 2) % o.length;
      const away = segmentDistance(p.x, p.z, b.x + o[i]!, b.z + o[i + 1]!, b.x + o[j]!, b.z + o[j + 1]!);
      if (away < best.away) best = { id: b.id, listed: b.listed === true, away };
    }
  }
  return best;
};
const apart = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
/** The places are kept to a centimetre. */
const ROUNDED = 0.02;

describe("the graffiti of the shipped map", () => {
  it("is on no house of the register of monuments, sure or doubtful, nor in the Old Town", () => {
    const register = loadRegister();
    const monuments = new Set([...register.houses, ...register.doubtful].map((h) => h.id));
    expect(monuments.size).toBeGreaterThanOrEqual(150);
    expect(pieces.length).toBeGreaterThan(300);
    for (const p of pieces) {
      const house = houseAt(p);
      expect(house.away, `${p.x}, ${p.z}`).toBeLessThan(1);
      expect(house.listed || monuments.has(house.id), `${GRAFFITI_TABLE[p.design]!.name} ${house.id}`).toBe(false);
      expect(["kanal", "chopina", "niecala"]).not.toContain(district.get(p.chunk));
    }
  });

  it("is on no house on church land (13 pieces on six of them before the curator's check)", () => {
    const church = churchHouses(chunks as never, loadChurchLand());
    expect(["w73822967", "w360030903", "w804725595", "w73824466", "w73824469", "w67508936"].filter((id) => !church.has(id))).toEqual([]);
    expect(pieces.map((p) => houseAt(p).id).filter((id) => church.has(id))).toEqual([]);
  });

  it("is behind no masonry wall of the map nor in a taller house beside it, along all its width", () => {
    const hides = masonryBefore(chunks);
    const outlines = houses.map((b) => ({ b, ring: Array.from({ length: b.outline.length / 2 }, (_, i): Pt => ({ x: b.x + b.outline[i * 2]!, z: b.z + b.outline[i * 2 + 1]! })) }));
    const lost: string[] = [];
    for (const p of pieces) {
      const n = { x: Math.sin(p.yaw), z: Math.cos(p.yaw) };
      const at = (u: number): Pt => ({ x: p.x + n.z * u, z: p.z - n.x * u });
      const name = `${GRAFFITI_TABLE[p.design]!.name} ${p.x}, ${p.z}`;
      if (hides(at, -p.width / 2, p.width / 2, n, p.lift)) lost.push(`${name}: a wall`);
      const near = outlines.filter(({ b }) => Math.hypot(b.x - p.x, b.z - p.z) < 120 && b.y + b.plinth + b.height > p.y + p.lift);
      // Just before the paint on the wall and on its plinth band, 8 cm off it.
      const before = [0.03, 0.09].flatMap((out) => Array.from({ length: 41 }, (_, i) => at((i / 40 - 0.5) * p.width)).map((q) => ({ x: q.x + n.x * out, z: q.z + n.z * out })));
      if (before.some((q) => near.some(({ ring }) => pointInRing(q, ring)))) lost.push(`${name}: a house`);
    }
    expect(lost).toEqual([]);
  });

  it("keeps every design 60 m from itself and every word 15 m, and uses all but the hand with the sockets", () => {
    for (const [i, a] of pieces.entries()) for (const b of pieces.slice(i + 1)) {
      if (a.design === b.design) expect(apart(a, b), GRAFFITI_TABLE[a.design]!.name).toBeGreaterThan(SAME_APART - ROUNDED);
      if (wordOf(a.design) === wordOf(b.design)) expect(apart(a, b), wordOf(a.design)).toBeGreaterThan(WORD_APART - ROUNDED);
    }
    // The dark hand shows on few walls (`CONTRAST`), and none of them is free and in view.
    const used = new Set(pieces.map((p) => p.design));
    expect(GRAFFITI_TABLE.filter((_, design) => !used.has(design)).map((d) => d.name)).toEqual(["porty"]);
  });

  it("paints a design as wide as its kind is painted", () => {
    for (const p of pieces) {
      const d = GRAFFITI_TABLE[p.design]!;
      expect(p.width >= d.from && p.width <= d.to, `${d.name} ${p.width}`).toBe(true);
    }
  });

  it("has the user's three names by the way of the main jobs, big, fresh and in their own colours", () => {
    for (const name of ["remur", "nana", "akira"]) {
      const by = pieces.filter((p) => GRAFFITI_TABLE[p.design]!.name === name && wayAway(p) <= BY_THE_WAY);
      expect(by.some((p) => p.age === 0 && p.hue === 0 && p.layer === 0), name).toBe(true);
    }
  });

  it("marks Hebi's ground near its people alone, and lets one piece shine in a view of a street", () => {
    const hebi = TERRITORY_GROUPS.filter((g) => TERRITORIES[g.territory].faction === "hebi").map((g) => g.core);
    const marks = pieces.filter((p) => GRAFFITI_TABLE[p.design]!.kind === "hebi");
    expect(marks.length).toBeGreaterThan(3);
    for (const m of marks) expect(Math.min(...hebi.map((h) => apart(h, m)))).toBeLessThan(GANG_REACH + ROUNDED);
    const glow = pieces.filter((p) => p.glow);
    for (const [i, a] of glow.entries()) for (const b of glow.slice(i + 1)) expect(apart(a, b)).toBeGreaterThan(GLOW_APART - ROUNDED);
  });
});

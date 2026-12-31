/**
 * Walls painted year after year (ADR-0143 P3i): the old pieces side by side, close and uneven, the younger ones over their
 * edges, a tag across a throw-up, stickers on a border. Everything else keeps off what is painted; only here one goes over another.
 */
import { GRAFFITI_TABLE, type GraffitiKind, graffitiHeight } from "../../../packages/core/src/world/decals.ts";
import type { Pt } from "./geometry.ts";
import { type DecalSpot, HAND_KINDS, type Hand, type Painted, fitsOn, kindOf, nearest } from "./graffiti-paint.ts";
import { unit } from "./props-place.ts";

/** How many such walls, how far apart, how long and high at least (m), and how many pieces one takes. */
const WALLS = { count: 16, apart: 36, long: 5.5, high: 1.9, most: 9 } as const;
/** How much of the older piece the younger one takes, and how many go over others on a wall. */
export const COVERS = [0.15, 0.4] as const;
const OVER = 3;
const BASE: ReadonlySet<GraffitiKind> = new Set(["piece", "wild", "throwup", "buff"]);
/** Nobody writes over the names of the user. */
const NAMES: ReadonlySet<string> = new Set(["remur", "nana", "akira"]);
const isName = (p: Painted): boolean => NAMES.has(GRAFFITI_TABLE[p.design]!.name);

const area = (p: { readonly width: number; readonly bottom: number; readonly top: number }): number => p.width * (p.top - p.bottom);
const shared = (p: Omit<Painted, "design" | "age" | "layer">, q: Omit<Painted, "design" | "age" | "layer">): number =>
  Math.max(0, Math.min(p.u + p.width / 2, q.u + q.width / 2) - Math.max(p.u - p.width / 2, q.u - q.width / 2)) * Math.max(0, Math.min(p.top, q.top) - Math.max(p.bottom, q.bottom));

/** The designs a hand would take here, by its whim; none of those too near one like it. */
const whims = (hand: Hand, s: DecalSpot, k: string, kinds: (kind: GraffitiKind, name: string) => boolean): number[] =>
  GRAFFITI_TABLE.flatMap((d, design) => (kinds(d.kind, d.name) && hand.like(design, s.at((s.u0 + s.u1) / 2)) >= hand.apart(design) ? [design] : [])).sort((a, b) => unit(`${k}:${a}`) - unit(`${k}:${b}`));

/** The old ones, side by side from the stretch's start. */
const bottomRow = (hand: Hand, s: DecalSpot): Painted[] => {
  const out: Painted[] = [];
  let u0 = s.u0 + unit(`${s.key}:start`) * 0.6;
  for (let i = 0; i < 4 && s.u1 - u0 > 1.7; i++) {
    const rest = { ...s, u0 };
    const got = whims(hand, s, `${s.key}:b${i}`, (kind) => BASE.has(kind)).reduce<Painted | null>((done, design) => {
      const fit = done ? null : fitsOn(rest, design);
      if (fit === null) return done;
      const { from } = GRAFFITI_TABLE[design]!;
      const width = Math.max(from, fit - unit(`${s.key}:${i}:w`) * 0.3 * (fit - from));
      const bottom = s.bottom + unit(`${s.key}:${i}:y`) * Math.max(0, Math.min(1, s.cap - s.bottom - graffitiHeight(design, width) - 0.12));
      return hand.paint(s, design, u0 + width / 2 + 0.05, width, bottom, { age: unit(`${s.key}:${i}:old`) < 0.55 ? 1 : 2 });
    }, null);
    if (!got) break;
    out.push(got);
    u0 = got.u + got.width / 2 + unit(`${s.key}:${i}:gap`) * 0.6;
  }
  return out;
};

/** A younger one over the edge or the face of `under`, off the other young ones and the names; of no old one is more hidden than `COVERS`. */
const paintOver = (hand: Hand, s: DecalSpot, under: Painted, old: readonly Painted[], young: readonly Painted[], k: string): Painted | null => {
  for (const design of whims(hand, s, k, (kind) => kind === "tag" || kind === "throwup" || kind === "poster").slice(0, 12)) {
    const { from, to } = GRAFFITI_TABLE[design]!;
    const byHand = HAND_KINDS.has(kindOf(design));
    for (let i = 0; i < 40; i++) {
      const r = (what: string): number => unit(`${k}:${design}:${i}:${what}`);
      const width = Math.round((from + r("w") * (to - from)) * 10) / 10;
      const height = graffitiHeight(design, width);
      const u = under.u + (r("u") - 0.5) * (under.width + width * 0.9);
      const bottom = byHand ? s.ground(u) + 1.1 + r("y") * 0.9 - height / 2 : s.bottom + r("y") * Math.max(0, s.cap - s.bottom - height - 0.12);
      const p = { u, width, bottom, top: bottom + height };
      const covers = shared(p, under) / area(under);
      if (covers < COVERS[0] || covers > COVERS[1] || young.some((q) => shared(p, q) > 0)) continue;
      if (old.some((q) => shared(p, q) > 0 && (isName(q) || [p, ...young].reduce((sum, y) => sum + shared(y, q), 0) > COVERS[1] * area(q)))) continue;
      const got = hand.paint(s, design, u, width, bottom, { on: under, age: Math.max(0, under.age - 1) });
      if (got) return got;
    }
  }
  return null;
};

/** Small ones in the room that is left, near the wall's ends first. */
const fillIn = (hand: Hand, s: DecalSpot, all: readonly Painted[], k: string): Painted | null => {
  for (const design of whims(hand, s, k, (kind) => HAND_KINDS.has(kind)).slice(0, 8)) {
    const { from, to } = GRAFFITI_TABLE[design]!;
    for (let i = 0; i < 10; i++) {
      const width = Math.round((from + unit(`${k}:${design}:${i}:w`) * (to - from) * 0.6) * 10) / 10;
      const height = graffitiHeight(design, width);
      const t = unit(`${k}:${design}:${i}:u`);
      const u = s.u0 + width / 2 + (i % 2 ? t * 0.15 : 1 - t * 0.15) * (s.u1 - s.u0 - width);
      const bottom = s.ground(u) + 1.1 + unit(`${k}:${design}:${i}:y`) * 0.9 - height / 2;
      if (all.some((q) => shared({ u, width: width + 0.1, bottom: bottom - 0.05, top: bottom + height + 0.05 }, q) > 0)) continue;
      const got = hand.paint(s, design, u, width, bottom, { age: unit(`${k}:old`) < 0.6 ? 0 : 1 });
      if (got) return got;
    }
  }
  return null;
};

/** Paints the layered walls; where they are, and `take` for each stretch they took. */
export const paintLayers = (hand: Hand, spots: readonly DecalSpot[], take: (s: DecalSpot) => void): Pt[] => {
  const walls = spots
    .filter((s) => s.share > 0 && s.zone === "street" && s.u1 - s.u0 >= WALLS.long && s.cap - s.bottom >= WALLS.high && s.seen((s.u0 + s.u1) / 2, s.bottom + 1) >= 10)
    .sort((a, b) => b.share * (b.u1 - b.u0) * (0.6 + unit(`${b.key}:wall`)) - a.share * (a.u1 - a.u0) * (0.6 + unit(`${a.key}:wall`)) || (a.key < b.key ? -1 : 1));
  const done: Pt[] = [];
  for (const s of walls) {
    const at = s.at((s.u0 + s.u1) / 2);
    if (done.length >= WALLS.count) break;
    if (nearest(done, at) < WALLS.apart) continue;
    const old = bottomRow(hand, s);
    take(s);
    if (old.length === 0) continue;
    const young: Painted[] = [];
    for (let i = 0; i < OVER * 4 && young.length < OVER; i++) {
      const under = old[i % old.length]!;
      if (isName(under)) continue;
      const got = paintOver(hand, s, under, old, young, `${s.key}:o${i}`);
      if (got) young.push(got);
    }
    const small: Painted[] = [];
    for (let i = 0; i < 3 && old.length + young.length + small.length < WALLS.most; i++) {
      const got = fillIn(hand, s, [...old, ...young, ...small], `${s.key}:f${i}`);
      if (got) small.push(got);
    }
    done.push(at);
  }
  return done;
};

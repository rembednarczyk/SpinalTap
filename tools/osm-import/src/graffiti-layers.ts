/**
 * Walls painted year after year (ADR-0143 P3i): the old pieces side by side, close and uneven, the younger ones over their
 * edges, a tag across a throw-up, stickers on a border. Everything else keeps off what is painted; only here one goes over another.
 */
import { GRAFFITI_TABLE, type GraffitiKind, graffitiHeight } from "../../../packages/core/src/world/decals.ts";
import type { Pt } from "./geometry.ts";
import { type DecalSpot, HAND_KINDS, type Hand, type Painted, fitsOn, kindOf, nearest } from "./graffiti-paint.ts";
import { seenOnWay } from "./graffiti-way.ts";
import { unit } from "./props-place.ts";

/** How many such walls, how far apart, how long and high at least (m; by the way of the main jobs also so high), and how many pieces one takes. */
const WALLS = { count: 16, apart: 36, long: 5.5, high: 1.9, most: 9, way: 1.25 } as const;
/** How many of them stand by the way of the main jobs, and how near a lamp or a lit board makes a wall one for the night (m). */
const BY_WAY = 4;
const LIT = 9;
/** How much of an older piece's width the younger ones take at most, a letter or so, and one of them at least; and how many go over others on a wall. */
export const COVERS = [0.1, 0.28] as const;
const OVER = 3;
/** And of a throw-up a poster or another throw-up takes less than its first letter, or the word is lost. */
export const WORD_COVER = 0.15;
const OPAQUE: ReadonlySet<GraffitiKind> = new Set(["poster", "throwup"]);
/** Down the row two stand close, then there is a gap (m, from and how much more); the middles of neighbours are so far apart where the wall is high enough. */
export const ROW = { close: [0.4, 0.6], wide: [6, 2], high: 0.4 } as const;
const BASE: ReadonlySet<GraffitiKind> = new Set(["piece", "wild", "throwup", "buff"]);
/** Nobody writes over the names of the user, nor over the two that took a whole night. */
const WHOLE: ReadonlySet<string> = new Set(["remur", "nana", "akira", "zgrzyt", "kabel"]);
const isWhole = (p: Painted): boolean => WHOLE.has(GRAFFITI_TABLE[p.design]!.name);

type Rect = Omit<Painted, "design" | "age" | "layer">;
const isOver = (p: Rect, q: Rect): boolean => Math.min(p.u + p.width / 2, q.u + q.width / 2) > Math.max(p.u - p.width / 2, q.u - q.width / 2) && Math.min(p.top, q.top) > Math.max(p.bottom, q.bottom);
/** The share of a piece's width that those over it take. */
export const coveredBy = (q: Rect, young: readonly Rect[]): number => {
  const over = young.filter((p) => isOver(p, q));
  const n = 100;
  return Array.from({ length: n }, (_, i) => q.u - q.width / 2 + ((i + 0.5) / n) * q.width).filter((u) => over.some((p) => Math.abs(u - p.u) < p.width / 2)).length / n;
};

/** How much of `q` the design may take, and does it with those there take more? */
const mostOver = (design: number, q: Painted): number => (OPAQUE.has(kindOf(design)) && kindOf(q.design) === "throwup" ? WORD_COVER : COVERS[1]);
const isLost = (q: Painted, young: readonly (Rect & { readonly design: number })[]): boolean =>
  coveredBy(q, young) > COVERS[1] || (kindOf(q.design) === "throwup" && coveredBy(q, young.filter((p) => OPAQUE.has(kindOf(p.design)))) > WORD_COVER);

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
      const free = Math.max(0, Math.min(1, s.cap - s.bottom - graffitiHeight(design, width) - 0.12));
      const last = out.at(-1);
      // As high as the hand first goes, or where it is off the last one's height.
      const off = (up: number): number => (last ? Math.abs(s.bottom + up * free + graffitiHeight(design, width) / 2 - (last.bottom + last.top) / 2) : Infinity);
      const ups = [unit(`${s.key}:${i}:y`), 0, 1];
      const bottom = s.bottom + free * (ups.find((up) => off(up) >= ROW.high) ?? ups.reduce((m, up) => (off(up) > off(m) ? up : m)));
      return hand.paint(s, design, u0 + width / 2 + 0.05, width, bottom, { age: unit(`${s.key}:${i}:old`) < 0.55 ? 1 : 2 });
    }, null);
    if (!got) break;
    out.push(got);
    const end = got.u + got.width / 2;
    const [wide, close] = [ROW.wide, ROW.close].map(([from, more]) => end + from + unit(`${s.key}:${i}:gap`) * more) as [number, number];
    u0 = i % 2 === 1 && s.u1 - wide > 1.8 ? wide : close;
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
      const most = mostOver(design, under);
      const over = (COVERS[0] + r("over") * (most - COVERS[0])) * under.width;
      const small = width <= most * under.width;
      const u = small ? under.u + (r("u") - 0.5) * (under.width - width) : under.u + (r("u") < 0.5 ? -1 : 1) * ((under.width + width) / 2 - over);
      const bottom = byHand ? s.ground(u) + 1.1 + r("y") * 0.9 - height / 2 : s.bottom + r("y") * Math.max(0, s.cap - s.bottom - height - 0.12);
      const p = { design, u, width, bottom, top: bottom + height };
      if (!isOver(p, under) || young.some((q) => isOver(p, q))) continue;
      if (old.some((q) => isOver(p, q) && (isWhole(q) || isLost(q, [p, ...young])))) continue;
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
      if (all.some((q) => isOver({ u, width: width + 0.1, bottom: bottom - 0.05, top: bottom + height + 0.05 }, q))) continue;
      const got = hand.paint(s, design, u, width, bottom, { age: unit(`${k}:old`) < 0.6 ? 0 : 1 });
      if (got) return got;
    }
  }
  return null;
};

/** Paints the layered walls; where they are, and `take` for each stretch they took. */
export const paintLayers = (hand: Hand, spots: readonly DecalSpot[], take: (s: DecalSpot) => void): Pt[] => {
  const middle = (s: DecalSpot): number => (s.u0 + s.u1) / 2;
  const worth = (s: DecalSpot): number => s.share * (s.u1 - s.u0) * (0.6 + unit(`${s.key}:wall`)) * (s.lamp(middle(s)) < LIT ? 2.5 : 1);
  const walls = spots
    .filter((s) => s.share > 0 && s.zone !== "pier" && s.zone !== "mural" && s.u1 - s.u0 >= WALLS.long && s.cap - s.bottom >= WALLS.way && s.seen(middle(s), s.bottom + 1) >= 10)
    .map((s) => ({ s, way: seenOnWay(s, { u: middle(s), width: 5, bottom: s.bottom, top: s.bottom + 1.2 }), worth: worth(s) }))
    .sort((a, b) => b.worth - a.worth || (a.s.key < b.s.key ? -1 : 1));
  const done: Pt[] = [];
  let byWay = 0;
  for (const { s, first } of [...walls.filter((w) => w.way >= 2).sort((a, b) => b.way - a.way || b.worth - a.worth).map(({ s }) => ({ s, first: true })), ...walls.filter((w) => w.s.zone === "street" && w.s.cap - w.s.bottom >= WALLS.high).map(({ s }) => ({ s, first: false }))]) {
    const at = s.at(middle(s));
    if (done.length >= WALLS.count) break;
    if (first && byWay >= BY_WAY) continue;
    if (nearest(done, at) < WALLS.apart) continue;
    const old = bottomRow(hand, s);
    take(s);
    if (old.length === 0) continue;
    const young: Painted[] = [];
    for (let i = 0; i < OVER * 4 && young.length < OVER; i++) {
      const under = old[i % old.length]!;
      if (isWhole(under)) continue;
      const got = paintOver(hand, s, under, old, young, `${s.key}:o${i}`);
      if (got) young.push(got);
    }
    const small: Painted[] = [];
    for (let i = 0; i < 3 && old.length + young.length + small.length < WALLS.most; i++) {
      const got = fillIn(hand, s, [...old, ...young, ...small], `${s.key}:f${i}`);
      if (got) small.push(got);
    }
    done.push(at);
    if (first) byWay++;
  }
  return done;
};

/**
 * Which graffiti goes where (ADR-0143 P3i): the walls' free stretches (`DecalSpot`, from `props-decals.ts`) of the whole city
 * at once, so that one design never comes twice in a view. First the user's three names by the way of the main jobs and the
 * murals on bare gables, both where next to nothing hides them; then the roller under the eaves, some walls with the layers of
 * several years (`graffiti-layers.ts`), and the hands that write beside doors and corners. Most houses stay bare.
 * Everything by hash: the same map, the same walls.
 */
import { GRAFFITI_TABLE, type GraffitiKind, graffitiHeight } from "../../../packages/core/src/world/decals.ts";
import type { Pt } from "./geometry.ts";
import { paintLayers } from "./graffiti-layers.ts";
import { type DecalSpot, GANG_REACH, HAND_KINDS, type Hand, type PieceRect, SEEN, designOf, far, fitsOn, nearest, newHand } from "./graffiti-paint.ts";
import { WAY_NEAR, seenOnWay, wayAway } from "./graffiti-way.ts";
import type { DecalZone } from "./props-decals.ts";
import { unit } from "./props-place.ts";

export { GANG_REACH, GLOW_APART, HAND_REACH, SAME_APART } from "./graffiti-paint.ts";
export type { DecalSpot } from "./graffiti-paint.ts";

/** How near the way a name of the user stands (m), and the most of it a pole, a tree or a fence hides. */
export const BY_THE_WAY = 25;
export const HIDDEN = 0.05;
const NAMES = ["akira", "remur", "nana"] as const;
/** The murals: over how much of the wall, how much of one may be hidden from the pavement, how high its foot is at most (m), and how far off the way one is still for those on it. */
const MURAL = { least: { zuraw: 0.5, karp: 0.28 }, most: 0.96, hidden: 0.1, eyes: 2, copies: 2, foot: 4, way: 65, near: [[10, -8], [10, 0], [10, 8], [20, 0]] } as const;
/** The rollers: how many under the eaves and how many on low walls, how far apart, over how much of the wall, how high a roof is one (m). */
const ROLLER = { eaves: 7, low: 5, apart: 65, least: 0.4, most: 0.8, high: 4, mural: 25, eyes: 3, hidden: 0.1 } as const;

/** How willingly a kind goes in a zone. */
const TASTE: Readonly<Record<DecalZone, Partial<Record<GraffitiKind, number>>>> = {
  street: { piece: 1.6, wild: 1.4, throwup: 1.2, buff: 0.8, tag: 0.9, stencil: 0.7, poster: 0.6, hebi: 3 },
  pier: { tag: 1, stencil: 0.8, poster: 0.9, throwup: 0.7, hebi: 3 },
  mural: { piece: 1.2, wild: 1, throwup: 0.5 },
  plinth: { tag: 1, throwup: 0.8, stencil: 0.4, hebi: 2 },
};

const middle = (s: DecalSpot): Pt => s.at((s.u0 + s.u1) / 2);
const steps = (a: number, b: number, step: number): number[] => (b < a - 1e-6 ? [] : Array.from({ length: Math.floor((b - a) / step + 1e-6) + 1 }, (_, i) => a + i * step));

/** Is it clear before the piece from 4, 10 and 15 m, straight on, and nearly from aside? */
const isClear = (s: DecalSpot, r: PieceRect): boolean =>
  [4, 10, 15].every((d) => s.hidden(r, d, 0) <= HIDDEN) && [-25, 25].every((t) => s.hidden(r, 10, t) <= 4 * HIDDEN);

/** The user's three names, big and as tags of the same hands, by the way of the main jobs. */
const paintNames = (hand: Hand, spots: readonly DecalSpot[], left: readonly DecalSpot[], used: Set<DecalSpot>, done: (s: DecalSpot, r: PieceRect) => void): void => {
  const off = (s: DecalSpot): number => Math.max(0, wayAway(middle(s)) - BY_THE_WAY + 4);
  const walls = [...spots, ...left].filter((s) => s.share > 0 && s.zone !== "pier");
  for (const name of NAMES) {
    const design = designOf(name);
    const fits = walls.flatMap((s) => {
      const width = used.has(s) || s.bottom > s.ground((s.u0 + s.u1) / 2) + 2.2 ? null : fitsOn(s, design);
      return width === null ? [] : [{ s, width }];
    });
    search: for (const { s, width } of fits.sort((a, b) => off(a.s) - off(b.s) || b.width - a.width || (a.s.key < b.s.key ? -1 : 1))) {
      // From the wall's start, so that the next name has room beside it; in the middle of its height, right under its top or low, under a shop's front.
      const tries = [1, 0.88, 0.76, 0.66].map((k) => Math.max(GRAFFITI_TABLE[design]!.from, width * k)).flatMap((w) => {
        const free = s.cap - s.bottom - graffitiHeight(design, w) - 0.1;
        return steps(s.u0 + w / 2, s.u1 - w / 2, 0.4).flatMap((u) => [Math.min(0.5, free / 2), free, 0.1].map((up) => ({ u, width: w, bottom: s.bottom + Math.max(0, up), top: s.bottom + Math.max(0, up) + graffitiHeight(design, w) })));
      });
      for (const r of tries) {
        if (s.seen(r.u, (r.bottom + r.top) / 2) < 14 || !isClear(s, r) || !hand.paint(s, design, r.u, r.width, r.bottom, { fresh: true })) continue;
        used.add(s);
        const rest = beside(s, r);
        walls.push(...rest);
        done(s, r);
        break search;
      }
    }
  }
  const low = spots.filter((s) => s.share > 0 && !used.has(s)).sort((a, b) => off(a) - off(b) || (a.key < b.key ? -1 : 1));
  for (const name of NAMES) {
    for (const s of low) {
      const r = used.has(s) ? null : write(hand, s, designOf(`tag-${name}`), true);
      if (!r) continue;
      used.add(s);
      done(s, r);
      break;
    }
  }
};

/** A hand's work on a stretch: beside a corner, a door or a pipe three times in four, its middle 1.2 to 1.9 m up; null where there is no room. */
export const write = (hand: Hand, s: DecalSpot, design: number, clear = false): PieceRect | null => {
  const k = `${s.key}:${design}`;
  const fit = fitsOn(s, design);
  if (fit === null) return null;
  const { from } = GRAFFITI_TABLE[design]!;
  const width = clear ? fit : Math.max(from, fit - unit(`${k}:w`) * 0.35 * (fit - from));
  const height = graffitiHeight(design, width);
  const [a, b] = [s.u0 + width / 2, s.u1 - width / 2];
  const beside = s.edges.flatMap((e, i) => [-1, 1].map((d) => e + d * (width / 2 + 0.2 + unit(`${k}:${i}:${d}:e`) * 0.9))).filter((u) => u >= a && u <= b).sort((p, q) => unit(`${k}:${p.toFixed(1)}`) - unit(`${k}:${q.toFixed(1)}`));
  const anywhere = a + unit(`${k}:u`) * (b - a);
  // On a stretch that begins off the wall's end the nearest it comes to a corner is its own end.
  const ends = [a, b].filter((u) => s.edges.some((e) => Math.abs(e - u) - width / 2 < 1.5));
  for (const u of [...(unit(`${k}:edge`) < 0.85 ? [...beside, ...ends, anywhere] : [anywhere, ...beside, ...ends])].slice(0, 5)) {
    const up = s.ground(u) + 1.2 + unit(`${k}:y`) * 0.7 - height / 2;
    for (const bottom of [up, up + 0.35, up - 0.35, s.bottom + 0.16, s.cap - height - 0.26]) {
      const r = { u, width, bottom, top: bottom + height };
      const mid = bottom + height / 2 - s.ground(u);
      if (mid < 0.95 || mid > 2 || (clear && !isClear(s, r))) continue;
      const p = hand.paint(s, design, u, width, bottom, clear ? { fresh: true } : {});
      if (p) return p;
    }
  }
  return null;
};

/** The murals: one by the way of the main jobs, then over most of a bare gable or along a wall; seen whole from the pavement, nothing bolted over them. */
const paintMurals = (hand: Hand, spots: readonly DecalSpot[], used: Set<DecalSpot>, done: (s: DecalSpot, r: PieceRect) => void): { readonly at: Pt; readonly width: number }[] => {
  const eyes = [10, 15, 20, 25].flatMap((d) => [-35, -15, 0, 15, 35].map((t) => [d, t] as const));
  const walls = spots.filter((s) => s.share > 0 && s.zone !== "pier" && s.u1 - s.u0 >= 6 && s.cap - s.bottom >= 2);
  // A long wall comes in stretches end to end: over two of them the one by the way finds a place clear of the lamps.
  const pairs = walls.flatMap((a) => {
    const b = walls.find((q) => q !== a && q.key.replace(/\d+$/, "") === a.key.replace(/\d+$/, "") && q.u0 > a.u1 && q.u0 - a.u1 < 1);
    return b ? [{ ...a, u1: b.u1, bottom: Math.max(a.bottom, b.bottom), cap: Math.min(a.cap, b.cap), parts: [a, b] }] : [];
  });
  const partsOf = (s: DecalSpot): readonly DecalSpot[] => pairs.find((p) => p === s)?.parts ?? [s];
  const placed: { at: Pt; width: number }[] = [];
  const paint = (name: "zuraw" | "karp", byWay: boolean): void => {
    const design = designOf(name);
    const { aspect, from: least } = GRAFFITI_TABLE[design]!;
    const fits = (byWay ? [...walls, ...pairs] : walls).flatMap((s) => {
      if (partsOf(s).some((q) => used.has(q)) || (byWay && wayAway(middle(s)) > MURAL.way)) return [];
      // In whole decimetres, as it is painted: a piece at the wall's end must not come over it.
      const most = Math.floor(Math.min(fitsOn(s, design) ?? 0, s.length * MURAL.most) * 10 + 1e-6) / 10;
      // By the way a little smaller too, past a pipe in the middle of the wall.
      return [most, ...(byWay ? [0.4, 0.8, 1.1].map((less) => most - less) : [])].filter((width) => width >= least && (byWay || width >= s.length * MURAL.least[name])).flatMap((width) => {
      // As low as what stands before it lets it.
      const [a, b] = [s.u0 + width / 2, s.u1 - width / 2];
      return steps(a, b, 0.5).flatMap((u) => steps(s.bottom, Math.min(s.ground(u) + MURAL.foot, s.cap - 0.1 - width / aspect), 0.4).flatMap((bottom) => {
        const r = { u, width, bottom, top: bottom + width / aspect };
        const good = eyes.filter(([d, t]) => {
          const from = { far: [d], turn: [t] };
          return s.hidden(r, d, t) <= MURAL.hidden && [r.bottom + 0.4, (r.bottom + r.top) / 2, r.top - 0.4].every((y) => s.seen(u - width * 0.42, y, from) > 0 && s.seen(u + width * 0.42, y, from) > 0);
        }).length;
        // The one by the way has no post before it for one who comes to look either.
        if (byWay && MURAL.near.some(([d, t]) => s.hidden(r, d, t) > 0)) return [];
        const way = byWay ? seenOnWay(s, r, MURAL.hidden, MURAL.way) : 0;
        return good < MURAL.eyes || (byWay && way === 0) ? [] : [{ s, r, score: good + way + width - Math.abs(u - s.length / 2) * 0.5 - (bottom - s.bottom) * 0.3 }];
      }));
      });
    }).sort((p, q) => q.score - p.score || (p.s.key < q.s.key ? -1 : 1));
    const got = fits.find(({ s, r }) => hand.paint(s, design, r.u, r.width, r.bottom, { fresh: true }));
    if (!got) return;
    for (const q of partsOf(got.s)) used.add(q);
    done(got.s, got.r);
    placed.push({ at: got.s.at(got.r.u), width: got.r.width });
  };
  paint("karp", true);
  for (let copy = 0; copy < MURAL.copies; copy++) paint("zuraw", false);
  paint("karp", false);
  return placed;
};

/** From how many places on the ground, 20 to 30 m off, the whole word is seen. */
const wholeFrom = (s: DecalSpot, r: PieceRect): number =>
  [20, 25, 30].flatMap((d) => [-40, -20, 0, 20, 40].map((t) => [d, t] as const)).filter(([d, t]) =>
    s.hidden(r, d, t) <= ROLLER.hidden && [r.bottom + 0.15, r.top - 0.15].every((y) => [-0.46, -0.2, 0.2, 0.46].every((k) => s.seen(r.u + k * r.width, y, { far: [d], turn: [t] }) > 0))).length;

/** The roller: long words right under the eaves, a few on low walls. */
const paintRollers = (hand: Hand, spots: readonly DecalSpot[], used: Set<DecalSpot>, murals: readonly { readonly at: Pt; readonly width: number }[]): void => {
  const placed: Pt[] = [];
  const count = { eaves: 0, low: 0 };
  const walls = spots.filter((s) => s.share > 0 && s.zone !== "plinth" && s.zone !== "pier").sort((a, b) => unit(`${a.key}:roll`) - unit(`${b.key}:roll`) || (a.key < b.key ? -1 : 1));
  for (const s of walls) {
    const mid = (s.u0 + s.u1) / 2;
    const where = s.cap - s.ground(mid) >= ROLLER.high ? "eaves" : "low";
    if (used.has(s) || count[where] >= ROLLER[where] || nearest(placed, s.at(mid)) < ROLLER.apart) continue;
    // The word for the eaves belongs under them.
    for (const name of where === "low" ? ["jutro"] : unit(`${s.key}:word`) < 0.6 ? ["gzyms", "jutro"] : ["jutro", "gzyms"]) {
      const design = designOf(name);
      const fit = Math.min(fitsOn(s, design) ?? 0, s.length * ROLLER.most);
      const least = Math.max(GRAFFITI_TABLE[design]!.from, s.length * ROLLER.least);
      const tries = [1, 0.85, 0.7].map((k) => fit * k).filter((w) => w >= least).flatMap((width) => [0.5, 0.25, 0.75, 0, 1].map((t) => ({ width, u: s.u0 + width / 2 + t * (s.u1 - s.u0 - width) })));
      const got = tries.reduce<PieceRect | null>((done, { width, u }) => {
        const bottom = Math.min(s.cap - graffitiHeight(design, width) - 0.12, where === "low" ? s.bottom + 0.5 : Infinity);
        const r = { u, width, bottom, top: bottom + graffitiHeight(design, width) };
        if (done || murals.some((m) => far(m.at, s.at(u)) - (m.width + width) / 2 < ROLLER.mural) || wholeFrom(s, r) < ROLLER.eyes) return done;
        return hand.paint(s, design, u, width, bottom);
      }, null);
      if (!got) continue;
      placed.push(s.at(mid));
      count[where]++;
      used.add(s);
      break;
    }
  }
};

/** What is left of a stretch on both sides of a piece, close by it or with a little room. */
const beside = (s: DecalSpot, r: PieceRect): DecalSpot[] => {
  const gap = (side: string): number => unit(`${s.key}:${side}:gap`) * 0.6;
  return [{ ...s, key: `${s.key}l`, u1: r.u - r.width / 2 - gap("l") - 0.1 }, { ...s, key: `${s.key}r`, u0: r.u + r.width / 2 + gap("r") + 0.1 }].filter((q) => q.u1 - q.u0 > 0.7);
};

/** The rest of the city: few houses, but those with company; the queue is each round's stretches. */
const paintRest = (hand: Hand, first: readonly DecalSpot[], hebi: readonly Pt[]): void => {
  const mood = (s: DecalSpot): number => {
    const m = unit(`${s.building}:mood`);
    return m < 0.62 ? 0.02 : 1.5;
  };
  // What one passes on the way of the main jobs is painted wherever it may be.
  const byWay = (s: DecalSpot): boolean => s.share > 0 && wayAway(middle(s)) <= WAY_NEAR - 2 && s.seen((s.u0 + s.u1) / 2, s.bottom + 1) >= SEEN;
  const room = (s: DecalSpot): number => (s.u1 - s.u0) * Math.min(4, s.cap - s.bottom);
  const way = new Set(first.filter(byWay));
  let queue = [...first].sort((a, b) => Number(way.has(b)) - Number(way.has(a)) || room(b) - room(a) || (a.key < b.key ? -1 : 1));
  for (let round = 0; round < 3 && queue.length > 0; round++) {
    const next: DecalSpot[] = [];
    for (const s of queue) {
      if (round === 0 ? !(way.has(s) || unit(`${s.key}:take`) < s.share * mood(s)) : unit(`${s.key}:take`) >= 0.7) continue;
      const mid = middle(s);
      const choice = GRAFFITI_TABLE.flatMap((d, design) => {
        const taste = TASTE[s.zone][d.kind] ?? 0;
        const same = hand.like(design, mid);
        if (taste === 0 || fitsOn(s, design) === null || same < hand.apart(design) || (d.kind === "hebi" && nearest(hebi, mid) > GANG_REACH)) return [];
        return [{ design, score: taste * (0.4 + unit(`${s.key}:${design}`)) * Math.min(1.5, same / 160) }];
      }).sort((a, b) => b.score - a.score || a.design - b.design);
      for (const { design } of [...choice.slice(0, 3), ...choice.slice(3).filter((q) => GRAFFITI_TABLE[q.design]!.to <= 2).slice(0, 2)]) {
        const r = HAND_KINDS.has(GRAFFITI_TABLE[design]!.kind) ? write(hand, s, design) : spray(hand, s, design);
        if (!r) continue;
        next.push(...beside(s, r));
        break;
      }
    }
    queue = next;
  }
};

/** A throw-up or a piece where the hand first goes, or, with a door or a pipe there, at the stretch's ends. */
const spray = (hand: Hand, s: DecalSpot, design: number): PieceRect | null => {
  const k = `${s.key}:${design}`;
  const fit = fitsOn(s, design)!;
  const { from } = GRAFFITI_TABLE[design]!;
  const width = Math.max(from, fit - unit(`${k}:w`) * 0.35 * (fit - from));
  const free = Math.min(0.9, Math.max(0, s.cap - s.bottom - graffitiHeight(design, width) - 0.12));
  for (const t of [unit(`${k}:u`), 0, 1, 0.5]) {
    for (const up of [unit(`${k}:y`), 1, 0]) {
      const p = hand.paint(s, design, s.u0 + width / 2 + t * (s.u1 - s.u0 - width), width, s.bottom + up * free);
      if (p) return p;
    }
  }
  return null;
};

/** Plans the graffiti on the city's free stretches; `hebi` are where the gang's people stand. */
export const paintCity = (spots: readonly DecalSpot[], hebi: readonly Pt[]): void => {
  const hand = newHand(hebi);
  const used = new Set<DecalSpot>();
  let left: DecalSpot[] = [];
  const rest = (s: DecalSpot, r: PieceRect): void => { left = [...left.filter((q) => q !== s), ...beside(s, r)]; };
  const murals = paintMurals(hand, spots, used, rest);
  paintNames(hand, spots, left, used, rest);
  paintRollers(hand, spots, used, murals);
  const layered = paintLayers(hand, [...left, ...spots].filter((s) => !used.has(s)), (s) => used.add(s));
  const free = spots.filter((s) => !used.has(s) && !layered.some((p) => far(p, middle(s)) < 8));
  paintRest(hand, [...left.filter((s) => !used.has(s)), ...free], hebi);
};

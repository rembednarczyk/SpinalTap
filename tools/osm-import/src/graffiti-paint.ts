/**
 * The hand that paints one piece of graffiti (ADR-0143 P3i): whether the design may come here (none like it near, seen from
 * the ground, a paint that shows on this wall), how old it is, from which can, over what. `graffiti-plan.ts` says where.
 */
import { GRAFFITI_MAX_LIFT, GRAFFITI_TABLE, type GraffitiKind, TAG_PAINTS, graffitiHeight, graffitiLean, graffitiVariant } from "../../../packages/core/src/world/decals.ts";
import type { Pt } from "./geometry.ts";
import type { Eyes } from "./graffiti-seen.ts";
import type { DecalZone } from "./props-decals.ts";
import { unit } from "./props-place.ts";

/** The same design no nearer than this to itself, a big one no nearer than a quarter more (m). */
export const SAME_APART = 60;
/** What is painted or pasted without a ladder. */
export const HAND_KINDS: ReadonlySet<GraffitiKind> = new Set(["tag", "stencil", "poster", "hebi"]);
/** The same word no nearer than this to itself, painted, written or showing from under a patch (m). */
export const WORD_APART = 15;
const UNDER_PATCH: Readonly<Record<string, string>> = { "zamal-nie": "bzik", zamal: "kleks", "zamal-bylo": "pyk", "zamal-neko": "neko", "hebi-szablon": "hebi", "plakat-oko": "oko" };
/** The word a design says. */
export const wordOf = (design: number): string => {
  const { name } = GRAFFITI_TABLE[design]!;
  return UNDER_PATCH[name] ?? name.replace(/^tag-/, "");
};
/** On how many walls one patch, and any two designs together, may be: else the walls look like one set. */
export const PATCH_WALLS = 3;
export const PAIR_WALLS = 2;
/**
 * Along a wall, its neighbours' too, pieces stand close (`close`) or far apart (`near`), no two gaps alike (`gaps` times), and of
 * those nearer than `near` none is as high (`high`, the middles; m): a hand does not hang pictures in a row.
 */
export const RHYTHM = { gaps: 1.4, high: 0.4, near: 6, close: 1 } as const;
const BIG: ReadonlySet<GraffitiKind> = new Set(["piece", "wild", "mural", "roller"]);
/** A gang's marks keep this near its people, and shining paint this far from other shining paint (m). */
export const GANG_REACH = 90;
export const GLOW_APART = 120;
/** The highest foot of what a hand paints over the paving (m). */
export const HAND_REACH = 2;
/** From how many places a piece has to be seen to be worth its paint. */
export const SEEN = 6;
/** The least contrast of a tag or a one-coloured stencil with what is under it. */
export const CONTRAST = 2.5;
/** Dark paint only on plaster lighter than this; over another piece, whose colours are many, white alone, where it is this much lighter. */
export const DARK_FROM = 0.35;
export const WHITE_OVER = 1.7;
/** The can each hand writes with where it shows, by `TAG_PAINTS`. */
const OWN_CAN: Readonly<Record<string, number>> = { "tag-remur": 1, "tag-nana": 2, "tag-akira": 3, "tag-mzyk": 4, "tag-kleks": 0, "tag-ameonna": 4, "tag-oko": 5 };
const ONE_COLOUR: ReadonlySet<string> = new Set(["porty", "kod", "hebi", "hebi-szablon"]);

/** A free stretch of a wall: from u0 to u1 along it, from `bottom` up to `cap` (world y), and where it is. */
export interface DecalSpot {
  readonly key: string;
  readonly building: string;
  readonly zone: DecalZone;
  readonly share: number;
  readonly u0: number;
  readonly u1: number;
  readonly bottom: number;
  readonly cap: number;
  /** The whole wall's length, and where along it a hand stops: its ends, its doors and pipes. */
  readonly length: number;
  readonly edges: readonly number[];
  /** How light the wall is there (linear, 0 to 1). */
  readonly light: number;
  readonly at: (u: number) => Pt;
  /** Where its front looks. */
  readonly front: Pt;
  /** The ground's height in front of the wall at u (world y). */
  readonly ground: (u: number) => number;
  /** How far from u the nearest lamp or lit board in front of the wall is (m). */
  readonly lamp: (u: number) => number;
  /** From how many places on the ground (`VIEWS`, or of `eyes`) the wall is seen at u, `y` high, over the houses before it. */
  readonly seen: (u: number, y: number, eyes?: Eyes) => number;
  /** The share of a piece there that poles, trees and fences hide from `away` metres, `turn` degrees off its front. */
  readonly hidden: (r: PieceRect, away: number, turn: number) => number;
  /** Paints it, unless something is in the way; a roller's word runs on behind what is bolted there. */
  readonly put: (p: PieceRect & { readonly maxLift: number; readonly over: boolean; readonly behind: boolean; readonly variant: (lift: number) => number }) => boolean;
}

/** A piece along its wall: its middle, width, bottom and top (world y). */
export interface PieceRect {
  readonly u: number;
  readonly width: number;
  readonly bottom: number;
  readonly top: number;
}

export interface Painted extends PieceRect {
  readonly design: number;
  readonly age: number;
  readonly layer: number;
}

/** How the piece is to be: placed first and fresh, how old, over which other. */
export interface Manner {
  readonly fresh?: boolean;
  readonly age?: number;
  readonly on?: Painted;
}

export const far = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.z - b.z);
export const nearest = (list: readonly Pt[], p: Pt): number => list.reduce((m, q) => Math.min(m, far(p, q)), Infinity);
export const kindOf = (design: number): GraffitiKind => GRAFFITI_TABLE[design]!.kind;
export const designOf = (name: string): number => GRAFFITI_TABLE.findIndex((d) => d.name === name);

export const contrast = (a: number, b: number): number => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const lightOf = (hex: string): number => [0.2126, 0.7152, 0.0722].reduce((s, k, i) => s + k * (parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255) ** 2.2, 0);
const CANS = TAG_PAINTS.map(lightOf);
/** The cans that show on plaster this light: the dark ones on light plaster, on the rest the light ones, white at the least. */
export const cansFor = (light: number): readonly number[] => {
  const cans = CANS.flatMap((l, i) => ((l < light) === light > DARK_FROM && contrast(l, light) >= CONTRAST ? [i] : []));
  return cans.length > 0 ? cans : [0];
};

/** The biggest a design goes on a stretch, or null where it would be smaller than it is painted. */
export const fitsOn = (s: Pick<DecalSpot, "u0" | "u1" | "bottom" | "cap">, design: number): number | null => {
  const d = GRAFFITI_TABLE[design]!;
  const width = Math.floor(Math.min(d.to, s.u1 - s.u0, (s.cap - s.bottom - 0.1) * d.aspect) * 10 + 1e-6) / 10;
  return width >= d.from ? width : null;
};

export interface Hand {
  /** How far the nearest like it is. */
  readonly like: (design: number, p: Pt) => number;
  readonly apart: (design: number) => number;
  /** Paints the design at u, its bottom at `bottom`; null where it cannot be. */
  readonly paint: (s: DecalSpot, design: number, u: number, width: number, bottom: number, how?: Manner) => Painted | null;
}

/** A hand with an empty city before it; `hebi` are where the gang's people stand. */
export const newHand = (hebi: readonly Pt[]): Hand => {
  const placed: Pt[][] = GRAFFITI_TABLE.map(() => []);
  const glows: Pt[] = [];
  const words = new Map<string, Pt[]>();
  const walls = new Map<string, Painted[]>();
  const wallOf = (s: DecalSpot): string => s.key.split(":").slice(0, 2).join(":");
  const row: { readonly at: Pt; readonly front: Pt; readonly width: number; readonly mid: number }[] = [];
  const wallsWith = (...designs: number[]): number => [...walls.values()].filter((on) => designs.every((d) => on.some((p) => p.design === d))).length;

  /** Would this wall look like others in the city? */
  const isRepeat = (design: number, s: DecalSpot): boolean => {
    const on = walls.get(wallOf(s)) ?? [];
    return (kindOf(design) === "buff" && wallsWith(design) >= PATCH_WALLS) || on.some((p) => p.design !== design && wallsWith(design, p.design) >= PAIR_WALLS);
  };

  const midOf = (r: PieceRect, s: DecalSpot): number => (r.bottom + r.top) / 2 - s.ground(r.u);
  /** Is the piece off the beat of those by it on the same line of walls? */
  const isLoose = (r: PieceRect, s: DecalSpot): boolean => {
    const [o, n] = [s.at(r.u), s.front];
    const by = row.flatMap((q) => {
      const [dx, dz] = [q.at.x - o.x, q.at.z - o.z];
      return q.front.x * n.x + q.front.z * n.z > 0.9 && Math.abs(dx * n.x + dz * n.z) < 2 ? [{ ...q, u: dx * n.z - dz * n.x }] : [];
    });
    const self = { u: 0, width: r.width, mid: midOf(r, s) };
    const line = [...by, self].sort((a, b) => a.u - b.u);
    const k = line.indexOf(self);
    const gap = (i: number): number => (i < 0 || i + 1 >= line.length ? Infinity : Math.max(0.1, line[i + 1]!.u - line[i + 1]!.width / 2 - (line[i]!.u + line[i]!.width / 2)));
    const gaps = [k - 2, k - 1, k, k + 1].map(gap);
    if ([gaps[1]!, gaps[2]!].some((g) => g > RHYTHM.close && g < RHYTHM.near)) return false;
    if (gaps.slice(1).some((g, i) => Math.max(g, gaps[i]!) < RHYTHM.gaps * Math.min(g, gaps[i]!))) return false;
    return by.every((q) => Math.abs(q.u) - (q.width + r.width) / 2 >= RHYTHM.near || Math.abs(q.mid - self.mid) >= RHYTHM.high);
  };

  const like = (design: number, p: Pt): number => nearest(placed[design]!, p);
  const apart = (design: number): number => SAME_APART * (BIG.has(kindOf(design)) ? 1.25 : 1);

  /** The can or the hue's turn, or null where the design would not show on what is under it. */
  const colour = (design: number, under: number, k: string, plain: boolean, over: boolean): number | null => {
    const { kind, name, light } = GRAFFITI_TABLE[design]!;
    if (kind === "tag" && over) return contrast(CANS[0]!, under) >= WHITE_OVER ? 0 : null;
    if (kind === "tag") {
      const cans = cansFor(under);
      const own = OWN_CAN[name] ?? 0;
      return cans.includes(own) && (plain || unit(`${k}:can`) < 0.65) ? own : cans[Math.floor(unit(`${k}:turn`) * cans.length)]!;
    }
    if (ONE_COLOUR.has(name) && contrast(light, under) < CONTRAST) return null;
    return plain || kind !== "throwup" || unit(`${k}:hue`) < 0.4 ? 0 : 1 + Math.floor(unit(`${k}:turn`) * 7);
  };

  const paint = (s: DecalSpot, design: number, u: number, w: number, bottom: number, how: Manner = {}): Painted | null => {
    const { kind } = GRAFFITI_TABLE[design]!;
    const k = `${s.key}:${design}`;
    const width = Math.round(w * 10) / 10;
    const height = graffitiHeight(design, width);
    const at = s.at(u);
    if (u - width / 2 < s.u0 - 1e-6 || u + width / 2 > s.u1 + 1e-6) return null;
    if (HAND_KINDS.has(kind) && bottom > s.ground(u) + HAND_REACH) return null;
    if (kind === "hebi" && nearest(hebi, at) > GANG_REACH) return null;
    if (like(design, at) < apart(design) || s.seen(u, bottom + height / 2) < (kind === "roller" ? SEEN / 2 : SEEN)) return null;
    const word = words.get(wordOf(design)) ?? [];
    if (nearest(word, at) < WORD_APART || isRepeat(design, s)) return null;
    const fresh = how.fresh === true;
    if (!(fresh && BIG.has(kind)) && !how.on && how.age === undefined && !isLoose({ u, width, bottom, top: bottom + height }, s)) return null;
    const glow = !fresh && !how.on && how.age === undefined && (kind === "tag" || kind === "throwup" || kind === "hebi") && unit(`${k}:glow`) < 0.2 && nearest(glows, at) > GLOW_APART;
    const years = unit(`${k}:age`);
    const age = fresh || glow || kind === "buff" ? 0 : (how.age ?? (years < 0.45 ? 0 : years < 0.83 ? 1 : 2));
    const hue = colour(design, how.on ? GRAFFITI_TABLE[how.on.design]!.light : s.light, k, fresh, how.on !== undefined);
    if (hue === null) return null;
    const layer = how.on ? how.on.layer + 1 : 0;
    const lean = Math.abs(Math.sin(graffitiLean({ design, width, lift: 0, age, hue }))) * (width / 2);
    if (bottom - lean < s.bottom - 1e-6 || bottom + height + lean > s.cap - 0.1 + 1e-6) return null;
    const piece = { u, width, bottom, top: bottom + height + 0.1 };
    const band = s.zone === "plinth";
    if (!s.put({ ...piece, maxLift: GRAFFITI_MAX_LIFT, over: how.on !== undefined, behind: kind === "roller", variant: (lift) => graffitiVariant({ design, width, lift, age, hue, glow, band, layer }) })) return null;
    placed[design]!.push(at);
    if (glow) glows.push(at);
    words.set(wordOf(design), [...word, at]);
    const done = { ...piece, top: bottom + height, design, age, layer };
    walls.set(wallOf(s), [...(walls.get(wallOf(s)) ?? []), done]);
    row.push({ at, front: s.front, width, mid: midOf(done, s) });
    return done;
  };
  return { like, apart, paint };
};

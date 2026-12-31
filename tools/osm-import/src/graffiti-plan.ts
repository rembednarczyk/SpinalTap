/**
 * Which graffiti goes where (ADR-0143 P3i): the walls' free stretches (`DecalSpot`, from `props-decals.ts`) of the whole city
 * at once, so that one design never comes twice in a view. A kind keeps to its places: tags, stencils and posters at the
 * hand's height, throw-ups and pieces on bare walls, the roller under the eaves, murals on firewalls. Some houses carry
 * several hands of several years, others nothing. Everything by hash: the same map, the same walls.
 */
import { GRAFFITI_MAX_LIFT, GRAFFITI_TABLE, type GraffitiKind, graffitiHeight, graffitiVariant } from "../../../packages/core/src/world/decals.ts";
import type { Pt } from "./geometry.ts";
import type { DecalZone } from "./props-decals.ts";
import { unit } from "./props-place.ts";

/** The same design no nearer than this to itself, a big one no nearer than twice as far (m). */
export const SAME_APART = 60;
/** What is painted or pasted without a ladder. */
const HAND_KINDS: ReadonlySet<GraffitiKind> = new Set(["tag", "stencil", "poster", "hebi"]);
const BIG: ReadonlySet<GraffitiKind> = new Set(["piece", "wild", "mural", "roller"]);
/** A gang's marks keep this near its people, and shining paint this far from other shining paint (m). */
export const GANG_REACH = 90;
export const GLOW_APART = 120;
/** The middle of what a hand paints over the paving and the highest foot of it (m), and between two pieces side by side. */
const HAND = 1.45;
export const HAND_REACH = 2;
const BESIDE = 0.35;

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
  readonly at: (u: number) => Pt;
  /** The ground's height in front of the wall at u (world y). */
  readonly ground: (u: number) => number;
  /** From how many places on the ground (of `VIEWS`) the wall is seen at u, `y` high. */
  readonly seen: (u: number, y: number) => number;
  /** Paints it, unless something is in the way. */
  readonly put: (p: { readonly u: number; readonly width: number; readonly bottom: number; readonly top: number; readonly maxLift: number; readonly variant: (lift: number) => number }) => boolean;
}

/** How willingly a kind goes in a zone. */
const TASTE: Readonly<Record<DecalZone, Partial<Record<GraffitiKind, number>>>> = {
  street: { piece: 1.6, wild: 1.4, throwup: 1.2, buff: 0.8, tag: 0.7, stencil: 0.6, poster: 0.6, roller: 0.7, hebi: 3 },
  pier: { tag: 1, stencil: 0.8, poster: 0.9, throwup: 0.7, hebi: 3 },
  mural: { mural: 3, piece: 1.2, roller: 1.4, wild: 1, throwup: 0.5 },
  plinth: { tag: 1, throwup: 0.8, stencil: 0.4, hebi: 2 },
};

/**
 * Placed first, for they are to be seen: the three names of the user (31.12) at the hand's height by the roads of the main
 * jobs (Lubartowska, the car wash, the bus station), then the murals and the wildstyle, one each, high on the city's firewalls.
 */
const NAMED: readonly (readonly [name: string, near: Pt])[] = [
  ["remur", { x: 546, z: 196 }], ["nana", { x: 405, z: -25 }], ["akira", { x: 801, z: 386 }],
  ["tag-remur", { x: 546, z: 196 }], ["tag-nana", { x: 405, z: -25 }], ["tag-akira", { x: 801, z: 386 }],
  ["zuraw", { x: 546, z: 196 }], ["karp", { x: 260, z: -20 }], ["zgrzyt", { x: 700, z: 450 }],
];
/** From how many places a piece has to be seen to be worth its paint, and one placed first. */
export const SEEN = 6;
const SEEN_WELL = 14;
/** A place of the wrong height is as good as one this much further (m). */
const WRONG_HEIGHT = 120;

const far = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.z - b.z);

interface Fit {
  readonly width: number;
  readonly height: number;
}

/** The biggest a design goes on a stretch, or null where it would be smaller than it is painted. */
export const fitsOn = (s: Pick<DecalSpot, "u0" | "u1" | "bottom" | "cap">, design: number): Fit | null => {
  const d = GRAFFITI_TABLE[design]!;
  const width = Math.floor(Math.min(d.to, s.u1 - s.u0, (s.cap - s.bottom - 0.1) * d.aspect) * 10 + 1e-6) / 10;
  return width >= d.from ? { width, height: graffitiHeight(design, width) } : null;
};

/** Plans the graffiti on the city's free stretches; `hebi` are where the gang's people stand. */
export const paintCity = (spots: readonly DecalSpot[], hebi: readonly Pt[]): void => {
  const placed: Pt[][] = GRAFFITI_TABLE.map(() => []);
  const glows: Pt[] = [];
  const nearest = (list: readonly Pt[], p: Pt): number => list.reduce((m, q) => Math.min(m, far(p, q)), Infinity);

  const apart = (design: number): number => SAME_APART * (BIG.has(GRAFFITI_TABLE[design]!.kind) ? 2 : 1);

  /** Paints the design at u; what is left of the stretch beside it, or null where it cannot be. */
  const paintAt = (s: DecalSpot, design: number, u: number, width: number, bottom: number, plain: boolean): DecalSpot[] | null => {
    const kind = GRAFFITI_TABLE[design]!.kind;
    const k = `${s.key}:${design}`;
    const height = graffitiHeight(design, width);
    const at = s.at(u);
    if (HAND_KINDS.has(kind) && bottom > s.ground(u) + HAND_REACH) return null;
    if (nearest(placed[design]!, at) < apart(design) || s.seen(u, bottom + height / 2) < (plain ? SEEN_WELL : SEEN)) return null;
    const glow = !plain && (kind === "tag" || kind === "throwup" || kind === "hebi") && unit(`${k}:glow`) < 0.2 && nearest(glows, at) > GLOW_APART;
    const years = unit(`${k}:age`);
    const age = plain || glow || kind === "buff" || years < 0.35 ? 0 : years < 0.78 ? 1 : 2;
    const hue = plain || !(kind === "tag" || kind === "throwup") || unit(`${k}:hue`) < 0.4 ? 0 : 1 + Math.floor(unit(`${k}:turn`) * 7);
    const band = s.zone === "plinth";
    if (!s.put({ u, width, bottom, top: bottom + height + 0.1, maxLift: GRAFFITI_MAX_LIFT, variant: (lift) => graffitiVariant({ design, width, lift, age, hue, glow, band }) })) return null;
    placed[design]!.push(at);
    if (glow) glows.push(at);
    return [{ ...s, key: `${s.key}l`, u1: u - width / 2 - BESIDE }, { ...s, key: `${s.key}r`, u0: u + width / 2 + BESIDE }].filter((q) => q.u1 - q.u0 > 0.7);
  };

  /** Paints the design on the stretch where the hand first goes, or, with a door or a board there, at its ends. */
  const paint = (s: DecalSpot, design: number, fit: Fit, plain = false): DecalSpot[] | null => {
    const { kind, from } = GRAFFITI_TABLE[design]!;
    const k = `${s.key}:${design}`;
    const width = Math.max(from, Math.floor((fit.width - unit(`${k}:w`) * 0.35 * (fit.width - from)) * 10) / 10);
    const height = graffitiHeight(design, width);
    const highest = s.cap - height - 0.1;
    const byHand = HAND_KINDS.has(kind);
    const bottom = kind === "roller" ? highest : byHand ? Math.min(Math.max(s.bottom, s.bottom - 0.3 + HAND - height / 2 + (unit(`${k}:y`) - 0.5) * 0.4), highest) : s.bottom;
    for (const t of [unit(`${k}:u`), 0, 1]) {
      const rest = paintAt(s, design, s.u0 + width / 2 + t * (s.u1 - s.u0 - width), width, bottom, plain);
      if (rest) return rest;
    }
    return null;
  };

  const left: DecalSpot[] = [];
  const used = new Set<DecalSpot>();
  for (const [name, near] of NAMED) {
    const design = GRAFFITI_TABLE.findIndex((d) => d.name === name);
    const high = GRAFFITI_TABLE[design]!.kind === "mural";
    const off = (s: DecalSpot): number => far(s.at((s.u0 + s.u1) / 2), near) + ((s.zone === "mural") === high ? 0 : WRONG_HEIGHT);
    const by = spots.filter((s) => s.share > 0 && s.zone !== "plinth" && !used.has(s) && fitsOn(s, design)).sort((a, b) => off(a) - off(b) || (a.key < b.key ? -1 : 1));
    for (const s of by) {
      const rest = paint(s, design, fitsOn(s, design)!, true);
      if (!rest) continue;
      used.add(s);
      left.push(...rest);
      break;
    }
  }

  /** How painted a house is: many bare, some with several hands. */
  const mood = (s: DecalSpot): number => {
    const m = unit(`${s.building}:mood`);
    return m < 0.42 ? 0.12 : m < 0.76 ? 0.8 : 1.5;
  };
  const room = (s: DecalSpot): number => (s.u1 - s.u0) * Math.min(4, s.cap - s.bottom);
  let queue = [...left, ...spots.filter((s) => !used.has(s))].sort((a, b) => room(b) - room(a) || (a.key < b.key ? -1 : 1));
  for (let round = 0; round < 3 && queue.length > 0; round++) {
    const next: DecalSpot[] = [];
    for (const s of queue) {
      if (unit(`${s.key}:take`) >= s.share * mood(s) * (round === 0 ? 1 : 0.55)) continue;
      const mid = s.at((s.u0 + s.u1) / 2);
      const choice = GRAFFITI_TABLE.flatMap((d, design) => {
        const fit = fitsOn(s, design);
        const taste = TASTE[s.zone][d.kind] ?? 0;
        const same = nearest(placed[design]!, mid);
        if (!fit || taste === 0 || same < apart(design) || (d.kind === "hebi" && nearest(hebi, mid) > GANG_REACH)) return [];
        return [{ design, fit, score: taste * (0.4 + unit(`${s.key}:${design}`)) * Math.min(1.5, same / 160) }];
      }).sort((a, b) => b.score - a.score || a.design - b.design);
      // The two it likes best, then the best a hand paints beside a door.
      for (const c of [...choice.slice(0, 2), ...choice.slice(2).filter((q) => GRAFFITI_TABLE[q.design]!.to <= 2).slice(0, 1)]) {
        const rest = paint(s, c.design, c.fit);
        if (!rest) continue;
        next.push(...rest);
        break;
      }
    }
    queue = next;
  }
};

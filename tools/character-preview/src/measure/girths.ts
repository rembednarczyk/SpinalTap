/**
 * Girths and height off the finished mesh in its bind pose (ADR-0132 E3c reads them against the character's card):
 * a tape measure, so the outline of a cut without its hollows. The bones say where each girth is taken.
 */
import type { FigurePart, FigureShape, Point } from "@seki/engine";

export const GIRTHS = ["szyja", "klatka", "biust", "talia", "biodra", "ramie_l", "ramie_p", "udo_l", "udo_p"] as const;
export type Girth = (typeof GIRTHS)[number];

export interface BodySize {
  /** From the lowest point to the highest but the hair's, cm: with the soles of the shoes. */
  readonly height: number;
  readonly withHair: number;
  /** Over the clothes, and of the skin alone: null where the file has no skin all the way round. In cm. */
  readonly over: Readonly<Record<Girth, number | null>>;
  readonly skin: Readonly<Record<Girth, number | null>>;
}

const ALIASES: Readonly<Record<string, readonly string[]>> = {
  hips: ["chips", "hips", "pelvis"],
  chest: ["cchest", "chest", "spine1", "cspine"],
  neck: ["cneck", "neck"],
  head: ["chead", "head"],
  shoulder_l: ["lupperarm", "leftarm", "upperarml", "leftupperarm"],
  shoulder_p: ["rupperarm", "rightarm", "upperarmr", "rightupperarm"],
  elbow_l: ["llowerarm", "leftforearm", "forearml", "leftlowerarm"],
  elbow_p: ["rlowerarm", "rightforearm", "forearmr", "rightlowerarm"],
  hip_l: ["lupperleg", "leftupleg", "thighl", "leftupperleg"],
  hip_p: ["rupperleg", "rightupleg", "thighr", "rightupperleg"],
  knee_l: ["llowerleg", "leftleg", "shinl", "leftlowerleg"],
  knee_p: ["rlowerleg", "rightleg", "shinr", "rightlowerleg"],
};

const ARM = /arm|elbow|hand|thumb|index|middle|ring|little|pinky|finger|sleeve/;
const LEG = /leg|thigh|shin|foot|toe/;
const HEAD = /head|eye|hair/;

/** Between two cuts of a band searched for its widest or narrowest, metres. */
const STEP = 0.005;
/** The upper arm is measured half way to the elbow, the thigh this far from the hip to the knee. */
const THIGH_AT = 0.3;
/** Under the bust: this far from the chest bone up to the armpit, a level that does not move when the bust grows. */
const CHEST_AT = 1 / 3;
const SECTORS = 12;

/** Where triangles held by the wanted bones meet a plane, as points of the plane. */
const cut = (parts: readonly FigurePart[], names: readonly string[], keep: (bone: string) => boolean, o: Point, n: Point): [number, number][] => {
  const side = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const u = [side[1]! * n[2] - side[2]! * n[1], side[2]! * n[0] - side[0]! * n[2], side[0]! * n[1] - side[1]! * n[0]];
  const lu = Math.hypot(...u);
  for (let k = 0; k < 3; k++) u[k]! /= lu;
  const w = [n[1] * u[2]! - n[2] * u[1]!, n[2] * u[0]! - n[0] * u[2]!, n[0] * u[1]! - n[1] * u[0]!];
  const out: [number, number][] = [];
  for (const { positions: p, indices, bones } of parts) {
    const wanted = Uint8Array.from(bones, (b) => (b >= 0 && keep(names[b]!) ? 1 : 0));
    const height = (v: number): number => (p[v * 3]! - o[0]) * n[0] + (p[v * 3 + 1]! - o[1]) * n[1] + (p[v * 3 + 2]! - o[2]) * n[2];
    for (let i = 0; i < indices.length; i += 3) {
      const t = [indices[i]!, indices[i + 1]!, indices[i + 2]!];
      if (!t.every((v) => wanted[v])) continue;
      const h = t.map(height);
      for (let k = 0; k < 3; k++) {
        const [a, b] = [k, (k + 1) % 3];
        if (h[a]! < 0 === h[b]! < 0) continue;
        const s = h[a]! / (h[a]! - h[b]!);
        const q = [0, 1, 2].map((x) => p[t[a]! * 3 + x]! + (p[t[b]! * 3 + x]! - p[t[a]! * 3 + x]!) * s - o[x]!);
        out.push([q[0]! * u[0]! + q[1]! * u[1]! + q[2]! * u[2]!, q[0]! * w[0]! + q[1]! * w[1]! + q[2]! * w[2]!]);
      }
    }
  }
  return out;
};

/** The length of a tape round the points, cm; null when they do not go all the way round. */
export const tape = (points: readonly (readonly [number, number])[]): number | null => {
  const s = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (s.length < 3) return null;
  const chain = (list: readonly (readonly [number, number])[]) => {
    const h: (readonly [number, number])[] = [];
    for (const p of list) {
      while (h.length > 1) {
        const [a, b] = [h[h.length - 2]!, h[h.length - 1]!];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        h.pop();
      }
      h.push(p);
    }
    return h.slice(0, -1);
  };
  const hull = [...chain(s), ...chain([...s].reverse())];
  const middle = [0, 1].map((k) => hull.reduce((n, p) => n + p[k]!, 0) / hull.length);
  const seen = new Set(points.map((p) => Math.floor(((Math.atan2(p[1] - middle[1]!, p[0] - middle[0]!) / Math.PI + 1) / 2) * SECTORS) % SECTORS));
  if (seen.size < SECTORS) return null;
  return 100 * hull.reduce((n, p, i) => n + Math.hypot(p[0] - hull[(i + 1) % hull.length]![0], p[1] - hull[(i + 1) % hull.length]![1]), 0);
};

/** The widest (or narrowest) level of a band between two heights. */
const best = (from: number, to: number, at: (y: number) => number | null, better: (a: number, b: number) => number): number | null => {
  let out: number | null = null;
  const steps = Math.max(0, Math.round((to - from) / STEP));
  for (let i = 0; i <= steps; i++) {
    const g = at(from + ((to - from) * i) / (steps || 1));
    if (g !== null) out = out === null ? g : better(out, g);
  }
  return out;
};

const girthsOf = (shape: FigureShape, parts: readonly FigurePart[]): Record<Girth, number | null> => {
  const names = shape.boneNames;
  const at = (key: string): Point | null => {
    for (const a of ALIASES[key]!) if (names.includes(a)) return shape.boneAt[names.indexOf(a)]!;
    return null;
  };
  const torso = (b: string): boolean => !ARM.test(b) && !LEG.test(b) && !HEAD.test(b);
  const level = (keep: (b: string) => boolean) => (y: number) => tape(cut(parts, names, keep, [0, y, 0], [0, 1, 0]));
  const [hips, chest, neck, head] = [at("hips"), at("chest"), at("neck"), at("head")];
  const [shoulder, hip, knee] = [at("shoulder_l"), at("hip_l"), at("knee_l")];
  /** The armpit: the lowest point of the sleeve or the arm next to the shoulder. Above it the cut takes the shoulders in. */
  const armpit = (): number | null => {
    const elbow = at("elbow_l");
    if (!shoulder || !elbow) return null;
    const near = Math.abs(elbow[0] - shoulder[0]) * 0.35;
    let low = shoulder[1];
    for (const { positions: p, bones } of parts)
      bones.forEach((b, v) => {
        if (b >= 0 && ALIASES.shoulder_l!.includes(names[b]!) && Math.abs(p[v * 3]! - shoulder[0]) < near) low = Math.min(low, p[v * 3 + 1]!);
      });
    return low;
  };
  const limb = (from: Point | null, to: Point | null, share: number, keep: RegExp, side: string): number | null => {
    if (!from || !to) return null;
    const d = [0, 1, 2].map((k) => to[k]! - from[k]!);
    const len = Math.hypot(...d);
    const mine = (b: string): boolean => keep.test(b) && (side === "l" ? /^(jsec)?l/ : /^(jsec)?r/).test(b);
    return tape(cut(parts, names, mine, [0, 1, 2].map((k) => from[k]! + d[k]! * share) as unknown as Point, d.map((x) => x / len) as unknown as Point));
  };
  const top = armpit();
  return {
    szyja: neck && head ? best(neck[1], head[1], level((b) => /neck/.test(b) || torso(b)), Math.min) : null,
    klatka: chest && top !== null ? level(torso)(chest[1] + CHEST_AT * (top - chest[1])) : null,
    biust: chest && top !== null ? best(chest[1], Math.max(chest[1], top), level(torso), Math.max) : null,
    talia: hips && chest ? best(hips[1], chest[1], level(torso), Math.min) : null,
    biodra: hips && hip && knee ? best(hip[1] - 0.2 * (hip[1] - knee[1]), hips[1], level((b) => torso(b) || LEG.test(b)), Math.max) : null,
    ramie_l: limb(at("shoulder_l"), at("elbow_l"), 0.5, ARM, "l"),
    ramie_p: limb(at("shoulder_p"), at("elbow_p"), 0.5, ARM, "r"),
    udo_l: limb(at("hip_l"), at("knee_l"), THIGH_AT, LEG, "l"),
    udo_p: limb(at("hip_p"), at("knee_p"), THIGH_AT, LEG, "r"),
  };
};

export const bodySize = (bind: FigureShape): BodySize => {
  const span = (parts: readonly FigurePart[]): number => {
    let [lo, hi] = [Infinity, -Infinity];
    for (const p of parts) for (let i = 1; i < p.positions.length; i += 3) [lo, hi] = [Math.min(lo, p.positions[i]!), Math.max(hi, p.positions[i]!)];
    return hi > lo ? (hi - lo) * 100 : 0;
  };
  const bald = bind.parts.filter((p) => p.role !== "hair");
  return { height: span(bald), withHair: span(bind.parts), over: girthsOf(bind, bald), skin: girthsOf(bind, bald.filter((p) => p.role === "skin")) };
};

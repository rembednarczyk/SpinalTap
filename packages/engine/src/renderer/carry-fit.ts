import type { AppearanceDescriptor } from "@seki/core";
import { Matrix, Quaternion, Vector3 } from "../babylon";
import { CarryShape, type OnStrap, type Stuff, layLoop, laySolid } from "./carry-shapes";
import type { CarrySurface, Flat, Shares } from "./carry-surface";
import { GRIP, MELEE_HOLD, WEAPON_MODEL, type WeaponKind, isMeleeKind } from "./weapon-mount";

/**
 * The belts and holsters of one figure (ADR-0132 E14i), laid on its clothes at rest, and where each weapon put away
 * hangs in them. The weapon lies against the clothes first, and its holster is made round it: nothing hangs in the air.
 */

/** What a figure carries, in the hand or not: an empty holster stays. */
export interface CarryKit {
  readonly pistol: WeaponKind | null;
  readonly long: WeaponKind | null;
  readonly melee: "baton" | "blade" | null;
}

export const kitOf = ({ weapons: w }: AppearanceDescriptor): CarryKit | null => {
  const melee = w.melee === "baton" || w.melee === "blade" ? w.melee : null;
  const kit = { pistol: w.secondary ? WEAPON_MODEL[w.secondary].kind : null, long: w.primary ? WEAPON_MODEL[w.primary].kind : null, melee };
  return kit.pistol || kit.long || kit.melee ? kit : null;
};

/** The figure at rest: heights and bones of its joints, in the measures of the body. */
export interface CarryFigure {
  readonly hips: Vector3;
  readonly armR: Vector3;
  readonly armL: Vector3;
  /** Wears a jacket let down over the hips: the belt goes round it higher, clear of its hem. */
  readonly coat: boolean;
  readonly onHips: Shares;
  readonly onChest: Shares;
}

/** Where a weapon put away hangs, in the measures of the body at rest, and the bone it goes with. */
export interface Hung {
  readonly at: Matrix;
  readonly on: "hips" | "chest";
}

export interface Carried {
  readonly shape: CarryShape;
  readonly hip: Hung | null;
  readonly melee: Hung | null;
  readonly back: Hung | null;
}

/** The belt's middle over the joint of the hips, on a short jacket's hem (lower, it went into the fold of a raised thigh, and the holster touched the pouch on it) and round a long one, and its width (m). */
const BELT = { up: 0.03, overCoat: 0.045, width: 0.034 } as const;
const STRAP = { width: 0.034, shoulder: 0.8, hip: 0.09 } as const;
/** In how many pieces the belts and straps are made, and what of the small is left out, by the quality. */
const FULL = { pieces: 24, overCoat: 60, edges: true, bevel: 0.005 } as const;
const LITE = { pieces: 14, overCoat: 40, edges: false, bevel: 0 } as const;
type Detail = typeof FULL | typeof LITE;
/**
 * How a weapon lies on the back: turned from straight down, its middle this far down the strap's from the strap's own
 * (rad, m): clear of the hair; a long gun alone steeper than over a sheath. `close`: so far down its length from its
 * middle (m) is what lies the nearest: over a sheath its stock, a shotgun's its long barrel, which stood off the hip in a crouch.
 */
const BACK = { blade: { turn: 0.66, lower: 0.11, close: 0 }, long: { turn: 0.6, lower: 0.165, close: -0.08 }, alone: { turn: 0.5, lower: 0.1, close: 0 }, shotgun: { turn: 0.5, lower: 0.03, close: 0.2 } } as const;
/** Half the thickness of each thing that lies on the body, its case with it (m). */
const THICK = { pistol: 0.0155, revolver: 0.0205, blade: 0.016, long: 0.0225 } as const;
/** The baton hangs behind the middle of the belt by `back`, held under its pommel in a ring, and a tab of leather as wide and high as this joins the two (m). */
const BATON = { back: 0.03, ring: 0.027, tab: { wide: 0.03, high: 0.028 } } as const;
/** Half the baton's thickness at a height of the hand's (m): it gets thinner to its tip, and only so much of it has to be clear of a jacket's hem. */
const batonHalf = (y: number): number => (y > -0.07 ? 0.019 : 0.019 - ((-0.07 - y) * 0.01) / 0.34);
/** A holster's thickness at the muzzle against its top. */
const SLIM = 0.7;
/** The most a thing at the hip leans from upright (rad): it hangs, whatever the jacket's cut. */
const LEAN = 0.13;
/** A holster's muzzle hangs so much off what is under it (rad): over a jacket, whose hem swings out with the thigh, more. */
const CLEAR = { coat: 0.15, tight: 0.08 } as const;
/** The sheath's side to the body is filled out to the clothes by up to this much (m): straight, it would stand off the small of the back. */
const PAD = 0.03;
/** Between the clothes and what lies on them (m). */
const GAP = 0.002;

/** A point of a weapon's file in the frame of the hand that holds it (`weapon-mount.ts`): the barrel along -Y, the top at +Z. */
export const inHand = (kind: WeaponKind, x: number, y: number): readonly [y: number, z: number] => {
  const grip = GRIP[kind];
  if (!isMeleeKind(kind)) return [grip.x - x, y - grip.y];
  const { handle } = MELEE_HOLD[kind];
  const turned = (px: number, py: number) => [-px * Math.cos(handle) - py * Math.sin(handle), -px * Math.sin(handle) + py * Math.cos(handle)] as const;
  const [a, b] = [turned(x, y), turned(grip.x, grip.y)];
  return [a[0] - b[0], a[1] - b[1]];
};

/** The holster of a handgun, in its file's measures: from under the trigger to past the muzzle, the grip free. */
const HOLSTER: Readonly<Record<"pistol" | "revolver", readonly Flat[]>> = {
  pistol: [[-0.03, 0.056], [0.112, 0.056], [0.119, 0.046], [0.117, 0.004], [0.03, -0.006], [-0.03, -0.03]],
  revolver: [[-0.035, 0.066], [0.135, 0.07], [0.142, 0.06], [0.14, 0.008], [0.03, -0.004], [-0.035, -0.036]],
};
/** The blade's sheath in the same way, along its curve. */
const SHEATH: readonly Flat[] = [[-0.17, 0.0], [-0.06, -0.012], [0.08, -0.019], [0.23, -0.011], [0.408, 0.012], [0.412, -0.03], [0.23, -0.06], [0.08, -0.068], [-0.06, -0.062], [-0.17, -0.047]];
/** What a long gun takes of the back in its file's measures: its barrel and stock, and its grip and magazine, as boxes of two corners each. */
const LONG_SPAN: Readonly<Record<string, readonly (readonly [Flat, Flat])[]>> = {
  smg: [[[-0.21, 0.055], [0.21, 0.129]], [[-0.17, -0.129], [0.02, 0.055]]],
  rifle: [[[-0.4, 0.03], [0.4, 0.11]], [[-0.16, -0.148], [0.03, 0.03]]],
  shotgun: [[[-0.375, -0.081], [-0.2, 0.05]], [[-0.2, -0.02], [0.375, 0.081]]],
};

/** How something flat rests on the clothes: turned by `turn` first, then leaning as the clothes under it do. */
interface Rest {
  /** Its own frame to the body's: the thin side along +X before, the side away from the body. */
  readonly turn: Quaternion;
  /** The middle of the thing in its own frame, and where that goes but for how far out. */
  readonly own: Vector3;
  readonly middle: Vector3;
  /** Away from the body, unit, and the axis it may lean about. */
  readonly out: Vector3;
  readonly about: Vector3;
  /** A second one, for what is broad enough to lie flat across it too. */
  readonly roll?: Vector3;
  /** Half its thickness, or that at a point of the clothes. */
  readonly half: number | ((p: Vector3) => number);
  /** What of it is to lie the nearest to the clothes, from its middle, unturned; default the middle. */
  readonly close?: Vector3;
  /** Is a point of the clothes under it. */
  readonly under: (p: Vector3) => boolean;
  readonly most: number;
}

/** Lays it where its middle is the nearest to the clothes with no point of them in it: on two places, as a stiff thing lies. */
const rest = (surface: CarrySurface, r: Rest): { readonly at: Vector3; readonly turn: Quaternion } => {
  const points = surface.within(r.under);
  const thick = points.map((p) => (typeof r.half === "number" ? r.half : r.half(p)));
  let best = { far: 0, cost: Infinity, lean: Quaternion.Identity() };
  const rolls = r.roll ? [-4, -3, -2, -1, 0, 1, 2, 3, 4] : [0];
  for (let i = -8; i <= 8; i++)
    for (const k of rolls) {
      const lean = Quaternion.RotationAxis(r.about, (i / 8) * r.most).multiply(Quaternion.RotationAxis(r.roll ?? r.about, (k / 4) * r.most));
      const out = r.out.applyRotationQuaternion(lean);
      const reach = points.reduce((n, p, j) => Math.max(n, Vector3.Dot(p.subtract(r.middle), out) + thick[j]!), -Infinity) + GAP;
      const far = reach / Vector3.Dot(out, r.out);
      const cost = far + (r.close ? Vector3.Dot(r.close.applyRotationQuaternion(lean), r.out) : 0);
      if (Number.isFinite(cost) && cost < best.cost - 1e-6) best = { far, cost, lean };
    }
  const { far } = best;
  const turn = best.lean.multiply(r.turn);
  return { at: r.middle.add(r.out.scale(far)).subtract(r.own.applyRotationQuaternion(turn)), turn };
};

const placed = (at: Vector3, turn: Quaternion): Matrix => Matrix.Compose(Vector3.One(), turn, at);
/** From a flat outline (x, y) with its depth along Z to the hand's frame, where the same outline lies along Y and Z and the depth along X. */
const SIDE = Matrix.FromValues(0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1);

const UP = Vector3.Up();
const AHEAD = Vector3.Forward();

/** The buckle: a plate on the strap with a dark middle. */
const buckle = (shape: CarryShape, on: OnStrap, width: number, long = 0.046): void => {
  const across = Vector3.Cross(on.along, on.out).normalize();
  const frame = Matrix.Identity();
  Matrix.FromXYZAxesToRef(on.along, across, on.out, frame);
  frame.setTranslation(on.at);
  const box = (l: number, w: number): Flat[] => [[-l / 2, -w / 2], [l / 2, -w / 2], [l / 2, w / 2], [-l / 2, w / 2]];
  laySolid(shape, { outline: box(long, width + 0.01), near: -0.004, far: 0.005, bevel: 0, frame, stuff: "metal" }, on.on);
  const dark = box(long * 0.5, width * 0.55).map(([x, y]) => Vector3.TransformCoordinates(new Vector3(x, y, 0.0062), frame));
  shape.face(dark, on.out, "dark", [on.on]);
};

/** The place on a strap nearest to where `score` is the highest. */
const placeOn = (strap: readonly OnStrap[], score: (p: OnStrap) => number): OnStrap => strap.reduce((a, b) => (score(b) > score(a) ? b : a));

/** The belt of the hips, and its middle. */
const hipBelt = (shape: CarryShape, surface: CarrySurface, f: CarryFigure, detail: Detail) => {
  const middle = f.hips.add(UP.scale(f.coat ? BELT.overCoat : BELT.up));
  const own = new CarryShape();
  const belt = layLoop(own, surface, { origin: middle, across: UP, width: BELT.width, pieces: f.coat ? detail.overCoat : detail.pieces, edges: detail.edges, bridge: f.coat, over: f.coat ? "folds" : "tight" });
  if (!belt) return null;
  buckle(own, placeOn(belt, (p) => p.out.z - Math.abs(p.at.x - middle.x + 0.012) * 2), BELT.width);
  append(shape, own);
  surface.add(own.points, own.faces);
  return { middle, z: (Math.min(...belt.map((p) => p.at.z)) + Math.max(...belt.map((p) => p.at.z))) / 2 };
};

type Belt = NonNullable<ReturnType<typeof hipBelt>>;

/** What hangs by `own` on the right, its lower end `by` further out. */
const hungOff = ({ at, turn }: { readonly at: Vector3; readonly turn: Quaternion }, own: Vector3, by: number): Matrix => {
  const more = Quaternion.RotationAxis(AHEAD, by).multiply(turn);
  return placed(at.add(own.applyRotationQuaternion(turn)).subtract(own.applyRotationQuaternion(more)), more);
};

/** The handgun's holster on the right of the belt, hung by a loop over it. */
const holster = (shape: CarryShape, surface: CarrySurface, kind: "pistol" | "revolver", belt: Belt, f: CarryFigure, detail: Detail): Hung => {
  const outline = HOLSTER[kind].map(([x, y]) => inHand(kind, x, y));
  const top = Math.max(...outline.map(([y]) => y));
  const low = Math.min(...outline.map(([y]) => y));
  const half = THICK[kind];
  const at = new Vector3(0, belt.middle.y - BELT.width / 2 - top, belt.z - 0.03);
  const own = new Vector3(0, top, 0);
  const lie = rest(surface, { turn: Quaternion.Identity(), own, middle: at.add(own), out: Vector3.Right(), about: AHEAD, roll: UP, half, most: LEAN, under: (p) => p.x > 0.02 && p.y < at.y + top + 0.01 && p.y > at.y + low && Math.abs(p.z - at.z - 0.04) < 0.06 });
  const frame = hungOff(lie, own, f.coat ? CLEAR.coat : CLEAR.tight);
  const solid = SIDE.multiply(frame);
  laySolid(shape, { outline, near: -half, far: half, bevel: detail.bevel, frame: solid, stuff: "leather", slim: ([y]) => 1 - ((1 - SLIM) * (top - y)) / (top - low), mouth: outline.length - 1, both: true }, f.onHips);
  // The loop: from the holster's back up over the belt.
  const wide = outline.map(([, z]) => z);
  const z = (Math.min(...wide) + Math.max(...wide)) / 2;
  const [l, h, w] = [top - 0.02, top + BELT.width + 0.006, 0.018];
  laySolid(shape, { outline: [[l, z - w], [h, z - w], [h, z + w], [l, z + w]], near: -half, far: -half + 0.012, bevel: 0, frame: solid, stuff: "leather", both: detail.edges }, f.onHips);
  return { at: frame, on: "hips" };
};

/** The baton's ring on the left of the belt, and the tab that holds it there: a jacket's hem keeps the baton off the belt. */
const batonRing = (shape: CarryShape, surface: CarrySurface, belt: Belt, f: CarryFigure): Hung => {
  const [ringY] = inHand("baton", -0.19, 0);
  const at = new Vector3(0, belt.middle.y - ringY, belt.z - BATON.back);
  // The ring is what comes up to the belt; the baton hangs from it.
  const own = new Vector3(0, ringY, 0);
  const lie = rest(surface, { turn: Quaternion.Identity(), own, middle: at.add(own), out: Vector3.Left(), about: AHEAD, half: (p) => (Math.abs(p.y - belt.middle.y) < 0.02 ? BATON.ring : batonHalf(p.y - at.y)), most: f.coat ? 0 : LEAN / 2, under: (p) => p.x < -0.02 && p.y < at.y + 0.1 && p.y > at.y - 0.45 && Math.abs(p.z - at.z) < 0.03 });
  const frame = placed(lie.at, lie.turn);
  const ring = Array.from({ length: 8 }, (_, i): Flat => [Math.cos((i * Math.PI) / 4) * BATON.ring, Math.sin((i * Math.PI) / 4) * BATON.ring]);
  // Round the baton's own length: the outline's depth along the hand's Y.
  const along = Matrix.FromValues(1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, ringY, 0, 1);
  laySolid(shape, { outline: ring, near: -0.019, far: 0.019, bevel: 0, frame: along.multiply(frame), stuff: "leather", both: true }, f.onHips);
  const inward = Vector3.TransformNormal(Vector3.Right(), frame);
  const middle = Vector3.TransformCoordinates(own, frame);
  const to = surface.hit(surface.near(middle, UP, 0.05), middle, inward, 0.15)?.far ?? 0;
  const { wide, high } = BATON.tab;
  const [l, h] = [BATON.ring * 0.8, to + 0.003];
  if (h > l) laySolid(shape, { outline: [[l, ringY - high / 2], [h, ringY - high / 2], [h, ringY + high / 2], [l, ringY + high / 2]], near: -wide / 2, far: wide / 2, bevel: 0, frame, stuff: "leather", both: true }, f.onHips);
  return { at: frame, on: "hips" };
};

/** A strap over a shoulder to the other hip, and the way down along it on the back. `side`: 1 over the right shoulder. */
const shoulderStrap = (surface: CarrySurface, f: CarryFigure, side: 1 | -1, detail: Detail) => {
  const arm = side > 0 ? f.armR : f.armL;
  const top = new Vector3(arm.x * STRAP.shoulder, arm.y + 0.03, 0);
  const low = new Vector3(-arm.x * 1.05, f.hips.y + STRAP.hip, 0);
  const down = low.subtract(top).normalize();
  const middle = top.add(low).scaleInPlace(0.5);
  const across = Vector3.Cross(AHEAD, down).normalize();
  const own = new CarryShape();
  const strap = layLoop(own, surface, { origin: middle, across, width: STRAP.width, pieces: f.coat ? detail.overCoat : detail.pieces, edges: detail.edges, over: f.coat ? "folds" : "tight" });
  if (!strap) return null;
  buckle(own, placeOn(strap, (p) => p.out.z - Math.abs(p.at.y - (middle.y + 0.07)) * 4), STRAP.width, 0.04);
  return { own, down, middle, side };
};

const append = (to: CarryShape, from: CarryShape): void => {
  const n = to.at.length;
  to.at.push(...from.at);
  to.out.push(...from.out);
  to.on.push(...from.on);
  to.stuff.push(...from.stuff);
  for (const [a, b, c] of from.faces) to.faces.push([a + n, b + n, c + n]);
};

/** Is a flat point in the polygon, or no farther from it than `by`. */
const inside = (polygon: readonly Flat[], [x, y]: Flat, by: number): boolean => {
  let [odd, close] = [false, false];
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length]!;
    if (a[1] > y !== b[1] > y && x < a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])) odd = !odd;
    const [ex, ey] = [b[0] - a[0], b[1] - a[1]];
    const s = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1)));
    close ||= Math.hypot(a[0] + ex * s - x, a[1] + ey * s - y) < by;
  });
  return odd || close;
};

/** Something long flat on the back, its own length `along` (from its grip's end, in the hand's Y and Z) down the way `down`, its middle over `middle`: `parts` of it lie on the clothes. */
const onBack = (surface: CarrySurface, down: Vector3, middle: Vector3, along: Flat, parts: readonly (readonly Flat[])[], half: number, close: number): Matrix => {
  // The hand's thin side is along X: turned to face back, then its length down the way.
  const flat = Quaternion.RotationAxis(UP, Math.PI / 2);
  const own = new Vector3(0, along[0], along[1]).applyRotationQuaternion(flat);
  const turn = Quaternion.RotationAxis(AHEAD, Math.atan2(down.y, down.x) - Math.atan2(own.y, own.x)).multiply(flat);
  const wide = Vector3.Cross(AHEAD, down).normalize();
  const span = (k: 0 | 1) => { const all = parts.flat().map((p) => p[k]); return (Math.min(...all) + Math.max(...all)) / 2; };
  const centre = new Vector3(0, span(0), span(1));
  const at = middle.subtract(centre.applyRotationQuaternion(turn));
  const back = Quaternion.Inverse(turn);
  const lie = rest(surface, {
    turn, own: centre, middle: new Vector3(middle.x, middle.y, 0), out: new Vector3(0, 0, -1), about: wide, roll: down, half, most: 0.3, close: down.scale(close),
    under: (p) => {
      if (p.z > 0.02) return false;
      const q = p.subtract(at).applyRotationQuaternion(back);
      return parts.some((part) => inside(part, [q.y, q.z], 0.01));
    },
  });
  return placed(lie.at, lie.turn);
};

/** The blade's sheath: two long sides of as many points, the near face out to the clothes under it. */
const sheathOf = (surface: CarrySurface, outline: readonly Flat[], frame: Matrix, on: Shares): CarryShape => {
  const shape = new CarryShape();
  const half = 0.0115;
  const n = outline.length;
  const put = ([x, y]: Flat, z: number) => Vector3.TransformCoordinates(new Vector3(x, y, z), frame);
  const out = Vector3.TransformNormal(new Vector3(0, 0, 1), frame).normalize();
  const faces = surface.near(put([0, 0], 0), out, 0.25);
  const gap = (p: Flat): number => {
    const hit = surface.hit(faces, put(p, half), out.scale(-1), 0.12);
    return hit ? hit.far - 2 * half : 0;
  };
  const pads = outline.map((p, i) => {
    const mids = [outline[(i + 1) % n]!, outline[(i + n - 1) % n]!, outline[n - 1 - i]!].map(([x, y]): Flat => [(p[0] + x) / 2, (p[1] + y) / 2]);
    return Math.max(0, Math.min(PAD, ...[p, ...mids].map((q) => gap(q) - 2 * GAP)));
  });
  const [front, back] = [outline.map((p) => put(p, half)), outline.map((p, i) => put(p, -half - pads[i]!))];
  const face = (corners: readonly Vector3[], way: Vector3, stuff: Stuff) => {
    const up = Vector3.Cross(corners[1]!.subtract(corners[0]!), corners[2]!.subtract(corners[0]!)).normalize();
    shape.face(corners, Vector3.Dot(up, way) < 0 ? up.scale(-1) : up, stuff, [on]);
  };
  for (let i = 0; i + 1 < n / 2; i++) {
    const four = [i, i + 1, n - 2 - i, n - 1 - i];
    face(four.map((k) => front[k]!), out, "leather");
    face(four.map((k) => back[k]!), out.scale(-1), "leather");
  }
  const middle = front.reduce((a, b) => a.add(b), Vector3.Zero()).scaleInPlace(1 / n);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    face([back[i]!, back[j]!, front[j]!, front[i]!], front[i]!.add(front[j]!).scaleInPlace(0.5).subtract(middle), i === n - 1 ? "dark" : "leather");
  }
  return shape;
};

/** Everything `kit` takes, laid on the clothes `surface` (which takes the straps in, for what comes over them): the straps, the belt, then what hangs on them. */
export const layCarry = (surface: CarrySurface, kit: CarryKit, f: CarryFigure, lite = false): Carried => {
  const shape = new CarryShape();
  const detail = lite ? LITE : FULL;
  let melee: Hung | null = null;
  let back: Hung | null = null;
  const strapOver = (side: 1 | -1) => {
    const strap = shoulderStrap(surface, f, side, detail);
    if (strap) {
      append(shape, strap.own);
      surface.add(strap.own.points, strap.own.faces);
    }
    return strap;
  };
  const span = kit.long ? LONG_SPAN[kit.long] : undefined;
  const sheath = kit.melee === "blade" ? strapOver(1) : null;
  const sling = span ? strapOver(-1) : null;
  const handgun = kit.pistol === "pistol" || kit.pistol === "revolver" ? kit.pistol : null;
  const belt = handgun || kit.melee === "baton" ? hipBelt(shape, surface, f, detail) : null;
  /** Down the back to the hip across from the shoulder of `side`. */
  const downTo = (side: 1 | -1, turn: number) => new Vector3(-side * Math.sin(turn), -Math.cos(turn), 0);
  if (sheath) {
    const outline = SHEATH.map(([x, y]) => inHand("blade", x, y));
    // The handle over the shoulder, for the right hand.
    const grip: Flat[] = [inHand("blade", -0.4, 0.054), inHand("blade", -0.4, 0.02), inHand("blade", -0.17, -0.02), inHand("blade", -0.17, 0.02)];
    const [pommel, tip] = [grip[0]!, inHand("blade", 0.41, -0.01)];
    const at = onBack(surface, downTo(1, BACK.blade.turn), sheath.middle.add(UP.scale(-BACK.blade.lower)), [tip[0] - pommel[0], tip[1] - pommel[1]], [outline, grip], THICK.blade, BACK.blade.close);
    const case_ = sheathOf(surface, outline, SIDE.multiply(at), f.onChest);
    append(shape, case_);
    surface.add(case_.points, case_.faces);
    melee = { at, on: "chest" };
  }
  if (kit.long && span && sling) {
    const parts = span.map(([[x0, y0], [x1, y1]]) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => inHand(kit.long!, x!, y!)));
    const way = sheath ? BACK.long : kit.long === "shotgun" ? BACK.shotgun : BACK.alone;
    back = { at: onBack(surface, downTo(-1, way.turn), sling.middle.add(UP.scale(-way.lower)), [-1, 0], parts, THICK.long, way.close), on: "chest" };
  }
  const hip = handgun && belt ? holster(shape, surface, handgun, belt, f, detail) : null;
  if (kit.melee === "baton" && belt) melee = batonRing(shape, surface, belt, f);
  return { shape, hip, melee, back };
};

import type { AppearanceDescriptor } from "@seki/core";
import { Matrix, Quaternion, Vector3 } from "../babylon";
import { CarryShape, type OnStrap, layLoop, laySolid } from "./carry-shapes";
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

/** The belt's middle over the joint of the hips, under a short jacket's hem and round a long one, and its width (m). */
const BELT = { up: -0.035, overCoat: 0.045, width: 0.034 } as const;
const STRAP = { width: 0.034, shoulder: 0.8, hip: 0.07 } as const;
/** In how many pieces the belts and straps are made, and what of the small is left out, by the quality. */
const FULL = { pieces: 24, edges: true, bevel: 0.005 } as const;
const LITE = { pieces: 14, edges: false, bevel: 0 } as const;
type Detail = typeof FULL | typeof LITE;
/** How a weapon lies on the back: turned from straight down, its middle this far down the strap's from the strap's own (rad, m): clear of the hair. */
const BACK = { blade: { turn: 0.84, lower: 0.13 }, long: { turn: 0.78, lower: 0.15 } } as const;
/** Half the thickness of each thing that lies on the body, its case with it (m). */
const THICK = { pistol: 0.0155, revolver: 0.0205, baton: 0.024, blade: 0.016, long: 0.026 } as const;
/** A holster's thickness at the muzzle against its top. */
const SLIM = 0.7;
/** The most a thing at the hip leans from upright (rad): it hangs, whatever the jacket's cut. */
const LEAN = 0.13;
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
  readonly half: number;
  /** Is a point of the clothes under it. */
  readonly under: (p: Vector3) => boolean;
  readonly most: number;
}

/** Lays it where its middle is the nearest to the clothes with no point of them in it: on two places, as a stiff thing lies. */
const rest = (surface: CarrySurface, r: Rest): { readonly at: Vector3; readonly turn: Quaternion } => {
  const points = surface.within(r.under);
  let best = { far: Infinity, lean: Quaternion.Identity() };
  const rolls = r.roll ? [-4, -3, -2, -1, 0, 1, 2, 3, 4] : [0];
  for (let i = -8; i <= 8; i++)
    for (const k of rolls) {
      const lean = Quaternion.RotationAxis(r.about, (i / 8) * r.most).multiply(Quaternion.RotationAxis(r.roll ?? r.about, (k / 4) * r.most));
      const out = r.out.applyRotationQuaternion(lean);
      const reach = points.reduce((n, p) => Math.max(n, Vector3.Dot(p.subtract(r.middle), out)), -Infinity) + r.half + GAP;
      const far = reach / Vector3.Dot(out, r.out);
      if (Number.isFinite(far) && far < best.far - 1e-6) best = { far, lean };
    }
  const far = Number.isFinite(best.far) ? best.far : 0;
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
  const belt = layLoop(own, surface, { origin: middle, across: UP, width: BELT.width, pieces: detail.pieces, edges: detail.edges, bridge: f.coat });
  if (!belt) return null;
  buckle(own, placeOn(belt, (p) => p.out.z - Math.abs(p.at.x - middle.x + 0.012) * 2), BELT.width);
  append(shape, own);
  surface.add(own.points, own.faces);
  return { middle, z: (Math.min(...belt.map((p) => p.at.z)) + Math.max(...belt.map((p) => p.at.z))) / 2 };
};

type Belt = NonNullable<ReturnType<typeof hipBelt>>;

/** The handgun's holster on the right of the belt, hung by a loop over it. */
const holster = (shape: CarryShape, surface: CarrySurface, kind: "pistol" | "revolver", belt: Belt, f: CarryFigure, detail: Detail): Hung => {
  const outline = HOLSTER[kind].map(([x, y]) => inHand(kind, x, y));
  const top = Math.max(...outline.map(([y]) => y));
  const low = Math.min(...outline.map(([y]) => y));
  const half = THICK[kind];
  const at = new Vector3(0, belt.middle.y - BELT.width / 2 - top, belt.z - 0.03);
  const own = new Vector3(0, (top + low) / 2, 0);
  const lie = rest(surface, { turn: Quaternion.Identity(), own, middle: at.add(own), out: Vector3.Right(), about: AHEAD, roll: UP, half, most: LEAN, under: (p) => p.x > 0.02 && p.y < at.y + top + 0.01 && p.y > at.y + low && Math.abs(p.z - at.z - 0.04) < 0.06 });
  const frame = placed(lie.at, lie.turn);
  const solid = SIDE.multiply(frame);
  laySolid(shape, { outline, near: -half, far: half, bevel: detail.bevel, frame: solid, stuff: "leather", slim: ([y]) => 1 - ((1 - SLIM) * (top - y)) / (top - low), mouth: outline.length - 1, both: true }, f.onHips);
  // The loop: from the holster's back up over the belt.
  const wide = outline.map(([, z]) => z);
  const z = (Math.min(...wide) + Math.max(...wide)) / 2;
  const [l, h, w] = [top - 0.02, top + BELT.width + 0.006, 0.018];
  laySolid(shape, { outline: [[l, z - w], [h, z - w], [h, z + w], [l, z + w]], near: -half, far: -half + 0.012, bevel: 0, frame: solid, stuff: "leather", both: detail.edges }, f.onHips);
  return { at: frame, on: "hips" };
};

/** The baton's ring on the left of the belt. */
const batonRing = (shape: CarryShape, surface: CarrySurface, belt: Belt, f: CarryFigure): Hung => {
  const [ringY] = inHand("baton", -0.19, 0);
  const at = new Vector3(0, belt.middle.y - ringY, belt.z - 0.03);
  const own = new Vector3(0, -0.17, 0);
  const lie = rest(surface, { turn: Quaternion.Identity(), own, middle: at.add(own), out: Vector3.Left(), about: AHEAD, half: THICK.baton, most: LEAN, under: (p) => p.x < -0.02 && p.y < at.y + 0.1 && p.y > at.y - 0.45 && Math.abs(p.z - at.z) < 0.035 });
  const frame = placed(lie.at, lie.turn);
  const ring = Array.from({ length: 8 }, (_, i): Flat => [Math.cos((i * Math.PI) / 4) * 0.027, Math.sin((i * Math.PI) / 4) * 0.027]);
  // Round the baton's own length: the outline's depth along the hand's Y.
  const along = Matrix.FromValues(1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, ringY, 0, 1);
  laySolid(shape, { outline: ring, near: -0.019, far: 0.019, bevel: 0, frame: along.multiply(frame), stuff: "leather", both: true }, f.onHips);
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
  const strap = layLoop(own, surface, { origin: middle, across, width: STRAP.width, pieces: detail.pieces, edges: detail.edges });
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

/** Something long flat on the back along a strap: its frame, with the hand's -Y down the strap. */
const onBack = (surface: CarrySurface, down: Vector3, middle: Vector3, parts: readonly (readonly Flat[])[], half: number): Matrix => {
  const angle = Math.atan2(down.x, -down.y);
  // The hand's thin side is along X: turned to face back, then along the strap.
  const turn = Quaternion.RotationAxis(AHEAD, angle).multiply(Quaternion.RotationAxis(UP, Math.PI / 2));
  const wide = Vector3.Cross(AHEAD, down).normalize();
  const boxOf = (corners: readonly Flat[]) => {
    const [ys, zs] = [corners.map(([y]) => y), corners.map(([, z]) => z)];
    return [Math.min(...ys), Math.max(...ys), Math.min(...zs), Math.max(...zs)] as const;
  };
  const boxes = parts.map(boxOf);
  const [y0, y1, z0, z1] = boxOf(parts.flat());
  const ownWide = new Vector3(0, 0, 1).applyRotationQuaternion(turn);
  const side = Math.sign(Vector3.Dot(ownWide, wide)) || 1;
  // Its middle on the strap's.
  const at = middle.add(down.scale((y0 + y1) / 2)).subtract(wide.scale((side * (z0 + z1)) / 2));
  const lie = rest(surface, {
    turn, own: new Vector3(0, (y0 + y1) / 2, (z0 + z1) / 2), middle: new Vector3(middle.x, middle.y, 0), out: new Vector3(0, 0, -1), about: wide, roll: down, half, most: 0.3,
    under: (p) => {
      if (p.z > 0.02) return false;
      const d = p.subtract(at);
      const [along, over] = [-(d.x * down.x + d.y * down.y), side * (d.x * wide.x + d.y * wide.y)];
      return boxes.some(([a, b, c, d]) => along > a - 0.01 && along < b + 0.01 && over > c - 0.01 && over < d + 0.01);
    },
  });
  return placed(lie.at, lie.turn);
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
    const at = onBack(surface, downTo(1, BACK.blade.turn), sheath.middle.add(sheath.down.scale(BACK.blade.lower)), [[...outline, inHand("blade", -0.4, 0.054)]], THICK.blade);
    const case_ = new CarryShape();
    laySolid(case_, { outline, near: -0.0115, far: 0.0115, bevel: 0, frame: SIDE.multiply(at), stuff: "leather", mouth: outline.length - 1, both: true }, f.onChest);
    append(shape, case_);
    surface.add(case_.points, case_.faces);
    melee = { at, on: "chest" };
  }
  if (kit.long && span && sling) {
    const parts = span.map((box) => box.map(([x, y]) => inHand(kit.long!, x, y)));
    back = { at: onBack(surface, downTo(-1, BACK.long.turn), sling.middle.add(sling.down.scale(BACK.long.lower)), parts, THICK.long), on: "chest" };
  }
  const hip = handgun && belt ? holster(shape, surface, handgun, belt, f, detail) : null;
  if (kit.melee === "baton" && belt) melee = batonRing(shape, surface, belt, f);
  return { shape, hip, melee, back };
};

import re
p='packages/sim/src/systems/ai/round-cars.ts'
t=open(p).read()
a=t.index('/** `fitsAlong`, the gaps too far off'); b=t.index('/** Where the walk leads on from a place')
t=t[:a]+'''/** `fitsAlong`, the gaps too far off the piece to matter told by its middle: a distance falls by no more than the way there is long. */
const fitsPast = (gaps: readonly Gap[], a: P2, b: P2): boolean => {
  const [mid, reach] = [{ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, apart(a, b) / 2 + BODY_RADIUS];
  return gaps.every((g) => g(mid) >= reach || fitsPiece(g, a, b));
};

'''+t[b:]
a=t.index('  const open = (a: P2, b: P2): boolean =>')
t=t[:a]+'''  const open = (a: P2, b: P2): boolean => fitsPast(all, a, b) && straightWalk(ctx.world, { ...a, y: from.y }, { ...b, y: from.y });
  const onward = end ? null : (p: P2): Onward | null => stepOn(ctx, { ...p, y: from.y }, goal!);
  // With a car on the steering's step from every corner too, the way to the step from here at least.
  return firstPiece(from, end ? [...corners, end] : corners, end ?? last, open, onward) ?? (goal && roundCars(ctx, from, to));
};
'''
c=t.index('/**\n * Where one at `from` heads on his way')
t=t[:c]+'''/** A piece of the way not looked at yet: to corner `at`, the way there `cost` m long with it, by `first` (null while still by him); `least`: as long as the whole way is at the least. */
type Piece = { readonly at: number; readonly from: P2; readonly cost: number; readonly first: P2 | null; readonly least: number };

/**
 * The first piece of the shortest way from `from` over the `corners` to `last`, the last of them, or with `onward` to where that
 * leads on from any of them; null with none. A* with each piece looked at (`open`) only when the way by it is the next
 * shortest (G-2344): by a queue of six cars most of the 300 between their corners never are, and a look goes along the ground.
 */
const firstPiece = (from: P2, corners: readonly P2[], last: P2, open: (a: P2, b: P2) => boolean, onward: ((p: P2) => Onward | null) | null): P2 | null => {
  const left: Piece[] = [];
  const done = corners.map(() => false);
  const add = (at: number, by: P2, cost: number, first: P2 | null): void => void left.push({ at, from: by, cost, first, least: cost + Math.max(0, apart(corners[at]!, last) - (onward ? IN_CELLS : 0)) });
  // At a corner already, the way's first piece is the one on from it.
  for (const [i, p] of corners.entries()) add(i, from, apart(from, p), apart(from, p) < AT_CORNER ? null : p);
  let [way, length]: [P2 | null, number] = [null, Infinity];
  for (;;) {
    let best = -1;
    for (let i = 0; i < left.length; i++) if (best < 0 || left[i]!.least < left[best]!.least) best = i;
    const piece = left[best];
    if (!piece || piece.least >= length) return way;
    left[best] = left[left.length - 1]!;
    left.pop();
    const p = corners[piece.at]!;
    if (done[piece.at] || (piece.first && !open(piece.from, p))) continue;
    done[piece.at] = true;
    if (!onward && p === last) return piece.first ?? last;
    const on = onward?.(p);
    if (on && open(p, on.to)) {
      // Past the corner already he goes on to where it leads, not back to it.
      const past = open(from, on.to);
      const l = (past ? apart(from, on.to) : piece.cost + apart(p, on.to)) + on.rest;
      if (l < length) [way, length] = [past ? on.to : (piece.first ?? on.to), l];
    }
    for (const [i, q] of corners.entries()) if (!done[i]) add(i, p, piece.cost + apart(p, q), piece.first ?? q);
  }
};

'''+t[c:]
t=t.replace('''const AT_CORNER = 0.06;
''','''const AT_CORNER = 0.06;
/** The steering counts its way in cells, which comes out shorter than the crow's flight by less than this (m). */
const IN_CELLS = 1;
''')
t=t.replace("carGap, fits, fitsAlong, floorOf,","carGap, fits, fitsAlong, fitsPiece, floorOf,")
open(p,'w').write(t)
p='packages/sim/src/world/vehicle/beside-car.ts'
t=open(p).read()
t=t.replace('''export const fitsAlong = (gaps: readonly Gap[], from: P2, to: P2): boolean =>
  gaps.every((g) => leastAlong(g, from, to) >= Math.min(BODY_RADIUS, g(from)) - TOUCH);
''','''export const fitsAlong = (gaps: readonly Gap[], from: P2, to: P2): boolean => gaps.every((g) => fitsPiece(g, from, to));

/** The same past one gap. */
export const fitsPiece = (g: Gap, from: P2, to: P2): boolean => !comesWithin(g, from, to, Math.min(BODY_RADIUS, g(from)) - TOUCH);
''')
t=t.replace("import { approachPath, doorSpot,","import { approachPath, comesWithin, doorSpot,")
open(p,'w').write(t)
p='packages/sim/src/world/vehicle/door-approach.ts'
t=open(p).read()
t=t.replace('''const length = (pts: readonly P2[])''','''/**
 * Does the way a -> b come nearer to `g` than `near` (m): `leastAlong` against it, told as `goesThrough` is as soon as a point of
 * the way does, or none can. Asked of every piece of a walk round a queue of cars (G-2344).
 */
export const comesWithin = (g: (p: P2) => number, a: P2, b: P2, near: number): boolean => {
  const at = (k: number): number => g({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k });
  const length = Math.hypot(b.x - a.x, b.z - a.z);
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 40; i++) {
    const [m1, m2] = [lo + (hi - lo) / 3, hi - (hi - lo) / 3];
    const [g1, g2] = [at(m1), at(m2)];
    if (Math.min(g1, g2) < near) return true;
    // Every point left is within two thirds of what is left of the way from either; those dropped are no nearer than one asked.
    if (Math.max(g1, g2) - near >= ((hi - lo) * length * 2) / 3) return false;
    if (g1 < g2) hi = m2;
    else lo = m1;
  }
  return Math.min(at(0), at(1), at((lo + hi) / 2)) < near;
};

const length = (pts: readonly P2[])''',1)
open(p,'w').write(t)

import { routesLeftCheck } from "../content/traffic";
import type { VehicleState } from "../world/components";
import { type Vehicle, cannotStop, goesFirst, turnsOut } from "./traffic-bodies";
import { type Sample, bodyAt, halfOf, meet, meetingSamples } from "./traffic-body-stretches";

/**
 * The narrow places of the map (G-2375): where the bodies of two vehicles coming from opposite ways do not fit side by
 * side, on a tight bend or down a narrow street, and the turns they take there. Poland marks such a place with B-31 and
 * D-5 ("give way to oncoming traffic", `docs/prawo-drogowe.md`): one drives through the whole of it, the other waits
 * before it. `giveWayToBody` reads only the nearest place the two bodies meet, within both stopping ways: on Chmielna's
 * bend it moved as they came on, and the one giving way stopped in the other's way.
 *
 * Read off the two lanes' geometry and the two bodies once a pair, as `traffic-body-stretches.ts`, never written in by
 * hand: the pairs of places along the two lanes at which the bodies overlap, put together into boxes (the obstacle of a
 * coordination diagram, O'Donnell and Lozano-Pérez, "Deadlock-Free and Collision-Free Coordination of Two Robot
 * Manipulators", 1989). Outside its box no place of one meets any of the other's.
 */

/** A narrow place: from where to where along the lane of the one, and of the other coming (m). */
export interface Narrow {
  readonly from: number;
  readonly to: number;
  readonly oFrom: number;
  readonly oTo: number;
}

type Half = VehicleState["half"];
type Box = { from: number; to: number; oFrom: number; oTo: number; least: number; most: number };

/** Oncoming by the cosine of their headings (`lookAhead`'s own bound): somewhere in the place two meet that squarely. */
const ONCOMING = -0.7;
/** Left between two waiting in a queue (m), as `FOLLOW_GAP`: two places with no room for a car between them are one. */
const QUEUE_GAP = 2.2;
/** Where the one waiting stops short of the place (m): the metre `cannotStop` reads it by. */
const STOP_SHORT = 1;

const NONE: readonly Narrow[] = [];

const near = (p: Box, q: Box, room: number, oRoom: number): boolean =>
  p.from - q.to <= room && q.from - p.to <= room && p.oFrom - q.oTo <= oRoom && q.oFrom - p.oTo <= oRoom;

const join = (into: Box, q: Box): void => {
  into.from = Math.min(into.from, q.from);
  into.to = Math.max(into.to, q.to);
  into.oFrom = Math.min(into.oFrom, q.oFrom);
  into.oTo = Math.max(into.oTo, q.oTo);
  into.least = Math.min(into.least, q.least);
  into.most = Math.max(into.most, q.most);
};

/** The cosine between two samples' headings. */
const facingOf = (p: Sample, q: Sample): number => p.fx * q.fx + p.fz * q.fz;

/** Samples by the square cell of side `cell` they lie in. */
const cellsOf = (all: readonly Sample[], cell: number) => {
  const out = new Map<string, { readonly cx: number; readonly cz: number; readonly at: Sample[] }>();
  for (const p of all) {
    const [cx, cz] = [Math.floor(p.x / cell), Math.floor(p.z / cell)];
    const key = `${cx}:${cz}`;
    const known = out.get(key);
    if (known) known.at.push(p);
    else out.set(key, { cx, cz, at: [p] });
  }
  return out;
};

/** The narrow places of bodies `pa` and `pb` (`bodyAt`) meeting at the samples `A` and `B` of two lanes, along the first's. */
export const narrowsOf = (A: readonly Sample[], pa: Half, B: readonly Sample[], pb: Half): readonly Narrow[] => {
  const [room, oRoom] = [2 * pa.l + QUEUE_GAP, 2 * pb.l + QUEUE_GAP];
  // Bodies that touch lie no farther apart than both their half diagonals: a cell's are read against those round it.
  const cell = Math.hypot(pa.l, pa.w) + Math.hypot(pb.l, pb.w);
  const [inA, inB] = [cellsOf(A, cell), cellsOf(B, cell)];
  const cells = [...inA.values()].map(({ cx, cz, at }) => ({ at, round: [-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((j) => inB.get(`${cx + i}:${cz + j}`)?.at ?? [])) }));
  // Lanes side by side going one way meet all along and never oncoming: most pairs end here, the headings alone read.
  if (!cells.some(({ at, round }) => at.some((p) => round.some((q) => facingOf(p, q) <= ONCOMING && meet(p, pa, q, pb))))) return [];
  const add = (to: Box[], b: Box): void => {
    const known = to.find((k) => near(k, b, room, oRoom));
    if (known) join(known, b);
    else to.push(b);
  };
  let boxes: Box[] = [];
  for (const { at, round } of cells)
    for (const p of at)
      for (const q of round) {
        if (!meet(p, pa, q, pb)) continue;
        const facing = facingOf(p, q);
        add(boxes, { from: p.s, to: p.s, oFrom: q.s, oTo: q.s, least: facing, most: facing });
      }
  // Grown, two boxes may have come within a car of each other: joined until none is.
  for (let n = -1; n !== boxes.length; ) {
    n = boxes.length;
    const kept: Box[] = [];
    for (const b of boxes) add(kept, b);
    boxes = kept;
  }
  // Facing each other all through it: lanes that cross or merge there take turns by their own rules (`yieldAtCrossing`).
  return boxes.filter((b) => b.least <= ONCOMING && b.most < 0).map(({ from, to, oFrom, oTo }) => ({ from, to, oFrom, oTo })).sort((p, q) => p.from - q.from);
};

/** Two lanes' narrow places by the pair of bodies, read as each pair first comes, off the samples where any of theirs meet. */
interface Pair {
  readonly a: readonly Sample[];
  readonly b: readonly Sample[];
  readonly of: Map<string, readonly Narrow[]>;
}

/** Null where the widest bodies of the two lanes share no narrow place: then no others of theirs are asked. */
const pairOf = (ra: number, rb: number): Pair | null => {
  if (ra === rb) return null;
  const { a, b } = meetingSamples(ra, rb);
  return narrowsOf(a, halfOf(ra), b, halfOf(rb)).length === 0 ? null : { a, b, of: new Map() };
};

const pairs = new Map<string, Pair | null>();
const leftCheck = routesLeftCheck((kept) => {
  for (const key of pairs.keys()) if (!key.split(":").every((r) => kept(Number(r)))) pairs.delete(key);
});

/** The pair of two vehicles' lanes, read once. */
const pairAt = (a: Vehicle, b: Vehicle): Pair | null => {
  leftCheck();
  const [ra, rb] = [a.vehicle.route, b.vehicle.route];
  const key = `${ra}:${rb}`;
  let pair = pairs.get(key);
  if (pair === undefined) pairs.set(key, (pair = pairOf(ra, rb)));
  return pair;
};

/** The narrow places between the lanes of two vehicles, read once for the pair of lanes and bodies. */
export const narrowsBetween = (a: Vehicle, b: Vehicle): readonly Narrow[] => {
  const pair = pairAt(a, b);
  if (pair === null) return NONE;
  const [ha, hb] = [a.vehicle.half, b.vehicle.half];
  const sizes = `${ha.l}:${ha.w}:${hb.l}:${hb.w}`;
  let out = pair.of.get(sizes);
  if (!out) pair.of.set(sizes, (out = narrowsOf(pair.a, bodyAt(ha), pair.b, bodyAt(hb))));
  return out;
};

/**
 * Is the body of `v`, where it is, in the way of `o` driving on to `to` along its lane? The bodies alone, no gap round them:
 * two vans drive by each other on Chmielna's bend 5 cm apart, and where no gap is left one would wait for the other for good.
 */
const inWay = (v: Vehicle, o: Vehicle, to: number): boolean => {
  const here = { s: 0, x: v.position.x, z: v.position.z, fx: Math.sin(v.yaw), fz: Math.cos(v.yaw) };
  return !!pairAt(o, v)?.a.some((p) => p.s >= o.vehicle.s && p.s <= to && meet(p, o.vehicle.half, here, v.vehicle.half));
};

/** Does another of `self`'s lane drive ahead of it, not yet past `to` along it? One coming the other way waits for it alone. */
const drivesAhead = (self: Vehicle, to: number, live: ReadonlyMap<unknown, Vehicle>): boolean => {
  const { route, s } = self.vehicle;
  for (const { vehicle: v } of live.values()) if (v.route === route && v.v > 0 && v.s > s && v.s <= to) return true;
  return false;
};

/**
 * How far `self` may drive for `o` coming through a narrow place within `reach` ahead (m): up to just before it where
 * `o` is on it or goes first (`goesFirst`: one that can no longer stop, the nearer, the lower id), Infinity where
 * `self` does, so `o` waits outside it and no other rule need hold `self` for `o`. Before who is first, one whose body is
 * already in the other's way through goes: that one cannot get by it. One that would go first but stands is not held by
 * `self`, and may not drive on for long (behind the player's car left on the bend, in a queue): with room by it, it lets
 * `self` by and stays till `self` has driven on. Not one before the place standing for another of `self`'s lane that drives
 * through (`live`): its turn comes next, or a column would keep it there. Null: none decides between them (none near, one
 * is past it, both already on it, one turns out of its lane's end there or stepped aside off its lane, one stands), and the
 * other rules do.
 */
export const roomBeforeNarrow = (self: Vehicle, o: Vehicle, reach: number, live: ReadonlyMap<unknown, Vehicle>): number | null => {
  const [st, ot] = [self.vehicle, o.vehicle];
  if (st.aside !== 0 || ot.aside !== 0) return null;
  let room: number | null = null;
  for (const n of narrowsBetween(self, o)) {
    const [mine, theirs] = [n.from - st.s, n.oFrom - ot.s];
    if (mine > reach || st.s > n.to || ot.s > n.oTo) continue;
    // On the turn a lane ends in it is the junction's: one turning out gives way to the street by `lookAhead`'s rules (G-2288).
    if (turnsOut(self, n.to - st.s) || turnsOut(o, n.oTo - ot.s)) continue;
    // Is a body, where it is now, in the other's way through? Only one on the place or about to be can.
    const inMine = theirs < STOP_SHORT && inWay(o, self, n.to);
    const inTheirs = mine < STOP_SHORT && inWay(self, o, n.oTo);
    const [stands, oStands] = [st.v === 0, ot.v === 0];
    // Both on it or past stopping before it, one standing with room by it: it stays till the other, let in by it, is by.
    if (stands !== oStands && cannotStop(self, mine) && cannotStop(o, theirs) && !(stands ? inTheirs : inMine)) {
      room = stands ? 0 : (room ?? Infinity);
      continue;
    }
    if (mine <= 0 && theirs <= 0) return null;
    const first = inMine === inTheirs ? goesFirst(self, mine, o, theirs) : inTheirs;
    if (!first && oStands && !inMine && (theirs <= 0 || !drivesAhead(self, n.to, live))) continue;
    room = Math.min(room ?? Infinity, first ? Infinity : Math.max(0, mine - STOP_SHORT));
  }
  return room;
};

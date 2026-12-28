import type { Transform, Vec3 } from "@seki/core";
import type { CharacterRig } from "./character-rig";

/**
 * Which way a knocked-out or dead body lies (G-458, ADR-0075 stage 2). The prone pose reaches
 * from the feet behind the root to the head and the thrown-out arm ahead of it, about 2 m along
 * the body's yaw, while the simulation keeps the body out of walls only by a small circle: laid
 * down facing a wall, the head went into it. As the body goes down (a fall, or put down off the
 * shoulder) the renderer looks along the body's length and across it, turns it on the ground a
 * half or a quarter turn until the whole of it is clear, and where no turn is clear (a body
 * dropped against a wall) moves it off the wall by what is missing, at most `MAX_SHIFT`. Only
 * the picture moves: the simulation's place and yaw stay (its own place of the body is
 * ADR-0075 stage 4). A body falling dead (G-1152) is laid the same way, by all its fall goes over
 * (`clips/death-reach.ts`) in finer turns, and neither lies over the edge of what it stands on.
 */

/** Distance along a ray to the first wall (metres), or null when nothing is within `max`. */
export type WallProbe = (origin: Vec3, dir: Vec3, max: number) => number | null;

/**
 * How far the prone body reaches from its root at the 1.74 m build, metres: ahead (the head),
 * behind (the feet), to its right (the arm thrown out past the head) and to its left, with a
 * hand's breadth of margin.
 */
export const LYING_REACH = { ahead: 1.0, behind: 1.05, right: 0.85, left: 0.5 } as const;
/** Furthest the picture moves a body off a wall, metres. */
export const MAX_SHIFT = 0.5;
/** Height of the rays over the root: the lying body's middle. */
const PROBE_HEIGHT = 0.3;
/** Turns tried, in order of preference: as it fell, the other way round, then across. */
const TURNS = [0, Math.PI, Math.PI / 2, -Math.PI / 2] as const;
/** Radians per second the body turns on the ground; the shift goes at a metre per second. */
const TURN_RATE = Math.PI / 0.6;
const SHIFT_RATE = 1;
/** Ground no further under the body than this carries it (m): a step down does, a roof's edge does not. */
const STEP_DOWN = 0.5;
/** How finely the edge is looked for back along the way (m). */
const EDGE_STEP = 0.1;
/** Moved off one wall it may come to another: so many times it is moved on. */
const MOVES = 4;

/** How the picture lays a body: turned from the simulation's yaw and moved off its place (x, z). */
export interface LayOffset {
  readonly turn: number;
  readonly x: number;
  readonly z: number;
}

/** Room a body takes from its root one way: `way` from its facing (radians, to its right), `need` metres, `high` over the root. */
export interface Side {
  readonly way: number;
  readonly need: number;
  readonly high: number;
}
/** All the room a body takes, and the turns tried for it, in order of preference. */
export interface Reach {
  readonly sides: readonly Side[];
  readonly turns: readonly number[];
  /** Where it lies by its hips from the root (x, z), which stay within `far` of it wherever it is moved (ADR-0119 §4). */
  readonly hips?: { readonly x: number; readonly z: number; readonly far: number };
}

/** The knocked-out body's, prone. `scale`: the build's height over 1.74 m. */
const proneReach = (scale: number): Reach => ({
  sides: ([[0, "ahead"], [Math.PI, "behind"], [Math.PI / 2, "right"], [-Math.PI / 2, "left"]] as const).map(([way, side]) => ({ way, need: LYING_REACH[side] * scale, high: PROBE_HEIGHT })),
  turns: TURNS,
});

const DOWN: Vec3 = { x: 0, y: -1, z: 0 };

/** How far it is clear round `at`: to the first wall, or low over the ground to the edge of it too, up to `most` metres. A way asked for again is not looked along again. */
const lookRound = (at: Vec3, probe: WallProbe, most: number): ((heading: number, high: number) => number) => {
  const known = new Map<number, number>();
  const grounded = (x: number, z: number): boolean => probe({ x, y: at.y + PROBE_HEIGHT, z }, DOWN, PROBE_HEIGHT + STEP_DOWN) !== null;
  // A probe that knows no ground under the body itself knows no edge either.
  const edges = grounded(at.x, at.z);
  return (heading, high) => {
    const key = (Math.round((heading / Math.PI) * 1e4 + 8e4) % 2e4) * 100 + Math.round(high * 10);
    let clear = known.get(key);
    if (clear !== undefined) return clear;
    const [x, z] = [Math.sin(heading), Math.cos(heading)];
    clear = probe({ x: at.x, y: at.y + high, z: at.z }, { x, y: 0, z }, most) ?? most;
    if (edges && high <= PROBE_HEIGHT) while (clear > EDGE_STEP && !grounded(at.x + x * clear, at.z + z * clear)) clear -= EDGE_STEP;
    known.set(key, clear);
    return clear;
  };
};

/** Room left over round a body turned `turn` (metres, negative: in a wall or over an edge, no more than 0), and the way out of the tightest. */
const roomFor = ({ sides }: Reach, heading: number, look: (heading: number, high: number) => number): { room: number; out: { x: number; z: number } } => {
  let room = 0;
  let out = { x: 0, z: 0 };
  for (const { way, need, high } of sides) {
    const left = look(heading + way, high) - need;
    if (left >= room) continue;
    room = left;
    out = { x: -Math.sin(heading + way), z: -Math.cos(heading + way) };
  }
  return { room, out };
};

/**
 * How to lay a body at `at` clear of every wall: the first of its turns with room enough, else the
 * one with the most room, moved off its tightest wall by what is missing, and off the next.
 * `scale`: the prone body's build, its height over 1.74 m.
 */
export const layOffset = (at: Vec3, yaw: number, probe: WallProbe, scale = 1, reach: Reach = proneReach(scale)): LayOffset => {
  const far = Math.max(...reach.sides.map((s) => s.need));
  const look = lookRound(at, probe, far);
  let best: { turn: number; room: number; out: { x: number; z: number } } | null = null;
  for (const turn of reach.turns) {
    const r = roomFor(reach, yaw + turn, look);
    if (r.room >= 0) return { turn, x: 0, z: 0 };
    if (!best || r.room > best.room) best = { turn, ...r };
  }
  if (!best) return { turn: 0, x: 0, z: 0 };
  const heading = yaw + best.turn;
  let [x, z] = [0, 0];
  let [on, tight] = [{ x: 0, z: 0 }, { room: best.room, out: best.out }];
  for (let [i, most] = [0, best.room]; i < MOVES && tight.room < 0; i++) {
    const [toX, toZ] = [on.x - tight.out.x * tight.room, on.z - tight.out.z * tight.room];
    const share = Math.min(1, shareWithin(toX, toZ, MAX_SHIFT), reach.hips ? hipsShare(reach.hips, heading, toX, toZ) : 1);
    on = { x: toX * share, z: toZ * share };
    const way = Math.hypot(on.x, on.z);
    // Not to the other side of a wall behind it.
    if (way < 1e-6 || probe({ x: at.x, y: at.y + PROBE_HEIGHT, z: at.z }, { x: on.x / way, y: 0, z: on.z / way }, way + 0.1) !== null) break;
    // Off one wall and as deep in the next, it goes on: the place with the most room of those it came to stays.
    tight = roomFor(reach, heading, lookRound({ x: at.x + on.x, y: at.y, z: at.z + on.z }, probe, far));
    if (tight.room <= most) continue;
    most = tight.room;
    ({ x, z } = on);
  }
  return { turn: best.turn, x, z };
};

/** How much of the way to (x, z) stays within `far`. */
const shareWithin = (x: number, z: number, far: number): number => Math.min(1, far / Math.max(1e-6, Math.hypot(x, z)));
/** How much of the way to (x, z) keeps the hips of a body turned to `heading` as near its place as `hips` asks. */
const hipsShare = (hips: { readonly x: number; readonly z: number; readonly far: number }, heading: number, x: number, z: number): number => {
  const [sin, cos] = [Math.sin(heading), Math.cos(heading)];
  const [hx, hz] = [hips.x * cos + hips.z * sin, hips.z * cos - hips.x * sin];
  let share = 1;
  while (share > 0 && Math.hypot(hx + x * share, hz + z * share) > hips.far) share -= 0.1;
  return Math.max(0, share);
};

interface Lay {
  turn: number;
  x: number;
  z: number;
  target: LayOffset;
  lying: boolean;
}

const NONE: LayOffset = { turn: 0, x: 0, z: 0 };
const lays = new WeakMap<CharacterRig, Lay>();

/** The build's height over 1.74 m, from the rig's hips (0.92 m at 1.74 m). */
const scaleOf = (rig: CharacterRig): number => rig.legL.position.y / 0.92;

const toward = (from: number, to: number, step: number): number => from + Math.sign(to - from) * Math.min(Math.abs(to - from), step);

/**
 * Eases how the body lies on the ground: chosen as it goes down (`t.unconscious`, not on a
 * shoulder), back to none while it is picked up or gets up. `settle` lays it at once (a body
 * streaming in lying), `reach` is what it takes lying another way than prone. The offset to lay over the simulation's place and yaw, or null for a
 * body that never lay turned (its root is left as the transform put it).
 */
export const layBody = (rig: CharacterRig, dt: number, t: Transform, carried: boolean, probe: WallProbe | undefined, settle = false, reach?: () => Reach): LayOffset | null => {
  const lying = !!t.unconscious && !carried;
  let s = lays.get(rig);
  if (!s) {
    if (!lying || !probe) return null;
    s = { turn: 0, x: 0, z: 0, target: NONE, lying: false };
    lays.set(rig, s);
  }
  if (lying && !s.lying) s.target = probe ? layOffset(t.position, t.yaw, probe, scaleOf(rig), reach?.()) : NONE;
  if (!lying) s.target = NONE;
  s.lying = lying;
  // Picked up, it comes round to the carrier quicker than it turned going down.
  const k = settle ? Infinity : dt * (carried ? 2 : 1);
  s.turn = toward(s.turn, s.target.turn, k * TURN_RATE);
  s.x = toward(s.x, s.target.x, k * SHIFT_RATE);
  s.z = toward(s.z, s.target.z, k * SHIFT_RATE);
  if (!lying && s.turn === 0 && s.x === 0 && s.z === 0) lays.delete(rig);
  return s;
};

/** The body lies turned and moved by `lay` already (`layBody` did not see it go down): it comes round from there when it is picked up. */
export const laidAt = (rig: CharacterRig, lay: LayOffset): void => {
  lays.set(rig, { turn: lay.turn, x: lay.x, z: lay.z, target: lay, lying: true });
};

/** Puts the root of a lying body where `lay` has it, over the simulation's place (`t`, lifted `lift`). */
export const placeLaid = (rig: CharacterRig, t: Transform, lift: number, lay: LayOffset): void => {
  rig.root.position.set(t.position.x + lay.x, t.position.y + lift, t.position.z + lay.z);
  rig.root.rotation.y = t.yaw + lay.turn;
};

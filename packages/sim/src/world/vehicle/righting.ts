import { type BodySpec, type VehicleSpec, vehicleSpec } from "@seki/core";
import { GRAVITY, restHeight } from "./body";
import { SCRAPE, UPRIGHT, bodyUnder, floorUnder, rowsUnder } from "./body-ground";
import { driven } from "./drivetrain";
import { FORWARD, type Quat, UP, type V3, dot, fromYaw, length, qmul, scale, slerp, toWorld, v3 } from "./frame";
import { LEVEL, REACHES, type Spot, type Way, alongWall, planeAt, readsLevel, spotsIn } from "./righting-spots";
import { type CarState, type Righting, isFront, mountOf } from "./state";
import { groundNormal } from "./suspension";
import type { CarGround } from "./car-ground";

/*
 * An overturned car back onto its wheels (G-1158 round 2, the user's decision of 6.12: "it lies, then
 * stands on its wheels"). The pattern: the open-world game's flip recovery ("unflip": a car on its
 * side or roof, all but still for a while, turns itself back onto its wheels). Unlike the games that
 * teleport it upright or ask for a key, it turns where it lies, smoothly (a quaternion's spherical
 * interpolation eased in and out, its centre lifted just so far that no corner of its box goes under
 * the ground's plane), and every car the same, hers and the ones nobody drives: nothing jumps in the
 * picture. The solids push it off a wall after each step (`collideSolids`); `catchFallen` stays the
 * net under the map, not the way back. Where it turns upright (round 4) is the racing game's safe
 * spot: the ground sampled under its whole outline, the nearest spot where its box fits on one level,
 * reached by a level shift within the turn, not a respawn at the track's last checkpoint, and sought
 * with its constraints relaxed in turn (round 6, constraint relaxation: a spawn finder's margin let
 * down, then its radius widened, until a spot fits); past two turns that leave it lying again it gives
 * up and lies, as the games' net against a flip loop, unless someone drives it.
 */

/** Its up farther from the vertical than this (cos 60°): it lies on its side or its roof. */
const TILT = 0.5;
/**
 * Its up farther from the vertical than this (cos 37°, the steepest ground it turns upright onto,
 * `LEVEL`) with a wheel off the ground: it leans on two wheels and the edge of its body, not on its
 * wheels (G-1158 round 3). On a kerb with a wheel in the air it stands nearly level, past this.
 */
const LEAN = LEVEL;
/** Seconds it lies overturned and all but still before it turns, and the seconds the turn takes. */
export const RIGHTING = { wait: 3, turn: 1 } as const;
/** All but still: slower than this (m/s) and turning slower than this (rad/s). */
const STILL = { v: 0.5, w: 0.5 } as const;
/**
 * How many seconds lain each second not lying still takes back (`watchOverturn`, G-1236): a wheel's
 * touch or a jolt of a step or a few costs a few steps of its wait, not the whole of it. Perched on a
 * ledge's edge, a van's stick-slip (0.5-0.8 m/s for 1-6 steps) set it back to nothing 2.8 s into its
 * wait, and it lay 5 s longer. The integrating debouncer (Ganssle, "A Guide to Debouncing": a count up
 * while the input is high, down while low, the output switched at its top). Unlike Ganssle's, it
 * falls faster than it rises and the turn waits on the input being high in that step, not on the count
 * alone. At 4 the most it counts (its wait and its search, `SWEEP`, 3.4 s) runs out within the second
 * it stands still on its wheels before it sleeps (`driveCar`): one that stood up lies its wait anew.
 */
const LEAK = 4;
/** Turns back it takes without standing on its wheels in between before it gives up (`gaveUp`). */
const TRIES = 2;
/** A search's answer that no turn stands it on its wheels better than it stands (`turnFor`, G-1263). */
const STAYS = "stays";

/** The turn's share done `t` seconds in, eased in and out (smoothstep). */
const eased = (t: number): number => {
  const u = t / RIGHTING.turn;
  return u * u * (3 - 2 * u);
};

/**
 * Its wheels carry less than this share of its weight (of what of it presses it along its up, on a
 * slope): its body bears on the ground (G-1198 round 2). Driven nose first off a ledge slowly, its
 * front wheels hung over it and its floor came to rest on the edge, its centre of mass behind it: the
 * floor bore 62-100% of its weight, its rear tyres' grip on what was left under the floor's scrape
 * (`SCRAPE` 0.5 of the rest), and neither reverse nor full throttle moved it (high-centred, as a real
 * car beached on a ledge). A van bridging a 1.5 m step, its rear wheels on the edge and its nose on
 * the lower floor, stood so on 64% of it. On its wheels a still car stands on all of it.
 */
const BEARS = 0.75;

/** The weight its wheels carry (N). */
const carried = (car: CarState): number => car.wheels.reduce((sum, w) => sum + w.load, 0);

/**
 * Its body bears its weight (its wheels carry less than `BEARS` of it) and its wheels cannot drag it off
 * (G-1198 round 2, G-1201; not on repulsors): a wheel hangs free (its floor on a ledge's edge, or
 * bridging a step), or the grip of its driven wheels (the tyres' peak, the rear's wider) is less than its
 * body's scrape (`SCRAPE` of the rest; its floor on a ridge between its wheels, they carried 28% of it).
 * With a wheel on a block whose corner bore its floor (G-1201) its wheels carried 51-64% of it, as little
 * as a van's bridging a step, but its driven wheels' grip was some 1.5 times its floor's scrape: it
 * drove off the block on its own.
 */
const highCentred = (car: CarState, up: number): boolean => {
  const spec = vehicleSpec(car.model);
  const weight = GRAVITY * spec.mass * up;
  const wheels = carried(car);
  if (car.hover || wheels >= BEARS * weight) return false;
  if (car.wheels.some((w) => w.contact === null)) return true;
  const t = spec.tyre;
  const grip = car.wheels.reduce((sum, w, i) => (driven(spec, i) ? sum + w.load * t.longitudinal.d * (isFront(i) ? 1 : t.rearGrip) : sum), 0);
  return grip < SCRAPE * (weight - wheels);
};

/** A pedal pressed past this (0..1) drives it; slower than this (m/s) under it, it gets nowhere. */
export const PRESSED = { pedal: 0.1, v: 0.2 } as const;

/** A road tyre's slip ratio at its longitudinal peak (`vehicle-spec.ts`: some 12%, traction control's `TC_SLIP` in `tyre.ts`): past it, it spins. */
const PEAK_SLIP = 0.12;

/**
 * Its driver presses a pedal (throttle, or the brake that reverses it) and it gets nowhere, its body
 * bearing its weight (G-1201): its wheels' grip was more than its body's scrape (`highCentred`), but
 * the edge of a block under its floor caught its floor as it moved. Not where the slope holds it back
 * (G-1273): its tyres, gripping under their peak, push it its way (its gear's) less than the slope pulls
 * it back. The van at the foot of a 30% slope on a light throttle, its front wheels on the slope and its
 * floor's tail on the level, its rear tyres at 4% slip, pushed with 1960 N against the slope's 3400 N:
 * its floor held it from rolling back, it did not stop it. Turned 1 m up the slope, it rolled back onto
 * its tail and was turned again; the other models stopped there on their wheels alone. Its driven tyres
 * spinning past their peak (`PEAK_SLIP`), its floor took their load and their grip: a delivery van on full
 * throttle at a 40% slope's foot, its tail on the level and its rear tyres at 1400% slip, is turned up it.
 */
const pushedInVain = (car: CarState, up: number): boolean => {
  if (car.hover || Math.max(car.controls.throttle, car.controls.brake) <= PRESSED.pedal || length(car.vel) >= PRESSED.v) return false;
  const spec = vehicleSpec(car.model);
  const push = car.wheels.reduce((sum, w) => sum + w.fx, 0) - GRAVITY * spec.mass * toWorld(car.q, FORWARD).y;
  const spins = car.wheels.some((w, i) => driven(spec, i) && Math.abs(w.slipRatio) > PEAK_SLIP);
  return (spins || push * Math.sign(car.gear) > 0) && carried(car) < BEARS * GRAVITY * spec.mass * up;
};

/**
 * It lies on its side or its roof, or leans on its body with a wheel off the ground, or its body bears
 * its weight and its wheels cannot drag it off (`highCentred`) or its driver gets nowhere under a pedal
 * (`pushedInVain`): it does not stand on its wheels. The last two are the racing game's stuck check
 * ("unstuck", the car that cannot move put back on the track, its test no progress under throttle).
 * Unlike the games', it reads the body's load and its driven wheels' grip besides, so a car nobody
 * drives (no throttle to read) is turned off a ledge as well; its progress is its speed all through
 * the wait, not a distance over it (no point where the wait began to save); and it is turned to the
 * nearest spot that fits as an overturned car is, not reset to a checkpoint.
 */
export const overturned = (car: CarState): boolean => {
  const up = toWorld(car.q, UP).y;
  return up < TILT || (up < LEAN && car.wheels.some((w) => w.contact === null)) || highCentred(car, up) || pushedInVain(car, up);
};

/**
 * Level speed (m/s) under which a car `crawls` on (G-1267), half a walk's 1.4: past it, its floor's
 * scrape is back. With none, its floor slid as on ice at 6 m/s, ran into the blocks' sides and sat 10 cm
 * in them (the median of 18 runs); at 1 m/s 7 cm.
 */
const CRAWL = 0.7;

/**
 * It gave up its turns back (`gaveUp`: no spot within its reach where its whole floor stands, `STAYS`, or
 * two turns that left it lying), stands on its wheels with its body bearing its weight (`overturned`),
 * its driver at its wheel with the handbrake off, and it goes slower than `CRAWL`: under the throttle
 * (`crawlsAlong`), its floor slides unscraped on what it bears on the way its wheels drive it, and they
 * drag it along (G-1267; `groundContacts`). On a field of 0.3 m blocks 1.2 m apart, wider than its
 * search's reach, its floor on their tops and its wheels in the gaps, its tyres' grip was less than its
 * floor's scrape and it stood for good (18 runs of 18). Its driver's hands off the pedals or on the
 * handbrake, or on its side or roof, it does not slide down a slope on its body (across it, 0.8-2.2 m in
 * 10 s with its handbrake on); on its wheels again, its floor scrapes as before (unscraped as long as it
 * crawls on, the median of the field's runs' deepest floor went from 2.2 to 2.9 cm). The racing game's
 * chassis of no friction (a car's body that slides off what it hangs on, its wheels' grip what moves it);
 * unlike the games', only where its turns gave up and under its driver's pedal, at a crawl: nothing
 * pushes it, so one whose wheels hang free stays (on 0.35 m blocks).
 */
export const crawls = (car: CarState, driven: boolean): boolean =>
  driven &&
  !car.controls.handbrake &&
  gaveUp(car) &&
  toWorld(car.q, UP).y >= UPRIGHT &&
  Math.hypot(car.vel.x, car.vel.z) < CRAWL &&
  overturned(car);

/** Its heading: where its front points, or on its nose or its tail where its roof does. */
const headingOf = (q: Quat): number => {
  const f = toWorld(q, FORWARD);
  if (Math.hypot(f.x, f.z) > 0.3) return Math.atan2(f.x, f.z);
  const u = toWorld(q, UP);
  const h = f.y < 0 ? u : scale(u, -1);
  return Math.atan2(h.x, h.z);
};

/** The rotation that turns the world's up onto `n`, about a level axis. */
const tiltOnto = (n: V3): Quat => {
  const axis = v3(n.z, 0, -n.x);
  const l = length(axis);
  if (l < 1e-9) return { w: 1, x: 0, y: 0, z: 0 };
  const half = Math.acos(Math.min(1, n.y)) / 2;
  const k = Math.sin(half) / l;
  return { w: Math.cos(half), x: axis.x * k, y: 0, z: axis.z * k };
};

/** The height its centre needs at rotation `q` for every corner of its box to be on or over the ground's plane (`ground` under it, normal `n`). */
const clearAt = (spec: BodySpec, q: Quat, ground: number, n: V3): number => {
  const { x, y, z } = spec.half;
  let low = Infinity;
  for (const cy of [-spec.comHeight, 2 * y - spec.comHeight]) {
    for (const cx of [-x, x]) for (const cz of [-z, z]) low = Math.min(low, dot(toWorld(q, v3(cx, cy, cz)), n));
  }
  return ground - low / n.y;
};

/**
 * No solid stands in its box's outline upright on `spot` (at its heading, its level shift away) on the
 * floor there, nor across the way there from its centre (on the higher of that floor and `here`, the
 * one under it): the walls it is pushed out of after each step (`collideSolids`, G-1202; set down half
 * in a murek, a planter or a building, it was pushed out by up to metres, or a corner of its box past
 * the body's circles stayed in it). A spawn's overlap test before a teleport (Unity's
 * `Physics.CheckBox`, Unreal's `EncroachingBlockingGeometry` before `TeleportTo`), on the solids' own
 * footprints. Unlike theirs, in the plane: the box's outline from its floor and the step it drives over
 * up to its roof, and its way a line, not its box swept (it may lie against the wall it is turned away
 * from, and its turn lifts it over what is low). A wall gets no margin: it is no ledge to slide off.
 */
const clearOfSolids = (car: CarState, spec: BodySpec, g: CarGround, spot: Spot, here: number): boolean => {
  if (!g.solidIn) return true;
  const at = { x: car.pos.x + spot.shift.x, z: car.pos.z + spot.shift.z };
  const outline = [v3(-1, 0, -1), v3(1, 0, -1), v3(1, 0, 1), v3(-1, 0, 1)].map((c) => {
    const d = toWorld(fromYaw(spot.yaw), v3(c.x * spec.half.x, 0, c.z * spec.half.z));
    return { x: at.x + d.x, z: at.z + d.z };
  });
  const height = 2 * spec.half.y;
  return !g.solidIn(outline, spot.ground, height) && !g.solidIn([car.pos, at], Math.max(spot.ground, here), height);
};

/** Its turn from where it lies to heading `yaw` on the plane `at` (its height `ground`, normal `n`, its level shift there). */
const turnOnto = (car: CarState, spec: BodySpec, at: { yaw: number; ground: number; n: V3; shift: V3 }): Righting => {
  const { yaw, ground, n, shift } = at;
  const sunk = Math.max(0, clearAt(spec, car.q, planeUnder(ground, n, shift, 1), n) - car.pos.y);
  return { from: car.q, to: qmul(tiltOnto(n), fromYaw(yaw)), y0: car.pos.y, sunk, ground, n, shift, t: 0 };
};

/**
 * Its centre's height `s` of the way through its turn `r` (eased), at rotation `q`: from where it was to
 * its rest over the ground, never lower than its box needs (less what of its box lay sunk at the start,
 * let out as it turns). Up early and down late (G-1198 round 2: a crane's lift, move and set down):
 * shifted down off a step's edge at the pace of its shift, the end of its box that lay on the edge sank
 * into the upper level before it was past the edge.
 */
const centreAt = (spec: VehicleSpec, r: Righting, q: Quat, s: number): number => {
  const rest = r.ground + restHeight(spec) / r.n.y;
  const w = rest < r.y0 ? s * s : 1 - (1 - s) * (1 - s);
  return Math.max(r.y0 + (rest - r.y0) * w, clearAt(spec, q, planeUnder(r.ground, r.n, r.shift, 1 - s), r.n) - r.sunk * (1 - s));
};

/**
 * Of its turn (G-1198): how many of its poses are read for a sweep through the ground (`sweeps`), how
 * much deeper than at its start a point of its body may go into the ground in one (m: the floor's
 * points sink as much on their springs), how many turns one search reads at most (a ledge all round:
 * past them it takes the nearest spot that fits, as before), and how many it reads a step (round 2:
 * up to 45 in one step cost 4-6 ms on the city's ground, against 1.4 ms of the search before).
 */
const SWEEP = { poses: 16, give: 0.1, reads: 48, perStep: 2 } as const;

/**
 * Its turn `r` sweeps its body through the ground (G-1198): a pose of it (`SWEEP.poses` along it) with a
 * point of its floor or its roof deeper in the ground than `lay` (the deepest at its start, let out as
 * it turns) and `SWEEP.give`. The turn is kinematic, its contacts off (`stepRighting`), so its path is
 * tested before it is taken: a moving body against the static world sampled along its motion (Ericson,
 * "Real-Time Collision Detection", 5.5, dynamic intersection tests; a step's solid is wider than the
 * way between two poses, so none is passed through unseen). Unlike continuous collision detection,
 * which cuts the motion at its first contact, the spot is rejected and the search moves on: hung nose
 * down on a step's edge, turned onto either level, its box swept through the step's face.
 */
const sweeps = (car: CarState, spec: VehicleSpec, g: CarGround, r: Righting, lay: number): boolean => {
  // Turned from nearer upright than its floor alone is asked at (high-centred), its roof stays clear.
  const roof = toWorld(r.from, UP).y < UPRIGHT;
  for (let k = 1; k <= SWEEP.poses; k++) {
    const s = k / SWEEP.poses;
    const q = slerp(r.from, r.to, s);
    const pos = v3(car.pos.x + r.shift.x * s, centreAt(spec, r, q, s), car.pos.z + r.shift.z * s);
    if (bodyUnder(car.model, spec, { pos, q }, g, roof) > lay * (1 - s) + SWEEP.give) return true;
  }
  return false;
};

/**
 * At the end of its turn `r` it stands on its wheels, its floor clear of the ground (G-1203 round 2):
 * its floor's points at rest over the spot, read over its `whole` outline (`floorUnder`) or, relaxed,
 * its rows at its front, middle and back alone (`rowsUnder`), no deeper than `FLOOR_CLEAR` in the
 * ground. The relaxed reads were the contacts' until they came to read the whole floor (ADR-0120 D2):
 * then nothing was relaxed, and a car hemmed in by a fence over a ridge between its rows was turned
 * through the fence onto the clear spot past it (G-1202). `fitsAt` reads the ground round its outline (its corners and the middles of its sides), so a
 * ridge 0.3 m high under its floor between those reads passed it: set down with the wheels of one side
 * on the ridge and its floor 0.05 m in it, it slid back onto its floor and was turned again, 2-4 times
 * in 16 s. Its rows and sides alone missed a block between its middle and front rows (G-1209): beached
 * on the block's edge under its driver's throttle, it was set down 0.5 m back with the block under its
 * floor ahead of its middle row, drove onto it again and was turned again, every 3-4 s. A spawn's check
 * of the body's own shape at the spot before it is put there (as `clearOfSolids` does for the solids),
 * against the height field over its whole footprint (an occupancy test, G-1198's `SPACING` apart).
 * Unlike a check of the box alone, the floor's height over the ground at rest (`DRIVE_OVER`) is the
 * body's: what fits under it (a kerb) does not reject the spot.
 */
const standsAt = (car: CarState, spec: VehicleSpec, g: CarGround, r: Righting, whole: boolean): boolean => {
  const at = v3(car.pos.x + r.shift.x, r.ground + restHeight(spec) / r.n.y, car.pos.z + r.shift.z);
  // Down as far as the ground under its lowest wheel lies under the spot's plane, the ground's under its
  // centre (G-1263 round 3): over a block, its wheels in the gaps round it, it came down onto the block on
  // its floor and was turned again where it stood every 4.2 s. Never up: set on its wheels on four blocks
  // round a gap, it stood on their tops until its throttle drove it off them onto its floor again.
  let sink = 0;
  const slope = groundNormal(g, at.x, at.z, r.ground);
  for (let i = 0; i < 4; i++) {
    const m = toWorld(r.to, mountOf(spec, i));
    const h = g.heightAt(at.x + m.x, at.z + m.z, at.y + m.y);
    // Each wheel on the ground's slope (G-1269): one by an edge it read as a slope rolled it off the spot.
    if (!readsLevel(g, at.x + m.x, at.z + m.z, h, slope)) return false;
    sink = Math.min(sink, h - (r.ground - (r.n.x * m.x + r.n.z * m.z) / r.n.y));
  }
  const pose = { pos: v3(at.x, at.y + sink, at.z), q: r.to };
  return (whole ? floorUnder(car.model, spec, pose, g) : rowsUnder(car.model, spec, pose, g)) <= FLOOR_CLEAR;
};

/** How deep its floor at rest may go into the ground of a spot it is set down on (m): a hair, for the ground's curve under its length. */
const FLOOR_CLEAR = 0.02;

/**
 * Of the spots clear of the solids read so far (`open`), the nearest where it stands (`standsAt`), its
 * whole floor read, else its rows alone, its sweep not read (its turn rides over the ground, `liftOut`):
 * its turn when the search reads no more (`SWEEP.reads`, G-1209 round 2) or no turn was clear of its
 * sweep (G-1271). An anytime search's answer at its deadline (Dean and Boddy, 1988), the best it found:
 * on a field of 0.3 m blocks 1.5 m apart the reads of its whole floor took up the cap, and it was turned
 * onto the blocks under its floor 4 times in 18 s. Across a bank 0.4-0.8 m high every turn onto a spot
 * its whole floor stood on swept through the bank; set down astride it (where its rows stood, or at the
 * nearest spot), it sat on it and was turned again (13-21 runs of 56). All in one step, none a sweep.
 */
const atCap = (car: CarState, spec: VehicleSpec, g: CarGround, open: readonly Spot[], whole = true): Spot | undefined =>
  open.find((spot) => standsAt(car, spec, g, turnOnto(car, spec, spot), whole)) ?? (whole ? atCap(car, spec, g, open, false) : undefined);

/**
 * Its turn back onto its wheels, sought in its `step`th step of seeking (G-1198 round 2): to the
 * nearest spot that fits (the search relaxed in turn until one does, those with a solid on the way last
 * of all) whose turn does not sweep its body through the ground and where it stands (`standsAt`: its
 * floor read whole, then, past every reach, as its rows read it, G-1209), each spot read once in
 * the first relaxation it fits in; past `SWEEP.reads` turns read, to the nearest spot clear of the
 * solids where it stands (`atCap`: its whole floor, else its rows), or with none clear, to the nearest
 * spot that fits (as before); past every spot with none clear of its sweep, as at the cap; with no spot,
 * where it lies, on the ground under its centre. Past its own
 * heading's spots clear of the solids, those of its heading laid along the wall by it (`alongWall`,
 * G-1212) are read as its own were, before its own heading's spots in a wall. Null while it
 * seeks on. The reads are spread over steps (time slicing, as a game's path search amortised over
 * frames): `SWEEP.perStep` a step, those before this step's passed over as read (none of them was
 * clear, or it would turn already). Unlike a search whose progress is
 * kept between frames, the step alone tells where it is (the seconds it has lain, saved), so a loaded
 * game seeks on as the saved one does.
 *
 * On its wheels already (high-centred, its up past `UPRIGHT`), only a spot where its whole floor stands
 * is a turn's (G-1263): `STAYS` with none clear of the solids. A spot its rows alone clear sets it down
 * as it stands, its floor on what lies between its rows: on the field of blocks (G-1209 round 2), no spot
 * within its reach clear under its whole floor, it was turned where it stood every 4.4 s. The stuck
 * check's reset that changes nothing is no reset (a racing game's respawn onto a spot that puts the car
 * back in the state it was reset from is a reset loop); unlike a game's, with no spot to move it to it
 * is left where it stands, its wheels down, as a car on its side is left once it gave up (`gaveUp`).
 */
const turnFor = (car: CarState, spec: VehicleSpec, g: CarGround, yaw: number, step: number): Righting | null | typeof STAYS => {
  const first = step * SWEEP.perStep;
  let read = 0;
  let nearest: Spot | null = null;
  let lay: number | null = null;
  let near = -1;
  // The spots with a solid on the way (G-1202), of every reach: read last, a car pushed off a wall after
  // its turn rather than one left lying. Each spot's way is asked only as it comes to be read.
  const walled: Spot[] = [];
  // The spots clear of the solids, read once more with its floor read as its rows read it (G-1209)
  // where none stands clear under its whole floor: a ridge left between its rows (two walls round it,
  // no spot clear of the ridge between them) rather than a car pushed metres off a wall.
  const open: Spot[] = [];
  const here = g.heightAt(car.pos.x, car.pos.z, car.pos.y);
  const onWheels = toWorld(car.q, UP).y >= UPRIGHT;
  let way: Way | null = { yaw };
  const along = REACHES.map((far) => ({ far, along: true }));
  for (const pass of [...REACHES.map((far) => ({ far, along: false })), "open", ...along, "walled"] as const) {
    if (onWheels && (pass === "open" || pass === "walled")) continue;
    if (pass === along[0]) [way, near] = [alongWall(car, spec, g, yaw, here), -1];
    const fresh = typeof pass === "object";
    const spots = pass === "walled" ? walled : pass === "open" ? open : way ? spotsIn(car, spec, g, way, near, pass.far) : [];
    if (fresh) near = pass.far;
    for (const spot of spots) {
      if (fresh && !clearOfSolids(car, spec, g, spot, here)) {
        if (!pass.along) walled.push(spot);
        continue;
      }
      if (fresh) open.push(spot);
      nearest ??= spot;
      const i = read++;
      if (i >= SWEEP.reads) return onWheels ? STAYS : turnOnto(car, spec, atCap(car, spec, g, open) ?? nearest);
      if (i < first) continue;
      if (i >= first + SWEEP.perStep) return null;
      lay ??= Math.max(0, bodyUnder(car.model, spec, car, g, toWorld(car.q, UP).y < UPRIGHT));
      const turn = turnOnto(car, spec, spot);
      if (standsAt(car, spec, g, turn, fresh) && !sweeps(car, spec, g, turn, lay)) return turn;
    }
  }
  if (onWheels) return STAYS;
  return turnOnto(car, spec, atCap(car, spec, g, open) ?? nearest ?? { yaw, ...planeAt(g, car.pos.x, car.pos.z, car.pos.y), shift: v3(0, 0, 0) });
};

/** How many steps ahead and behind in its turn the lift is read (`liftOut`), and how fast it may rise to it and fall from it (m/s). */
const LIFT = { steps: 8, rate: 1.5 } as const;

/**
 * How far its centre at `at`, `s` of the way through its turn `r` (`dt` a step), is lifted for its body
 * to keep out of the ground (G-1198 round 2): no deeper than it lay at its start, let out as it turns.
 * A turn none of whose spots was clear (`turnFor`) rides over the step's edge instead of through it (a
 * kinematic body's projection out of the static world after its move, as a character controller's
 * recovery from penetration), set down at its end on the spot that fits. The lift its poses `LIFT.steps`
 * ahead and behind need, less `LIFT.rate` for the time to them (a moving maximum): an edge between two
 * of the sweep's poses, clipped by a corner of its box for a step or two, lifts it over a few steps,
 * not in one (0.14 m in a step, the picture's jerk). Its body at its start (`lay`) read where it began.
 */
const liftOut = (car: CarState, spec: VehicleSpec, g: CarGround, r: Righting, at: V3, s: number, dt: number): number => {
  const roof = toWorld(r.from, UP).y < UPRIGHT;
  const began = { pos: v3(at.x - r.shift.x * s, r.y0, at.z - r.shift.z * s), q: r.from };
  const lay = Math.max(0, bodyUnder(car.model, spec, began, g, roof));
  let lift = 0;
  for (let k = -LIFT.steps; k <= LIFT.steps; k++) {
    const t = r.t + k * dt;
    if (t < 0 || t > RIGHTING.turn) continue;
    const sk = eased(t);
    const q = slerp(r.from, r.to, sk);
    const pos = v3(at.x + r.shift.x * (sk - s), centreAt(spec, r, q, sk), at.z + r.shift.z * (sk - s));
    lift = Math.max(lift, bodyUnder(car.model, spec, { pos, q }, g, roof) - lay * (1 - sk) - LIFT.rate * Math.abs(k) * dt);
  }
  return lift;
};

/**
 * Set down by its turn back onto its wheels (G-1210): turned (`rightings`), its turn ended, and its
 * driver presses no pedal (nor the handbrake, which holds it anyway): it is held where it was set down
 * as a braked car is (`holdStill`), till a pedal lets it go. Put back 0.4-0.7 m from a ledge's edge on
 * ground falling 2-3% towards it (the city's ground there), its driver's hands off the pedals, it
 * rolled over the edge again and was turned again. A physics engine's body put to sleep after a
 * teleport (PhysX `putToSleep` after `setGlobalPose`, Bullet's deactivation), woken by a force; a
 * racing game's reset onto the track, at a standstill under the brake till the throttle. Unlike the
 * engines', it is the parking anchor's (its springs work under it) and the driver's pedal wakes it,
 * not any force; unlike a spot chosen on the level, it costs the search nothing: the ground there fell
 * 2-4% everywhere within its reach.
 */
export const setDown = (car: CarState): boolean =>
  car.rightings !== undefined && !car.righting && !car.controls.handbrake && Math.max(car.controls.throttle, car.controls.brake) <= PRESSED.pedal;

/** It turned back onto its wheels `TRIES` times without standing on them since: it lies on, and may sleep, until something moves it (`wake`). */
export const gaveUp = (car: CarState): boolean => !car.righting && (car.rightings?.n ?? 0) >= TRIES;

/**
 * Counts the seconds a car on wheels lies overturned and all but still, each step it does not taking
 * `LEAK` steps back (G-1236: a wheel's touch or a jolt does not start its wait anew); at `RIGHTING.wait` it seeks
 * its turn (`turnFor`, over a few steps) and the turn begins, unless it gave up (`gaveUp`) with nobody
 * at its wheel: one someone drives always turns back (round 5, the decision of 6.12: her car stands on
 * its wheels again, she never lies in it for good).
 * And how long it has stood since its last turn: past `RIGHTING.wait` on its wheels the turn held,
 * its tries start anew.
 */
export const watchOverturn = (car: CarState, spec: VehicleSpec, g: CarGround, dt: number, driven: boolean): void => {
  if (car.hover) return;
  const lying = overturned(car);
  const tries = car.rightings;
  // Held where it was set down (`setDown`), it has not stood on its own yet: the hold lasts till a pedal.
  if (tries) tries.stood = lying ? 0 : setDown(car) ? tries.stood : tries.stood + dt;
  if (tries && tries.stood >= RIGHTING.wait) delete car.rightings;
  if (!lying || (gaveUp(car) && !driven) || length(car.vel) > STILL.v || length(car.ang) > STILL.w) {
    if (car.overturned === undefined) return;
    const left = car.overturned - LEAK * dt;
    if (left > 0) car.overturned = left;
    else delete car.overturned;
    return;
  }
  car.overturned = (car.overturned ?? 0) + dt;
  // Its steps lain, counted whole: past the wait, how long it has sought its turn (`turnFor`).
  const seeking = Math.round(car.overturned / dt) - Math.round(RIGHTING.wait / dt);
  if (seeking < 0) return;
  const turn = turnFor(car, spec, g, headingOf(car.q), seeking);
  if (!turn) return;
  delete car.overturned;
  // No spot to stand it on (G-1263): it gives up at once, and one someone drives seeks again past its wait.
  if (turn === STAYS) {
    car.rightings = { n: TRIES, stood: 0 };
    return;
  }
  car.rightings = { n: (car.rightings?.n ?? 0) + 1, stood: 0 };
  car.righting = turn;
};

/** The height of the plane through `ground` (normal `n`) under its centre with `k` of its level shift still to go. */
const planeUnder = (ground: number, n: V3, shift: V3, k: number): number => ground + ((n.x * shift.x + n.z * shift.z) * k) / n.y;

/**
 * A step of its turn, if one is under way (returns true then): its rotation eased from where it lay to
 * upright on the ground's plane where its box fits, its centre shifted level there by the same share
 * and from where it was to its rest over the ground, never lower than its box needs (less what of its
 * box lay sunk at the start, let out as it turns), still. The driver's controls wait for its end. A
 * knock in the meantime (it moves again after the step that stilled it) ends the turn where it is: the
 * body takes the blow and lies until still. Nothing in the game knocks it yet (`collideTraffic` and
 * `collideSolids` only push a still car aside); a car's blow on a car would.
 */
export const stepRighting = (car: CarState, spec: VehicleSpec, g: CarGround, dt: number): boolean => {
  const r = car.righting;
  if (!r) return false;
  if (length(car.vel) > STILL.v || length(car.ang) > STILL.w) {
    delete car.righting;
    return false;
  }
  const s0 = eased(r.t);
  r.t = Math.min(RIGHTING.turn, r.t + dt);
  const s = eased(r.t);
  car.q = slerp(r.from, r.to, s);
  // Shifted by the step's share of its level shift, not set: the solids' push off a wall stays.
  const at = v3(car.pos.x + r.shift.x * (s - s0), centreAt(spec, r, car.q, s), car.pos.z + r.shift.z * (s - s0));
  car.pos = v3(at.x, at.y + liftOut(car, spec, g, r, at, s, dt), at.z);
  car.vel = v3(0, 0, 0);
  car.ang = v3(0, 0, 0);
  car.hold = null;
  // Its tyres set down with no slip of before (round 6: a slip angle carried from the fall pushed it,
  // still and with no throttle, ever faster off the ledge it was set down by).
  for (const w of car.wheels) [w.omega, w.alpha] = [0, 0];
  if (r.t >= RIGHTING.turn) {
    delete car.righting;
    car.still = 0;
  }
  return true;
};

import type { BodySpec } from "@seki/core";
import { DRIVE_OVER } from "./body";
import { UP, type V3, dot, fromYaw, toWorld, v3 } from "./frame";
import type { CarState } from "./state";
import type { CarGround } from "./car-ground";
import { NORMAL_SPAN, groundNormal } from "./suspension";

/*
 * Where an overturned car turns back onto its wheels (`righting.ts`): the spots round it where its box
 * fits on one level, and the heading it is turned to there.
 */

/** Ground steeper than this (cos 37°) under it: it turns upright to the vertical, not onto the slope. */
export const LEVEL = 0.8;
/** Its turn's level shift to where its box fits on one level, tried in steps of `step` m in eight ways. */
const SPOT = { step: 0.5, ways: 8 } as const;
/**
 * The search for that spot, its constraints relaxed in turn until one fits (`spotsIn`): first within
 * `reach` m with a `margin` round its outline (round 5: set down with its side a hand's breadth from a
 * ledge's edge, it slid off it again), the margin let down to none, then farther (round 6: a van's
 * outline with the margin fitted on no level within 2.5 m of a ledge askew to it; turned where it lay,
 * its box half in the step's face, it lay again and turned again without end).
 */
const SEARCH = [
  { reach: 2.5, margin: 0.3 },
  { reach: 2.5, margin: 0.15 },
  { reach: 2.5, margin: 0 },
  { reach: 5, margin: 0.3 },
  { reach: 5, margin: 0 },
] as const;

/** The search's reaches, nearest first: the relaxations of each try the spots past the one before. */
export const REACHES = [...new Set(SEARCH.map((s) => s.reach))];

/** The ground's plane at (x, z) (its height and normal, upright past `LEVEL`), the ground under (x, z) read from height `from`. */
export const planeAt = (g: CarGround, x: number, z: number, from: number): { ground: number; n: V3 } => {
  const ground = g.heightAt(x, z, from);
  const slope = groundNormal(g, x, z, ground);
  return { ground, n: slope.y >= LEVEL ? slope : UP };
};

/**
 * The ground under its whole outline upright at (x, z) at heading `yaw` and `margin` round it (its
 * corners and the middles of its sides; its centre is the plane's) keeps within the step a car drives
 * over of the ground's plane there (`plane`): its box fits there on one level. Not over a ledge, a box
 * half on each level.
 */
const fitsAt = (g: CarGround, spec: BodySpec, yaw: number, at: V3, from: number, margin: number, plane: { ground: number; n: V3 }): boolean => {
  const { ground, n } = plane;
  for (const i of [-1, 0, 1]) {
    for (const k of [-1, 0, 1]) {
      if (i === 0 && k === 0) continue;
      const d = toWorld(fromYaw(yaw), v3(i * (spec.half.x + margin), 0, k * (spec.half.z + margin)));
      if (Math.abs(g.heightAt(at.x + d.x, at.z + d.z, from) - (ground - (n.x * d.x + n.z * d.z) / n.y)) > DRIVE_OVER) return false;
    }
  }
  return true;
};

/**
 * A wheel's normal (as the wheel reads it, `groundNormal`) tilted off the ground's slope under its centre
 * (`slope`) no farther than a step it drives over (`DRIVE_OVER`) across the normal's reads tilts it, 27°
 * (G-1269).
 * Set down on its roof's spot over a ditch 0.4 m deep, its front wheels 0.05-0.1 m past the far edge, they
 * read a slope of 39° and their springs pushed it back at 0.2 m/s in 2 steps, past its hold: its front
 * wheels fell in, its floor came to rest on the near edge, and it was turned again, 2-3 times in 14 s (10 runs
 * of 28). A spawn's check that the body rests on its supports where it is put, as `fitsAt` reads its outline;
 * unlike a check of the ground alone, it reads what the wheel reads, so a gentler wheel normal lets it pass.
 */
export const readsLevel = (g: CarGround, x: number, z: number, from: number, slope: V3): boolean =>
  dot(groundNormal(g, x, z, from), slope) >= (2 * NORMAL_SPAN) / Math.hypot(2 * NORMAL_SPAN, DRIVE_OVER);

/** The heading it is turned to and where the spots round it are counted from (its centre, or `base` off it). */
export type Way = { yaw: number; base?: V3 };

/**
 * A spot it may turn upright at: its heading there, the plane there, its level shift, the first of the
 * search's relaxations it fits in, and its cost, the way there with a change of level, up or down,
 * counting as far as the level way.
 */
export type Spot = { yaw: number; ground: number; n: V3; shift: V3; tier: number; cost: number };

/**
 * The spots past `near` and within `far` of its centre (or of `way.base` off it) where its box at
 * `way.yaw` fits on one level (`fitsAt`) with the margin of one of the search's relaxations of that
 * reach (`SEARCH`), each in the first it fits in, those of an earlier first and the nearest of them first
 * (G-1158 round 4): it stays on the level under its centre where it can (round 5: turned down onto the
 * lower level, its box swept through the step's face). Of two as near, the first tried. A spot within the
 * near reach fits none of the far's relaxations that it did not fit at the near's (their margins are the
 * near's).
 */
export const spotsIn = (car: CarState, spec: BodySpec, g: CarGround, way: Way, near: number, far: number): Spot[] => {
  const { yaw, base } = way;
  const from = car.pos.y;
  const here = g.heightAt(car.pos.x, car.pos.z, from);
  const spots: Spot[] = [];
  for (let r = 0; r <= far + 1e-9; r += SPOT.step) {
    if (r <= near + 1e-9) continue;
    for (let k = 0; k < (r === 0 ? 1 : SPOT.ways); k++) {
      const a = (2 * Math.PI * k) / SPOT.ways;
      const shift = base ? v3(base.x + r * Math.sin(a), 0, base.z + r * Math.cos(a)) : v3(r * Math.sin(a), 0, r * Math.cos(a));
      const at = v3(car.pos.x + shift.x, 0, car.pos.z + shift.z);
      const plane = planeAt(g, at.x, at.z, from);
      const tier = SEARCH.findIndex((s) => s.reach === far && fitsAt(g, spec, yaw, at, from, s.margin, plane));
      if (tier >= 0) spots.push({ yaw, ...plane, shift, tier, cost: r + Math.abs(plane.ground - here) });
    }
  }
  return spots.sort((a, b) => a.tier - b.tier || a.cost - b.cost);
};

/** How far its side is set off the wall its heading is laid along (m, `alongWall`). */
const WALL_GAP = 0.05;

/** The angle `a` brought within ±π. */
const wrapped = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * Its heading laid along the nearest wall its box reaches at any heading (within its half diagonal of
 * its centre), the way along it nearer its own, and its centre set off the wall by its half width and
 * `WALL_GAP` where nearer (G-1212): the spots its own heading leaves are all in a wall. On its roof
 * 0.1 rad askew in an alley 0.1 m wider than it on each side, its box fitted nowhere within 5 m at its
 * own heading; turned where it lay, two corners stood in the walls and the solids pushed it to and fro
 * (`collideSolids` moves it, never turns it), 6-23 m in 20 s. A racing game's reset laid along the track
 * (the car put back on the road facing its way) and a parking spot's heading taken from the kerb, here
 * the wall's edge (`CarGround.wallBy`). Unlike theirs, only past every spot of its own heading (a car
 * that fits as it lies is turned as before), and one wall's heading, not a sweep of headings: an
 * alley's walls run together, and a sweep would read the ground and the solids for each.
 */
export const alongWall = (car: CarState, spec: BodySpec, g: CarGround, yaw: number, here: number): Way | null => {
  const wall = g.wallBy?.(car.pos.x, car.pos.z, here, 2 * spec.half.y, Math.hypot(spec.half.x, spec.half.z));
  if (!wall) return null;
  const a = Math.atan2(wall.along.x, wall.along.z);
  const ahead = wrapped(a - yaw);
  const turn = Math.abs(ahead) <= Math.PI / 2 ? ahead : wrapped(a + Math.PI - yaw);
  if (Math.abs(turn) < 1e-3) return null;
  const off = Math.max(0, spec.half.x + WALL_GAP - wall.gap);
  return { yaw: yaw + turn, base: v3(wall.out.x * off, 0, wall.out.z * off) };
};

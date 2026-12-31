import { bodySpec } from "@seki/core";
import { barrierPiecesNear } from "../content/barrier-index";
import { clearOfPieces, clearOfSolids } from "../content/lane-room";
import type { Pt } from "../content/lublin/roads";
import { surfaceY } from "../content/lublin/terrain";
import { offWay } from "./police-driver";
import type { LanePath } from "./police-lanes";

/*
 * What stands by a unit's way for good, as the map has it: the furniture, the trees and the walls the lanes keep off
 * (`lane-room.ts`), and the fences, hedges and garden walls beside them. The lanes and their links are laid half a car and a
 * hand's breadth off them, which holds for the car's middle: round a radius of 3 to 5 m its nose's outer corner sweeps 1.6 m
 * off the line, half a metre past its side, into the lamp by it (G-2188). There it keeps over, as for a parked car (`overForParked`).
 */

/** Is everything the map has standing at least `room` m from (x, z), at the height of a car on the road there? */
export const clearOfMap = (x: number, z: number, room: number): boolean => {
  if (!clearOfSolids(x, z, room)) return false;
  const near = barrierPiecesNear(x, z).filter((b) => Math.hypot(b.x - x, b.z - z) - b.r < room);
  return near.length === 0 || clearOfPieces(near, x, z, surfaceY(x, z), room);
};

/** Its outline nearer a solid than this on its way (m) it keeps over, by this much where it may, else by this little: under the hand's breadth a lane's line leaves it. */
const TOUCH = 0.15;
const WANTED = 0.3;
/** It keeps over by steps of this, by this much at most (m). */
const OVER_STEP = 0.1;
const OVER_MOST = 0.7;
/** Its place over holds from this far behind its middle to this far ahead (m): into the bend, and till its tail is out of it. */
const HELD = { behind: 1, ahead: 5 } as const;

const { x: HALF_W, z: HALF_L } = bodySpec("tessen-hover").half;
/** Its outline is read at places this far apart at most (m). */
const APART = 0.2;
const places = (half: number): number[] => {
  const n = Math.ceil((2 * half) / APART);
  return Array.from({ length: n + 1 }, (_, k) => (2 * half * k) / n - half);
};
/** The outline of the car: right of its middle and ahead of it (m). */
const OUTLINE: readonly Pt[] = [...places(HALF_L).flatMap((l): Pt[] => [[-HALF_W, l], [HALF_W, l]]), ...places(HALF_W).flatMap((w): Pt[] => [[w, -HALF_L], [w, HALF_L]])];

/** And what stands inside it, by discs of its half width along its middle line: their middles ahead of its own (m). */
const DISCS = places(HALF_L - HALF_W);

/** Is the car's outline `room` m off all that stands there, its middle `over` m aside of the way at `s`, heading along it? */
const outlineClear = (path: LanePath, s: number, over: number, room: number, clear: typeof clearOfMap): boolean => {
  const p = offWay(path, s, over);
  const at = (w: number, l: number, off: number): boolean => clear(p.x + p.tz * w + p.tx * l, p.z - p.tx * w + p.tz * l, off);
  return at(0, 0, Math.hypot(HALF_W, HALF_L) + room) || (DISCS.every((l) => at(0, l, HALF_W + room)) && OUTLINE.every(([w, l]) => at(w, l, room)));
};

/** How far aside of its way (m, negative to its left) the car goes by what stands at `s` along it: 0 where it does on its line, or nowhere near it. */
export const overAt = (path: LanePath, s: number, clear: typeof clearOfMap = clearOfMap): number => {
  if (outlineClear(path, s, 0, TOUCH, clear)) return 0;
  for (const room of [WANTED, TOUCH])
    for (let k = 1; k <= Math.round(OVER_MOST / OVER_STEP); k++) for (const over of [-k * OVER_STEP, k * OVER_STEP]) if (outlineClear(path, s, over, room, clear)) return over;
  return 0;
};

/** `outlineClear` by the map of each half metre of a way, `over` it and with its room, read once: standing behind one in its way a unit asked for all of them each step. */
const outlines = new WeakMap<LanePath, Map<string, boolean>>();

/** Does the car, kept `over` m aside of its way from `along` on for `ahead` m, go by what the map has there with `room` m beside it? */
export const overIsClear = (path: LanePath, along: number, ahead: number, over: number, room: number = TOUCH): boolean => {
  let read = outlines.get(path);
  if (!read) outlines.set(path, (read = new Map()));
  for (let s = Math.floor(along * 2) / 2; s <= Math.min(path.length, along + ahead); s += 0.5) {
    const key = `${s} ${over.toFixed(2)} ${room}`;
    let clear = read.get(key);
    if (clear === undefined) read.set(key, (clear = outlineClear(path, s, over, room, clearOfMap)));
    if (!clear) return false;
  }
  return true;
};

/** `overAt` of each half metre of a way, read once: a metre apart the nose's corner went by a lamp between two of them. */
const ways = new WeakMap<LanePath, Map<number, number>>();

/** How far aside of its way the car keeps `along` it for what stands by it: the farthest over of the places it holds it for (`HELD`). */
export const overForSolids = (path: LanePath, along: number, clear: typeof clearOfMap = clearOfMap): number => {
  let read = ways.get(path);
  if (!read) ways.set(path, (read = new Map()));
  let most = 0;
  for (let s = Math.max(0, Math.ceil((along - HELD.behind) * 2) / 2); s <= Math.min(path.length, along + HELD.ahead); s += 0.5) {
    let over = read.get(s);
    if (over === undefined) read.set(s, (over = overAt(path, s, clear)));
    if (Math.abs(over) > Math.abs(most)) most = over;
  }
  return most;
};

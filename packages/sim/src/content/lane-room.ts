import { VEHICLE_SIZE } from "@seki/core";
import { type FurniturePiece, bodyNear } from "./furniture-index";
import { distanceToPiece } from "./lublin/furniture";
import { nearestWall } from "./lublin/places";
import { surfaceY } from "./lublin/terrain";

/*
 * The room a lane's line keeps from the map's solids (G-2163, G-2168). The furniture, the trees and the walls stand where
 * OSM, the orthophoto and the surface model have them; a lane's line and a link between two lanes are the
 * game's own, so they give way: a lane edges towards its street's axis past a trunk at the kerb (`laneLine`), a link takes
 * another of its arcs (`linkArc`). A parked car is the game's too and keeps off the lanes itself (`fits`). So do the walls,
 * fences and hedges (`nearCarLane`, `barrier-room.ts`): they are laid by the lanes, so the lanes cannot read them here, and
 * `lane-clear.test.ts` holds the two apart (G-2204).
 */

/** Half the widest car that drives a lane's line, Tessen's patrol car (m). */
export const HALF_CAR = VEHICLE_SIZE["tessen-hover"].width / 2;
/** A line nearer than this to a solid gives way (m): half that car and a hand's breadth. */
export const LINE_ROOM = HALF_CAR + 0.08;
/**
 * And then goes by it at this much (m): a unit on a call at 11 m/s runs up to 0.2 m off its lane's line, so 1.2 m off a trunk at
 * Szkolna it still hit it. Not asked of every solid: the bollards by Staszica's and Karmelicka's kerbs stand 1.21 to 1.35 m off
 * their lanes, and two lanes brought nearer each other meet in the bends (G-744).
 */
export const PASS_ROOM = HALF_CAR + 0.23;

/** A piece whose top is lower than this over the road goes under a car, one whose bottom is higher lets it under (m). */
const [UNDER, OVER] = [0.25, 1.5];

/** Is each of the pieces at least `room` m from (x, z), of those a car on a road `y` high there meets? */
export const clearOfPieces = (pieces: readonly FurniturePiece[], x: number, z: number, y: number, room: number): boolean =>
  pieces.every(({ item, prisms }) => {
    const met = prisms.filter((p) => item.y + p.top > y + UNDER && item.y + p.bottom < y + OVER);
    return met.length === 0 || distanceToPiece(item, x, z, met) >= room;
  });

/** Is every solid of the map (its furniture as a body meets it, its walls) at least `room` m from (x, z), at the height of a car on the road there? */
export const clearOfSolids = (x: number, z: number, room = LINE_ROOM): boolean => {
  const near = bodyNear(x, z).filter((f) => Math.hypot(f.x - x, f.z - z) - f.r < room);
  return nearestWall(x, z).d >= room && (near.length === 0 || clearOfPieces(near, x, z, surfaceY(x, z), room));
};

/** A line's offset gives way by steps of this (m). */
const GIVE = 0.05;
/** The line is held clear at points this far apart (m). */
const STEP = 0.5;

/**
 * How far to the right of its street's axis a line lies between arc lengths `from` and `to` (m): `most` where that is clear of
 * the solids, else the most that goes by them at `PASS_ROOM` (or not, `slow`, where cars turn), else at `LINE_ROOM`; `most` where nothing down to the axis
 * itself does: then the solid is no matter of a side. `at` gives the axis's point and its unit way at an arc length.
 */
export const offsetClear = (
  at: (s: number) => { x: number; z: number; tx: number; tz: number },
  from: number,
  to: number,
  most: number,
  slow = false,
  clear: (x: number, z: number, room: number) => boolean = clearOfSolids,
): number => {
  const points = Array.from({ length: Math.ceil((to - from) / STEP) + 1 }, (_, k) => at(Math.min(to, from + k * STEP)));
  const byAt = (off: number, room: number): boolean => points.every((p) => clear(p.x + p.tz * off, p.z - p.tx * off, room));
  if (byAt(most, LINE_ROOM)) return most;
  for (const room of slow ? [LINE_ROOM] : [PASS_ROOM, LINE_ROOM]) for (let k = 1; most - k * GIVE >= 0; k++) if (byAt(most - k * GIVE, room)) return most - k * GIVE;
  return most;
};

/** Is every point of a line at least `room` m from the solids and, by `also`, from what it is told of? */
export const lineClear = (at: (s: number) => { x: number; z: number }, length: number, room: number, also: (x: number, z: number, room: number) => boolean): boolean => {
  for (let s = 0; ; s = Math.min(length, s + STEP)) {
    const p = at(s);
    if (!clearOfSolids(p.x, p.z, room) || !also(p.x, p.z, room)) return false;
    if (s >= length) return true;
  }
};
